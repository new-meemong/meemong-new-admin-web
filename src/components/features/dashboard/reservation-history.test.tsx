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
      url.pathname !== "/api/v1/admins/time-sale-menu-reservation-requests" ||
      new Headers(init.headers).get("Authorization") !== "JWT-test" ||
      query !== expected[calls.length]
    )
      throw Error("unexpected request");
    calls.push(query);
    return Response.json({
      dataList: (calls.length === 1 ? [44, 43, 42] : [41]).map((id) => ({
        id,
        status: id === 44 ? "CANCELED" : "REJECTED",
        reservationFee:
          id === 44
            ? {
                chargedMongAmount: 110,
                refundedMongAmount: 110,
                netUsedMongAmount: 0,
              }
            : undefined,
        createdAt: "2026-12-01T16:00:00Z",
        rejectedAt: "2026-12-01T16:05:00Z",
      })),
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
    renderHistory([41, 43]);
    await vi.waitFor(() => expect(host.querySelector("button")).toBeTruthy());
    expect(calls).toEqual([]);
    host.querySelector("button")!.click();
    const more = () =>
      Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent === "더 보기",
      );
    await vi.waitFor(() => expect(more()).toBeTruthy());
    more()!.click();
    await vi.waitFor(() =>
      expect(document.querySelectorAll("tbody tr")).toHaveLength(4),
    );
    expect(more()).toBeUndefined();
    expect(document.querySelector("tbody tr")?.textContent).toContain(
      "취소110몽110몽0몽",
    );
    expect(
      Array.from(document.querySelectorAll("tbody td:first-child")).map((td) =>
        td.textContent?.trim(),
      ),
    ).toEqual(["#44", "#43 정지 원인", "#42", "#41 정지 원인"]);
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain("현재 정지 원인 2건");
    renderHistory([42, 41, 43]);
    await vi.waitFor(() =>
      expect(dialog.textContent).toContain("현재 정지 원인 3건#42#41#43"),
    );
    expect(
      Array.from(dialog.querySelectorAll("tbody strong"), (badge) =>
        badge.parentElement?.textContent?.trim(),
      ),
    ).toEqual(["#43 정지 원인", "#42 정지 원인", "#41 정지 원인"]);
    renderHistory([]);
    await vi.waitFor(() =>
      expect(dialog.textContent).toContain("정지 원인을 확인할 수 없습니다"),
    );
    expect(dialog.querySelectorAll("tbody strong")).toHaveLength(0);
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
  } finally {
    root.unmount();
    host.remove();
    client.clear();
    document.cookie = "accessToken=; Max-Age=0";
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
