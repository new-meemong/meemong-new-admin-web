import { describe, it, expect, vi } from "vitest";
import { faqs, fields, moveFaq, type Row } from "./faqs";
const row: Row = {
  id: 7,
  displayOrder: 3,
  question: "예약",
  isHidden: false,
  target: "MODEL",
};
const detail = {
  ...row,
  answerBlockList: [{ type: "heading" as const, text: "안내", extra: 1 }],
};
describe("앱 FAQ", () => {
  it("등록과 수정에서 응답 전용 속성을 제외한다", () => {
    expect(fields({ ...detail, question: "변경" }, detail)).toEqual({
      question: "변경",
    });
    expect(fields(detail)).toEqual({
      question: "예약",
      target: "MODEL",
      answerBlockList: [{ type: "heading", text: "안내" }],
    });
  });
  it("변경된 필드만 수정한다", () => {
    const before = {
      ...detail,
      answerBlockList: [{ type: "paragraph" as const, text: "내용" }],
    };
    expect(fields({ ...before, target: "ALL" }, before)).toEqual({
      target: "ALL",
    });
    expect(fields(before, before)).toEqual({});
  });
  it("숨김 및 다른 페이지의 상대 순서를 보존한다", () => {
    expect(moveFaq([3, 5, 7, 8, 1], row, 1)).toEqual([7, 3, 5, 8, 1]);
    expect(moveFaq([3, 5, 7, 8, 1], row, 5)).toEqual([3, 5, 8, 1, 7]);
  });
  it("오래된 순서나 범위를 벗어난 위치를 거절한다", () => {
    expect(() => moveFaq([7, 3, 5], row, 1)).toThrow();
    expect(() => moveFaq([3, 5, 7], row, 4)).toThrow();
  });
});

import { ApiError, fetcher } from "@/apis/core";
vi.mock("@/apis/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/apis/core")>()),
  fetcher: vi.fn(),
}));

it.each([
  [409, true],
  [409, false],
  [500, false],
] as const)(
  "순서 저장 실패 %i, 전체 재조회 성공 %s",
  async (status, success) => {
    const request = vi.mocked(fetcher);
    request.mockReset();
    const error = new ApiError("저장 실패", status);
    const path = "/api/v1/admins/faqs/order";
    let reads = 0;
    request.mockImplementation(async (endpoint, options) => {
      if (endpoint !== path) throw new Error("unexpected URL");
      if (options?.method === "PUT") {
        expect(options).toStrictEqual({
          method: "PUT",
          json: { faqIdList: [7, 3, 5] },
        });
        throw error;
      }
      expect(options).toStrictEqual({ cache: "no-store" });
      if (++reads === 1) return { data: { faqIdList: [3, 5, 7] } };
      if (!success) throw new Error("재조회 실패");
      return { data: { faqIdList: [3, 5, 7, 9] } };
    });
    const result = faqs.reorder(row, 1);
    if (success) await expect(result).rejects.toThrow("전체 4건");
    else await expect(result).rejects.toBe(error);
    expect(reads).toBe(status === 409 ? 2 : 1);
    expect(request).toHaveBeenCalledTimes(reads + 1);
  },
);
