// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReservationFeeStats } from "./reservation-fee-stats";

it("기간과 일별 반환을 인증 조회하고 실패한 커서 재시도 후에도 회원별로 합치지 않는다", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const client = new QueryClient();
  const period = "refundedAtStartKST=2026-12-01&refundedAtEndKST=2026-12-30";
  const day = "refundedAtStartKST=2026-12-30&refundedAtEndKST=2026-12-30";
  const expected = [period, period + "&cursor=99", period + "&cursor=99", day];
  const fee = {
    chargedMongAmount: 70,
    refundedMongAmount: 70,
    netUsedMongAmount: 0,
    freeUseCount: 0,
  };
  const row = {
    id: 1,
    refundedAt: "2026-12-29T16:01:00Z",
    refundedUserId: 7,
    refundedUserDisplayName: "가",
    canceledByUserId: 8,
    canceledByUserDisplayName: "나",
    reservationFee: { refundedMongAmount: 35 },
  };
  let count = 0;
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  document.cookie = "accessToken=JWT-test";
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input);
    if (
      (init.method ?? "GET") !== "GET" ||
      new Headers(init.headers).get("Authorization") !== "JWT-test" ||
      url.pathname !== "/api/v1/admins/time-sale-menu-reservation-requests" ||
      url.searchParams.toString() !== expected[count]
    )
      throw Error("unexpected request");
    count++;
    if (count === 2)
      return Response.json({ message: "error" }, { status: 500 });
    if (count === 1) return Response.json({ dataList: [row], nextCursor: 99 });
    if (count === 3)
      return Response.json({
        dataList: [
          {
            ...row,
            id: 2,
            canceledByUserId: 7,
            canceledByUserDisplayName: "가",
          },
        ],
        nextCursor: null,
      });
    return Response.json({
      dataList: [
        {
          ...row,
          id: null,
          canceledByUserId: null,
          canceledByUserDisplayName: null,
        },
      ],
      nextCursor: null,
    });
  });
  const action = (text: string) =>
    Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent === text,
    );
  const links = () =>
    Array.from(document.querySelectorAll("tbody a"), (a) =>
      a.getAttribute("href"),
    );
  try {
    root.render(
      <QueryClientProvider client={client}>
        <ReservationFeeStats
          range={{ startDateKST: "2026-12-01", endDateKST: "2026-12-30" }}
          total={fee}
          days={[
            {
              dateKST: "2026-12-30",
              reservationFee: { ...fee, refundedMongAmount: 35 },
            },
          ]}
        />
      </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(action("70몽")).toBeTruthy());
    expect(count).toBe(0);
    action("70몽")!.click();
    await vi.waitFor(() =>
      expect(links()).toEqual(["/user?userId=7", "/user?userId=8"]),
    );
    expect(document.body.textContent).toContain("2026-12-30 01:01");
    action("더보기")!.click();
    await vi.waitFor(() => expect(action("다시 시도")).toBeTruthy());
    expect(links()).toHaveLength(2);
    action("다시 시도")!.click();
    await vi.waitFor(() =>
      expect(links()).toEqual([
        "/user?userId=7",
        "/user?userId=8",
        "/user?userId=7",
        "/user?userId=7",
      ]),
    );
    expect(action("더보기")).toBeUndefined();
    action("Close")!.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeNull(),
    );
    action("35몽")!.click();
    await vi.waitFor(() => expect(links()).toEqual(["/user?userId=7"]));
    expect(count).toBe(4);
  } finally {
    root.unmount();
    host.remove();
    client.clear();
    document.cookie = "accessToken=; Max-Age=0";
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

const findRefundChat = vi.hoisted(() => vi.fn());
vi.mock("@/apis/firestore/refundChat", () => ({ findRefundChat }));

it("디자이너가 직접 취소한 경우에도 예약 고객과의 방을 열고 삭제된 예약은 조회하지 않는다", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const client = new QueryClient();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.meemong.com");
  document.cookie = "accessToken=JWT-test";
  const fee = {
    chargedMongAmount: 70,
    refundedMongAmount: 70,
    netUsedMongAmount: 0,
  };
  const row = {
    id: 10,
    timeSaleMenuId: 21,
    customerUserId: 13,
    designerUserId: 9,
    canceledByUserId: 9,
    refundedUserId: 9,
    reservationFee: fee,
  };
  findRefundChat
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce("v2_reviewSpecial_REVIEW_SPECIAL_21_9_13_2");
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    if (
      input !==
        "https://api.meemong.com/api/v1/admins/time-sale-menu-reservation-requests?refundedAtStartKST=2026-12-01&refundedAtEndKST=2026-12-30" ||
      (init.method ?? "GET") !== "GET" ||
      new Headers(init.headers).get("Authorization") !== "JWT-test"
    )
      throw Error("unexpected request");
    return Response.json({
      dataList: [
        row,
        { ...row, id: null, customerUserId: null, timeSaleMenuId: null },
      ],
      nextCursor: null,
    });
  });
  try {
    root.render(
      <QueryClientProvider client={client}>
        <ReservationFeeStats
          range={{ startDateKST: "2026-12-01", endDateKST: "2026-12-30" }}
          total={fee}
        />
      </QueryClientProvider>,
    );
    await vi.waitFor(() => expect(host.querySelector("button")).toBeTruthy());
    host.querySelector("button")!.click();
    await vi.waitFor(() =>
      expect(document.querySelector("tbody button")?.textContent).toBe(
        "다시 조회",
      ),
    );
    expect(
      document.querySelectorAll('tbody a[href="/user?userId=9"]'),
    ).toHaveLength(4);
    document.querySelector<HTMLButtonElement>("tbody button")!.click();
    await vi.waitFor(() =>
      expect(
        document.querySelectorAll(
          'tbody a[target="_blank"][href="https://meemong-chat-admin.vercel.app/latest-review-special-chat-list/v2_reviewSpecial_REVIEW_SPECIAL_21_9_13_2"]',
        ),
      ).toHaveLength(1),
    );
    expect(findRefundChat).toHaveBeenCalledTimes(2);
    expect(findRefundChat).toHaveBeenCalledWith(10, 21, 9, 13);
  } finally {
    root.unmount();
    host.remove();
    client.clear();
    document.cookie = "accessToken=; Max-Age=0";
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
