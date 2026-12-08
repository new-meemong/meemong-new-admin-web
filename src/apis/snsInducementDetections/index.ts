import { fetcher } from "@/apis/core";

export type DetectionConditions = { fieldList: string[]; phraseList: string[] };
export type DetectionRules = DetectionConditions & {
  id: number;
  availableFieldList: string[];
  categoryList: { key: string; label: string; fieldList: string[] }[];
  scanLimit: number;
  maxScanLimit: number;
  updatedAt: string | null;
};
export type DetectionCursor = {
  sourceIndex: number;
  afterId: number;
  afterAt?: string;
  configHash: string;
};
export type DetectionEvidence = {
  field: string;
  tableName: string;
  recordId: number;
  text: string;
  matchedPhraseList: string[];
  detailApiPath: string;
  designerInfoId?: number;
  v3HairConsultationId?: number;
};
export type DetectionCandidate = {
  userId: number;
  userDisplayName: string;
  userRole: number;
  evidenceList: DetectionEvidence[];
};
export type DetectionRecord = {
  userId: number;
  tableName: string;
  recordId: number;
  sortAt: string;
};
export const detectionRecordKey = (
  record: Pick<DetectionRecord, "tableName" | "recordId">,
) => JSON.stringify([record.tableName, record.recordId]);
export type DetectionRequest = Partial<DetectionConditions> & {
  scanLimit?: number;
  sort?: "latest";
  cursor?: DetectionCursor | null;
};
export type DetectionResponse = {
  dataList: DetectionCandidate[];
  dataCount: number;
  recordList?: DetectionRecord[];
  scannedRecordCount: number;
  nextCursor: DetectionCursor | null;
  isPartial: boolean;
  appliedRules: DetectionConditions;
};
const base = "/api/v1/admins/sns-inducement-detections";
export const snsInducementDetectionAPI = {
  getRules: async (signal?: AbortSignal) =>
    (await fetcher<{ data: DetectionRules }>(`${base}/rules`, { signal })).data,
  updateRules: async (input: Partial<DetectionConditions>) =>
    (
      await fetcher<{ data: DetectionRules }>(`${base}/rules`, {
        method: "PUT",
        json: input,
      })
    ).data,
  preview: (input: DetectionRequest, signal?: AbortSignal) =>
    fetcher<DetectionResponse>(`${base}/preview`, {
      method: "POST",
      json: input,
      signal,
    }),
};

export async function getCandidateJoinedAt(
  userId: number,
  displayName: string,
  signal: AbortSignal,
): Promise<number | null> {
  const lookup = (query: { userId: number } | { displayName: string }) =>
    fetcher<{
      isTruncated: boolean;
      dataList: { id: number; joinedAt: string | null }[];
    }>("/api/v1/admins/users/withdrawal-history", { query, signal });
  let result = await lookup({ userId });
  // ID 검색도 부분 일치이므로 짧은 ID는 100건 제한 밖에 있을 수 있다.
  let match = result.dataList.find((row) => row.id === userId);
  if (
    !match &&
    result.isTruncated &&
    displayName.trim() &&
    displayName.length <= 255
  ) {
    result = await lookup({ displayName });
    match = result.dataList.find((row) => row.id === userId);
  }
  const timestamp = Date.parse(match?.joinedAt ?? "");
  return Number.isFinite(timestamp) ? timestamp : null;
}
