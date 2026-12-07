// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { VerificationPanel } from "./verification-panel";
import type { ITimeSaleMenu } from "@/models/timeSaleMenus";

it("화면에서 고른 사유 순서와 접수 버전을 전송하고 충돌 시 최신 상세를 다시 요청한다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  const menu = {
    id: 71,
    name: "테스트 메뉴",
    originalPrice: 10000,
    discountPrice: 7000,
    priceVerification: {
      status: "PENDING",
      submissionVersion: 7,
      submittedAt: "2026-11-30T10:00:00Z",
      reasonCodeList: [],
    },
  } as unknown as ITimeSaleMenu;
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async () => {
      return Response.json(
        { message: "접수 내용이 변경됐어요." },
        { status: 409 },
      );
    },
  );
  vi.stubGlobal("fetch", fetch);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host),
    client = new QueryClient();
  const onReload = vi.fn(async () => {}),
    onSaved = vi.fn(async () => {});
  try {
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <VerificationPanel
            menu={menu}
            onReload={onReload}
            onSaved={onSaved}
            onNext={async () => {}}
          />
        </QueryClientProvider>,
      ),
    );
    await act(async () =>
      host.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click(),
    );
    const save = [...host.querySelectorAll("button")].find(
      (x) => x.textContent === "판정 저장",
    )!;
    expect(save.disabled).toBe(true);
    const reasons = host.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(
      Array.from(reasons, (input) => input.parentElement?.textContent?.trim()),
    ).toEqual([
      "메뉴 이름·가격이 안 보임",
      "가격 다름",
      "네이버 예약 화면 아님",
      "본인 메뉴 확인 불가",
      "다른 시술",
    ]);
    await act(async () => reasons[1].click());
    await act(async () => reasons[0].click());
    await act(async () => save.click());
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(new URL(url).pathname).toBe(
      "/api/v1/admins/time-sale-menus/71/price-verification-decisions",
    );
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toStrictEqual({
      status: "REJECTED",
      submissionVersion: 7,
      reasonCodeList: ["PRICE_MISMATCH", "MENU_OR_PRICE_NOT_VISIBLE"],
    });
    expect(onReload).toHaveBeenCalledOnce();
    expect(onSaved).not.toHaveBeenCalled();

    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <VerificationPanel
            key="verified"
            menu={{
              ...menu,
              priceVerification: {
                ...menu.priceVerification!,
                status: "VERIFIED",
              },
            }}
            onReload={onReload}
            onSaved={onSaved}
            onNext={async () => {}}
          />
        </QueryClientProvider>,
      ),
    );
    await act(async () =>
      host.querySelector<HTMLInputElement>('input[type="radio"]')!.click(),
    );
    expect(
      Array.from(host.querySelectorAll('input[type="checkbox"]'), (input) =>
        input.parentElement?.textContent?.trim(),
      ),
    ).toEqual(["본인 메뉴 확인 불가", "다른 시술", "네이버 가격 바뀜"]);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    client.clear();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

it.each([
  [undefined, "추가비용 미입력"],
  [null, "추가비용 미입력"],
  ["", "추가비용 없음"],
  ["기장 추가 10,000원\n약제 변경 5,000원", "추가비용 있음"],
] as const)(
  "금액 아래에 추가비용(%s)을 구분해 표시한다",
  (description, label) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <VerificationPanel
          menu={
            {
              originalPrice: 10000,
              discountPrice: 7000,
              extraCostDescription: description,
            } as ITimeSaleMenu
          }
          onSaved={vi.fn()}
          onReload={vi.fn()}
          onNext={vi.fn()}
        />
      </QueryClientProvider>,
    );
    const price = [...host.querySelectorAll("span")].find((el) =>
      el.textContent?.includes("7,000"),
    );
    const extraCost = price?.parentElement?.nextElementSibling;
    expect(extraCost?.querySelector("strong")?.textContent).toBe(label);
    expect(extraCost?.querySelector("p")?.textContent).toBe(
      description || undefined,
    );
  },
);
