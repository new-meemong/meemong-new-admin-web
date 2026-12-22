import { ApiError, fetcher } from "@/apis/core";

export const targets = { ALL: "전체", MODEL: "고객", DESIGNER: "디자이너" };
export type Target = keyof typeof targets;
export type Block =
  | { type: "paragraph" | "heading" | "bullet"; text: string }
  | { type: "image"; imageURL: string };
export type Draft = {
  question: string;
  target: Target;
  answerBlockList: Block[];
};
export type Row = Omit<Draft, "answerBlockList"> & {
  id: number;
  displayOrder: number;
  isHidden: boolean;
};
export type Filters = {
  page: number;
  size: number;
  keyword?: string;
  target?: Target;
  isHidden?: boolean;
};
const url = "/api/v1/admins/faqs";

export function fields(draft: Draft, original?: Draft) {
  const { question, target, answerBlockList } = draft;
  const serialize = (items: Block[]) =>
    items.map((b) =>
      b.type === "image"
        ? { type: b.type, imageURL: b.imageURL }
        : { type: b.type, text: b.text },
    );
  const blocks = serialize(answerBlockList);
  return {
    ...(question !== original?.question && { question }),
    ...(target !== original?.target && { target }),
    ...(JSON.stringify(blocks) !==
      JSON.stringify(original && serialize(original.answerBlockList)) && {
      answerBlockList: blocks,
    }),
  };
}

// 필터에 보이지 않는 항목끼리의 순서는 유지하고 이동한 한 건만 재삽입한다.
export function moveFaq(ids: number[], row: Row, position: number) {
  const next = ids.slice();
  if (
    next[row.displayOrder - 1] !== row.id ||
    !Number.isInteger(position) ||
    position < 1 ||
    position > ids.length
  )
    throw new Error(
      "전체 순서가 변경되었거나 위치가 올바르지 않습니다. 목록을 확인해 주세요.",
    );
  next.splice(row.displayOrder - 1, 1);
  next.splice(position - 1, 0, row.id);
  return next;
}

export const faqs = {
  list: (query: Filters) =>
    fetcher<{ dataList: Row[]; dataCount: number }>(url, {
      query,
      cache: "no-store",
    }),
  detail: async (id: number) =>
    (
      await fetcher<{ data: Draft & Row }>(url + "/" + id, {
        cache: "no-store",
      })
    ).data,
  save: (draft: Draft, original?: Row & Draft) =>
    fetcher(original ? url + "/" + original.id : url, {
      method: original ? "PUT" : "POST",
      json: fields(draft, original),
    }),
  hide: (id: number, isHidden: boolean) =>
    fetcher(url + "/" + id, { method: "PUT", json: { isHidden } }),
  remove: (id: number) => fetcher(url + "/" + id, { method: "DELETE" }),
  order: async () =>
    (
      await fetcher<{ data: { faqIdList: number[] } }>(url + "/order", {
        cache: "no-store",
      })
    ).data.faqIdList,
  reorder: async (row: Row, position: number) => {
    const ids = await faqs.order();
    const faqIdList = moveFaq(ids, row, position);
    try {
      await fetcher(url + "/order", { method: "PUT", json: { faqIdList } });
    } catch (error) {
      // 추가·삭제 충돌 시 전체 순서를 다시 읽되 재조회 오류로 저장 실패를 덮지 않는다.
      if (error instanceof ApiError && error.status === 409) {
        const latest = await faqs.order().catch(() => null);
        if (latest)
          throw new Error(
            `질문 목록이 변경되었습니다. 전체 ${latest.length}건의 순서를 확인한 뒤 다시 이동해 주세요.`,
          );
      }
      throw error;
    }
  },
  upload: async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    const { data } = await fetcher<{ data?: { fileUri?: string } }>(
      "/api/v1/uploads/notices",
      { method: "POST", body },
    );
    const uri = data?.fileUri;
    if (!uri) throw new Error("업로드 경로가 없습니다.");
    const imageURL = uri.startsWith("https://")
      ? uri
      : "https://job-storage.meemong.com/" + uri.replace(/^\/+/, "");
    if (!/^https:\/\/\S+$/.test(imageURL) || imageURL.length > 2048)
      throw new Error("이미지 주소를 확인해 주세요.");
    return imageURL;
  },
};
