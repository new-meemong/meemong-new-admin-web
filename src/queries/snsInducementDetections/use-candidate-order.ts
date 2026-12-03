"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getCandidateJoinedAt,
  type DetectionCandidate,
} from "@/apis/snsInducementDetections";

type Order = "joined" | "discovered";
const storageKey = "sns-inducement-detections.account-order";

export function useCandidateOrder(candidates: DetectionCandidate[]) {
  const [order, setOrder] = useState<Order>("joined");
  const [dates, setDates] = useState(new Map<number, number | null>());

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey) === "discovered")
        setOrder("discovered");
    } catch {
      // 저장소 접근이 제한된 브라우저에서는 현재 화면에서만 유지한다.
    }
  }, []);

  function selectOrder(value: Order) {
    setOrder(value);
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // 저장이 차단되어도 정렬 선택은 적용한다.
    }
  }

  // 조사 요청과 경쟁하지 않도록 가입 시각은 한 계정씩 조회한다.
  const pending =
    order === "joined"
      ? candidates.find((user) => !dates.has(user.userId))
      : undefined;
  const id = pending?.userId;
  const name = pending?.userDisplayName;
  useEffect(() => {
    if (id === undefined) return;
    const controller = new AbortController();
    async function load(userId: number) {
      const date = await getCandidateJoinedAt(
        userId,
        name ?? "",
        controller.signal,
      ).catch(() => null);
      if (!controller.signal.aborted)
        setDates((prev) => new Map(prev).set(userId, date));
    }
    void load(id);
    return () => controller.abort();
  }, [id, name]);

  const sorted = useMemo(() => {
    // mergeCandidates preserves first discovery order across batches and retries.
    const newestFirst = [...candidates].reverse();
    if (order === "discovered") return newestFirst;
    const time = (user: DetectionCandidate) =>
      dates.get(user.userId) ?? -Infinity;
    return newestFirst.sort((a, b) =>
      time(a) === time(b) ? 0 : time(b) - time(a),
    );
  }, [candidates, dates, order]);
  const missing =
    order === "joined" &&
    candidates.some((user) => dates.get(user.userId) === null);
  function retryMissing() {
    setDates((prev) => new Map([...prev].filter(([, date]) => date !== null)));
  }
  return {
    order,
    selectOrder,
    sorted,
    loading: !!pending,
    missing,
    retryMissing,
  };
}
