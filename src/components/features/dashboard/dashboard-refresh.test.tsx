// @vitest-environment jsdom
import { dashboardAPI } from "@/apis/dashboards";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import DashboardPage from "@/app/(dashboards)/dashboard/page";
import { dateRange } from "./statistics";
import { dashboardQueryOptions } from "@/queries/dashboards";
import passFixture from "@/apis/dashboards/__fixtures__/meemong-pass-statistics.json";
import type {
  DailyStatistics,
  PassDay,
  PaymentStatistics,
} from "@/apis/dashboards/types";
import payments from "@/apis/dashboards/__fixtures__/payment-statistics.json";
vi.mock("./dashboard.css", () => ({}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
const host = document.createElement("div");
const client = new QueryClient({
  defaultOptions: { queries: { enabled: false } },
});
const renderRoute = () =>
  act(async () =>
    root!.render(
      <SearchParamsContext.Provider
        value={new URLSearchParams(location.search)}
      >
        <QueryClientProvider client={client}>
          <DashboardPage />
        </QueryClientProvider>
      </SearchParamsContext.Provider>,
    ),
  );
const go = async () => {
  await act(async () => root?.unmount());
  root = createRoot(host);
  await renderRoute();
};
const button = (label: string, text: string) =>
  [
    ...host.querySelectorAll<HTMLButtonElement>(
      `[aria-label="${label}"] button`,
    ),
  ].find((b) => b.textContent === text)!;
const click = async (label: string, text: string) => {
  await act(async () => button(label, text).click());
  await renderRoute();
};
const selected = (label: string, text: string) =>
  expect(button(label, text).getAttribute("aria-pressed")).toBe("true");
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  client.clear();
  history.replaceState(null, "", "/");
});
it("restores the tab, exact preset dates, role and payment filters from the refreshed route", async () => {
  history.replaceState(null, "", "/dashboard?source=bookmark");
  const week = dateRange(7);
  client.setQueryData(
    dashboardQueryOptions.payments(week).queryKey,
    payments as PaymentStatistics,
  );
  await go();
  await click("대시보드 화면", "결제");
  await click("회원 역할", "디자이너");
  await click("조회 기간", "7일");
  await click("원화 결제 상세 보기", "상품별");
  await click("플랫폼", "iOS");
  await go();
  expect(button("대시보드 화면", "결제").getAttribute("aria-current")).toBe(
    "page",
  );
  selected("회원 역할", "디자이너");
  selected("조회 기간", "7일");
  selected("원화 결제 상세 보기", "상품별");
  selected("플랫폼", "iOS");
  expect(
    host.querySelector<HTMLInputElement>('[aria-label="시작일"]')?.value,
  ).toBe(week.startDateKST);
  expect(
    host.querySelector<HTMLInputElement>('[aria-label="마감일"]')?.value,
  ).toBe(week.endDateKST);
  expect(new URLSearchParams(location.search).get("source")).toBe("bookmark");
  await click("대시보드 화면", "리뷰특가");
  await go();
  selected("회원 역할", "전체");
  expect(button("회원 역할", "전체").disabled).toBe(true);
  await click("대시보드 화면", "활동");
  selected("회원 역할", "디자이너");
  history.replaceState(null, "", "/dashboard");
  await renderRoute();
  expect(button("대시보드 화면", "홈").getAttribute("aria-current")).toBe(
    "page",
  );
  selected("회원 역할", "전체");
});
it("keeps the last submitted custom dates and customer role on reload", async () => {
  history.replaceState(
    null,
    "",
    "/dashboard?tab=activity&role=model&start=2026-01-01&end=2026-01-07&period=7",
  );
  await go();
  const setDate = async (date: string) => {
    const input =
      host.querySelector<HTMLInputElement>('[aria-label="시작일"]')!;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, date);
    await act(async () =>
      input.dispatchEvent(new Event("change", { bubbles: true })),
    );
  };
  await setDate("2026-01-02");
  await act(async () =>
    host
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  await setDate("2026-01-03");
  await go();
  selected("회원 역할", "고객");
  expect(
    host.querySelector<HTMLInputElement>('[aria-label="시작일"]')?.value,
  ).toBe("2026-01-02");
  expect(
    host.querySelector('[aria-label="조회 기간"] [aria-pressed="true"]'),
  ).toBeNull();
});

it("restores hidden pass series without changing other chart selections", async () => {
  const dates = dateRange(7);
  const params = new URLSearchParams({
    tab: "payments",
    role: "model",
    start: dates.startDateKST,
    end: dates.endDateKST,
    growthHidden: "activeUsers",
  });
  history.replaceState(null, "", "/dashboard?" + params);
  client.setQueryData(
    dashboardQueryOptions.passes(dates).queryKey,
    passFixture as DailyStatistics<PassDay>,
  );
  await go();
  const passCheckbox = () =>
    [...host.querySelectorAll("label")]
      .find((label) => label.textContent?.includes("미몽패스 구매"))!
      .querySelector("input")!;
  await act(async () => passCheckbox().click());
  await go();
  expect(passCheckbox().checked).toBe(false);
  expect(new URLSearchParams(location.search).get("growthHidden")).toBe(
    "activeUsers",
  );
});

it("requests both chat reservation series for tab entry, range change and same-range refresh", async () => {
  const daily = vi
    .spyOn(dashboardAPI, "reservations")
    .mockRejectedValue(new Error("조회 실패"));
  const summary = vi
    .spyOn(dashboardAPI, "reservationSummary")
    .mockRejectedValue(new Error("조회 실패"));
  const defaults = client.getDefaultOptions();
  try {
    client.setDefaultOptions({ queries: { retry: false } });
    history.replaceState(null, "", "/dashboard?tab=reservations&role=designer");
    await go();
    selected("회원 역할", "전체");
    expect(button("회원 역할", "전체").disabled).toBe(true);
    for (const spy of [daily, summary])
      expect(spy).toHaveBeenCalledWith(dateRange(30), expect.any(AbortSignal));
    await click("조회 기간", "7일");
    for (const spy of [daily, summary])
      expect(spy).toHaveBeenLastCalledWith(
        dateRange(7),
        expect.any(AbortSignal),
      );
    await click("조회 기간", "7일");
    for (const spy of [daily, summary]) {
      expect(spy).toHaveBeenCalledTimes(3);
      expect(spy).toHaveBeenLastCalledWith(
        dateRange(7),
        expect.any(AbortSignal),
      );
    }
  } finally {
    client.setDefaultOptions(defaults);
    daily.mockRestore();
    summary.mockRestore();
  }
});
