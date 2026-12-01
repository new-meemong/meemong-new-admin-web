import { afterEach, expect, it, vi } from "vitest";
import { timeSaleMenuAPI } from "@/apis/timeSaleMenus";
import type { ITimeSaleMenu } from "@/models/timeSaleMenus";
import { nextPendingMenu } from "./pending-queue";
afterEach(() => {
  vi.restoreAllMocks();
});
it.each([
  [9, false, 8],
  [6, false, undefined],
  [6, true, 10],
])(
  "접수 시각이 같을 때 현재 메뉴 %i 이후 대기열을 페이지 경계 너머까지 찾는다",
  async (id, wrap, expected) => {
    const row = (n: number) =>
      ({
        id: n,
        priceVerification: { submittedAt: "2026-12-01T00:00:00Z" },
      }) as ITimeSaleMenu;
    vi.spyOn(timeSaleMenuAPI, "getAll").mockImplementation(async (params) => {
      expect(params).toEqual({
        priceVerificationStatus: "PENDING",
        orderBy: "priceVerificationWaitingAsc",
        page: params.page,
        size: 1,
      });
      const ids = [10, 8, 6];
      return {
        content: [row(ids[params.page! - 1])],
        page: params.page!,
        size: 1,
        totalCount: 3,
        totalPages: 3,
      };
    });
    expect((await nextPendingMenu(row(id), 1, wrap)).menu?.id).toBe(expected);
  },
);
