// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReservationHistory } from "./reservation-history";

it("열 때만 인증 조회하고 다음 페이지까지 원인 ID만 표시하며 조건 변경 시 커서를 초기화한다", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const client = new QueryClient();
  const calls: string[] = [];
  let suspensionCalls = 0;
  const expected = [
    "designerUserId=123",
    "designerUserId=123&cursor=42",
    "designerUserId=123&status=REJECTED",
    "designerUserId=123&status=REJECTED&createdAtStartKST=2026-12-01&createdAtEndKST=2026-12-02",
  ];
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  document.cookie = "accessToken=JWT-test";
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const query = url.searchParams.toString();
    if (
      url.pathname ===
        "/api/v1/admins/time-sale-menu-reservation-requests/suspension" &&
      query === "designerUserId=123" &&
      new Headers(init.headers).get("Authorization") === "JWT-test" &&
      (init.method ?? "GET") === "GET"
    ) {
      suspensionCalls++;
      return Response.json({
        data: {
          suspensionType: "CUMULATIVE_FAILURE",
          suspensionExpiresAt: "2026-12-31T07:40:00Z",
          suspensionCauseList: [
            { id: 41, status: "REJECTED" },
            { id: 43, status: "EXPIRED", expireReason: "TIMEOUT" },
          ],
        },
      });
    }
    if (
      (init.method ?? "GET") !== "GET" ||
      url.pathname !== "/api/v1/admins/time-sale-menu-reservation-requests" ||
      new Headers(init.headers).get("Authorization") !== "JWT-test" ||
      query !== expected[calls.length]
    )
      throw Error("unexpected request");
    calls.push(query);
    return Response.json({
      dataList:
        calls.length === 1
          ? [
              {
                id: 49,
                status: "CANCELED",
                canceledByUserRole: "CUSTOMER",
                acceptedAt: "invalid",
              },
              {
                id: 48,
                status: "CANCELED",
                canceledByUserRole: "CUSTOMER",
                acceptedAt: null,
              },
              { id: 47, status: "CANCELED", canceledByUserRole: "CUSTOMER" },
              {
                id: 46,
                status: "CANCELED",
                canceledByUserRole: "DESIGNER",
                acceptedAt: "2026-12-01T16:05:00Z",
              },
              {
                id: 45,
                status: "CANCELED",
                canceledByUserRole: null,
                acceptedAt: null,
              },
              {
                id: 44,
                status: "CANCELED",
                canceledByUserRole: "CUSTOMER",
                createdAt: "2026-12-01T16:00:00Z",
                acceptedAt: "2026-12-01T16:05:00Z",
                canceledAt: "2026-12-01T16:10:00Z",
                reservationFee: {
                  chargedMongAmount: 110,
                  refundedMongAmount: 110,
                  netUsedMongAmount: 0,
                },
              },
              { id: 43, status: "EXPIRED", expireReason: "TIMEOUT" },
              { id: 42, status: "EXPIRED", expireReason: "RESERVATION_TIME" },
            ]
          : [
              {
                id: 41,
                status: "REJECTED",
                rejectReason: "예약 중복",
                createdAt: "2026-12-01T16:00:00Z",
                rejectedAt: "2026-12-01T16:05:00Z",
              },
            ],
      nextCursor: calls.length === 1 ? 42 : null,
    });
  });
  try {
    const renderHistory = (ids: number[]) =>
      root.render(
        <QueryClientProvider client={client}>
          <ReservationHistory
            designer={{
              userId: 123,
              companyName: null,
              timeSaleMenuReservationRequestIdList: ids,
            }}
          />
        </QueryClientProvider>,
      );
    renderHistory([42]);
    await vi.waitFor(() => expect(host.querySelector("button")).toBeTruthy());
    expect(calls).toEqual([]);
    expect(suspensionCalls).toBe(0);
    host.querySelector("button")!.click();
    const more = () =>
      Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent === "더 보기",
      );
    await vi.waitFor(() => expect(more()).toBeTruthy());
    more()!.click();
    await vi.waitFor(() =>
      expect(document.querySelectorAll("tbody tr")).toHaveLength(9),
    );
    expect(more()).toBeUndefined();
    const rows = Array.from(document.querySelectorAll("tbody tr"));
    const byId = (id: number) =>
      rows.find(
        (row) => row.querySelector("td")?.textContent?.trim() === "#" + id,
      );
    const statusColumn = Array.from(
      document.querySelectorAll("thead th"),
    ).findIndex((cell) => cell.textContent === "상태");
    const statusOf = (id: number) =>
      byId(id)?.querySelectorAll("td")[statusColumn]?.textContent;
    expect(statusOf(49)).toBe("고객 취소");
    expect(statusOf(48)).toBe("수락 전 고객 취소");
    expect(statusOf(47)).toBe("고객 취소");
    expect(statusOf(46)).toBe("디자이너 취소");
    expect(statusOf(45)).toBe("취소");
    expect(statusOf(44)).toBe("수락 후 고객 취소");
    expect(byId(44)?.textContent).toContain("수락 후 고객 취소110몽110몽0몽");
    expect(
      Array.from(document.querySelectorAll("tbody td:first-child")).map((td) =>
        td.textContent?.trim(),
      ),
    ).toEqual([
      "#49",
      "#48",
      "#47",
      "#46",
      "#45",
      "#44",
      "#43 정지 원인",
      "#42",
      "#41 정지 원인",
    ]);
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("현재 정지 원인 2건");
    expect(dialog.textContent).toContain(
      "거절 누적 정지현재 정지 원인 2건#41거절#4318시간 만료",
    );
    expect(dialog.textContent).toContain("2026-12-31 16:40");
    expect(dialog.textContent).toContain("시술시간 만료");
    expect(dialog.textContent).toContain("거절예약 중복");
    expect(dialog.querySelector("thead")?.textContent).not.toContain(
      "거절 사유",
    );
    const select = document.querySelector("select")!;
    select.value = "REJECTED";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    document
      .querySelectorAll<HTMLInputElement>("input[type=date]")
      .forEach((field, i) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )!.set!.call(field, "2026-12-0" + (i + 1));
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await vi.waitFor(() =>
      expect(document.querySelector("input")?.value).toBe("2026-12-01"),
    );
    document.querySelector("form")!.requestSubmit();
    await vi.waitFor(() => expect(calls).toEqual(expected));
    expected.push(expected[3]);
    document.querySelector("form")!.requestSubmit();
    await vi.waitFor(() => expect(calls).toEqual(expected));
    for (let i = 0; i < 2; i++) {
      expected.push("designerUserId=123");
      Array.from(dialog.querySelectorAll("button"))
        .find((button) => button.textContent === "초기화")!
        .click();
      await vi.waitFor(() => expect(calls).toEqual(expected));
    }
    expect(suspensionCalls).toBe(1);
    expect(dialog.textContent).toContain("#4318시간 만료");
    const setSuspension = (ids: number[] | null) =>
      client.setQueryData(["time-sale-reservation-suspension", 123], {
        data: {
          suspensionType: ids ? "CONSECUTIVE_TIMEOUT" : null,
          suspensionExpiresAt: null,
          suspensionCauseList:
            ids?.map((id) => ({
              id,
              status: "EXPIRED",
              expireReason: "TIMEOUT",
            })) ?? [],
        },
      });
    setSuspension([42, 41, 43]);
    await vi.waitFor(() =>
      expect(dialog.textContent).toContain(
        "18시간 만료 연속 정지현재 정지 원인 3건#4218시간 만료#4118시간 만료#4318시간 만료",
      ),
    );
    expect(dialog.querySelectorAll("tbody strong")).toHaveLength(1);
    setSuspension([]);
    await vi.waitFor(() =>
      expect(dialog.textContent).toContain("정지 원인 확인 불가"),
    );
    expect(dialog.querySelectorAll("tbody strong")).toHaveLength(0);
    setSuspension(null);
    await vi.waitFor(() =>
      expect(dialog.textContent).not.toContain("정지 원인 확인 불가"),
    );
  } finally {
    root.unmount();
    host.remove();
    client.clear();
    document.cookie = "accessToken=; Max-Age=0";
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
