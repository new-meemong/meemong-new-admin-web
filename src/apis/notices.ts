import { fetcher } from "@/apis/core";
import { serializeBlocks, type Block, type Target } from "./app-content";

export const statuses = {
  PUBLISHED: "게시 중",
  SCHEDULED: "예약",
  HIDDEN: "비공개",
};
type Status = keyof typeof statuses;
export type Filters = {
  page: number;
  size: number;
  keyword?: string;
  target?: Target;
  status?: Status;
};
export type NoticeDraft = {
  title: string;
  summary: string;
  bodyBlockList: Block[];
  target: Target;
  publishedAt?: string;
  isHidden: boolean;
  isPinned: boolean;
  pinEndAt: string | null;
};
export type Notice = NoticeDraft & {
  id: number;
  publishedAt: string;
  status: Status;
  readUserCount: number;
};

export function noticeFields(draft: NoticeDraft, original?: Notice) {
  const {
    title,
    summary,
    bodyBlockList,
    target,
    publishedAt,
    isHidden,
    isPinned,
    pinEndAt,
  } = draft;
  const fields: Partial<NoticeDraft> = {};
  if (title !== original?.title) fields.title = title;
  if (summary !== original?.summary) fields.summary = summary;
  if (target !== original?.target) fields.target = target;
  if (isHidden !== original?.isHidden) fields.isHidden = isHidden;
  if (isPinned !== original?.isPinned) fields.isPinned = isPinned;
  if (isPinned && (!original?.isPinned || pinEndAt !== original.pinEndAt))
    fields.pinEndAt = pinEndAt;
  if (publishedAt && publishedAt !== original?.publishedAt)
    fields.publishedAt = publishedAt;
  const blocks = serializeBlocks(bodyBlockList);
  if (
    !original ||
    JSON.stringify(blocks) !==
      JSON.stringify(serializeBlocks(original.bodyBlockList))
  )
    fields.bodyBlockList = blocks;
  return fields;
}
// 편집 도중 고정이 만료되어도 제목 등만 바꾼 요청에는 고정 설정을 다시 적용하지 않는다.
export function invalidPinPeriod(
  draft: NoticeDraft,
  changes: Partial<NoticeDraft>,
  now: number,
) {
  if (
    !draft.isPinned ||
    !draft.pinEndAt ||
    (changes.pinEndAt === undefined && !changes.publishedAt)
  )
    return false;
  const published = draft.publishedAt ? Date.parse(draft.publishedAt) : now;
  return !(Date.parse(draft.pinEndAt) > Math.max(now, published));
}
const path = "/api/v1/admins/notices";
export const notices = {
  list: (query: Filters) =>
    fetcher<{ dataList: Notice[]; dataCount: number }>(path, {
      query,
      cache: "no-store",
    }),
  detail: async (id: number) =>
    (await fetcher<{ data: Notice }>(path + "/" + id, { cache: "no-store" }))
      .data,
  save: (draft: NoticeDraft, original?: Notice) =>
    fetcher<{ data: Notice }>(original ? path + "/" + original.id : path, {
      method: original ? "PUT" : "POST",
      json: noticeFields(draft, original),
    }),
};
