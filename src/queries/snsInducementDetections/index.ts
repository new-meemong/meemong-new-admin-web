"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  snsInducementDetectionAPI,
  detectionRecordKey,
  type DetectionCandidate,
  type DetectionConditions,
  type DetectionRequest,
  type DetectionRecord,
} from "@/apis/snsInducementDetections";
import {
  detectionFailure,
  mergeCandidates,
} from "@/lib/sns-inducement-detections";

const rulesKey = ["SNS_INDUCEMENT_DETECTION_RULES"];
export function useDetectionRules() {
  return useQuery({
    queryKey: rulesKey,
    queryFn: ({ signal }) => snsInducementDetectionAPI.getRules(signal),
  });
}
export function useSaveDetectionRules() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: snsInducementDetectionAPI.updateRules,
    onSuccess: (rules) => {
      client.setQueryData(rulesKey, rules);
    },
  });
}
export type InvestigationState = {
  status: "idle" | "running" | "paused" | "failed" | "complete";
  candidates: DetectionCandidate[];
  latest: boolean;
  records: DetectionRecord[];
  scanned: number;
  appliedRules: DetectionConditions | null;
  error: string;
  retryable: boolean;
};
const initial: InvestigationState = {
  status: "idle",
  candidates: [],
  latest: true,
  records: [],
  scanned: 0,
  appliedRules: null,
  error: "",
  retryable: false,
};
export function useDetectionInvestigation() {
  const [state, setState] = useState<InvestigationState>(initial);
  const [pausing, setPausing] = useState(false);
  const execution = useRef(0);
  const busy = useRef(false);
  const pauseRequested = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const nextRequest = useRef<DetectionRequest | null>(null);
  const canResume = useRef(false);
  useEffect(
    () => () => {
      execution.current++;
      controller.current?.abort();
      busy.current = false;
    },
    [],
  );

  async function run(request: DetectionRequest, fresh: boolean) {
    if (busy.current) return;
    busy.current = true;
    canResume.current = false;
    pauseRequested.current = false;
    setPausing(false);
    const id = ++execution.current;
    controller.current?.abort();
    setState((previous) => ({
      ...(fresh ? initial : previous),
      latest: request.sort === "latest",
      status: "running",
      error: "",
      retryable: false,
    }));
    let current = request;
    while (id === execution.current) {
      nextRequest.current = current;
      const abort = new AbortController();
      controller.current = abort;
      // A timed-out batch remains retryable at the same cursor; no partial commit.
      const timeout = window.setTimeout(() => abort.abort(), 60_000);
      try {
        const response = await snsInducementDetectionAPI.preview(
          current,
          abort.signal,
        );
        if (id !== execution.current) return;
        const records = response.recordList;
        if (current.sort === "latest") {
          const owners = new Map(
            Array.isArray(records)
              ? records.map(
                  (record) =>
                    [detectionRecordKey(record), record.userId] as const,
                )
              : [],
          );
          const matched = new Set<string>();
          const consistent = response.dataList.every((user) =>
            user.evidenceList.every((item) => {
              const key = detectionRecordKey(item);
              matched.add(key);
              return owners.get(key) === user.userId;
            }),
          );
          if (
            !Array.isArray(records) ||
            owners.size !== records.length ||
            !consistent ||
            matched.size !== owners.size
          ) {
            setState((previous) => ({
              ...previous,
              status: "failed",
              retryable: false,
              error:
                "서버의 최신순 글 목록과 탐지 근거를 확인할 수 없습니다. 기존 검색순으로 새 조사를 시작해주세요.",
            }));
            break;
          }
        }
        const complete = response.nextCursor === null;
        const paused = pauseRequested.current && !complete;
        const next: DetectionRequest = {
          ...(current.sort && { sort: current.sort }),
          scanLimit: current.scanLimit,
          cursor: response.nextCursor,
          fieldList: [...response.appliedRules.fieldList],
          phraseList: [...response.appliedRules.phraseList],
        };
        nextRequest.current = complete ? null : next;
        canResume.current = paused;
        setState((previous) => ({
          status: complete ? "complete" : paused ? "paused" : "running",
          latest: current.sort === "latest",
          records: records
            ? [...previous.records, ...records]
            : previous.records,
          candidates: mergeCandidates(previous.candidates, response.dataList),
          scanned: previous.scanned + response.scannedRecordCount,
          appliedRules: response.appliedRules,
          error: "",
          retryable: false,
        }));
        if (complete || paused) break;
        current = next;
      } catch (error) {
        if (id !== execution.current) return;
        const failure = detectionFailure(error, current.cursor != null);
        canResume.current = failure.retryable;
        setState((previous) => ({
          ...previous,
          status: "failed",
          error: failure.message,
          retryable: failure.retryable,
        }));
        break;
      } finally {
        window.clearTimeout(timeout);
      }
    }
    if (id === execution.current) {
      busy.current = false;
      setPausing(false);
    }
  }
  return {
    ...state,
    pausing,
    start: (
      conditions: DetectionConditions,
      scanLimit: number,
      latest: boolean,
    ) =>
      run(
        {
          fieldList: [...conditions.fieldList],
          phraseList: [...conditions.phraseList],
          scanLimit,
          ...(latest && { sort: "latest" as const }),
          cursor: null,
        },
        true,
      ),
    resume: () => {
      if (canResume.current && nextRequest.current)
        return run(nextRequest.current, false);
    },
    pause: () => {
      if (busy.current) {
        pauseRequested.current = true;
        setPausing(true);
      }
    },
  };
}
