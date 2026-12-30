// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import TimeSaleMenuContent from "./index";

vi.mock("@/assets/icons/ic_search.svg", () => ({ default: () => null }));
vi.mock("@/assets/icons/ic_refresh.svg", () => ({ default: () => null }));

it("리뷰특가 목록의 직급·매장명 표시와 할인가·원가·정가 인증 열 순서를 확인한다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  const positions = [
    "디자이너",
    "수석디자이너",
    "실장",
    "수석실장",
    "팀장",
    "부원장",
    "원장점장",
    "새직급",
    null,
    undefined,
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (
        new URL(url).pathname ===
        "/api/v1/admins/time-sale-menus/price-verification-summary"
      ) {
        return Response.json({
          data: { pendingCount: 2, oldestWaitingDays: 3 },
        });
      }
      expect(new URL(url).pathname).toBe("/api/v1/admins/time-sale-menus");
      return new Response(
        JSON.stringify({
          data: {
            dataList: [
              ...positions.map((position, index) => ({
                id: index + 1,
                name: `메뉴${index}`,
                designer: {
                  displayName: `작성자${index}`,
                  timeSalePosition: position,
                  companyName: index === 0 ? " 테스트점 " : " ",
                },
                reservationFee: {
                  chargedMongAmount: 1100,
                  chargedCount: 10,
                  refundedMongAmount: 110,
                  refundedCount: 1,
                  netUsedMongAmount: 990,
                  netUsedCount: 9,
                },
                originalPrice: 10000,
                discountPrice: 5000,
                createdAt: "2026-11-17",
                updatedAt: "2026-11-17",
              })),
              {
                id: 11,
                name: "디자이너 없음",
                designer: null,
                originalPrice: 10000,
                discountPrice: 5000,
                createdAt: "2026-11-17",
                updatedAt: "2026-11-17",
              },
            ],
            totalCount: 11,
            page: 1,
            size: 15,
          },
        }),
        { headers: { "content-type": "application/json" } },
      );
    }),
  );
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  try {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <TimeSaleMenuContent />
        </QueryClientProvider>,
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(host.textContent).toContain("정가 확인 중 2건");
    expect(host.textContent).toContain("가장 오래 기다린 건 3일째");
    const rows = Array.from(host.querySelectorAll(".grid"));
    expect(
      Array.from(rows[0].children)
        .slice(0, 4)
        .map((cell) => cell.textContent),
    ).toEqual(["메뉴 넘버", "닉네임", "직급", "제목"]);
    const headers = Array.from(rows[0].children, (cell) => cell.textContent);
    const storeIndex = headers.indexOf("매장명");
    expect(headers.slice(storeIndex - 1, storeIndex + 2)).toEqual([
      "시술 종류",
      "매장명",
      "조회수",
    ]);
    expect(rows[1].children[storeIndex].textContent).toBe("테스트점");
    expect(rows[2].children[storeIndex].textContent).toBe("매장명 미등록");
    expect(rows.at(-1)?.children[storeIndex].textContent).toBe("매장명 미등록");
    for (const [header, value] of [
      ["수수료 차감량", "1,100몽 (10건)"],
      ["수수료 반환량", "110몽 (1건)"],
      ["수수료 순소비량", "990몽 (9건)"],
    ]) {
      expect(rows[1].children[headers.indexOf(header)].textContent).toBe(value);
    }
    const priceStart = headers.indexOf("예약률") + 1;
    expect(headers.slice(priceStart, priceStart + 4)).toEqual([
      "할인가",
      "원가",
      "정가 인증",
      "등록일",
    ]);
    expect(
      Array.from(rows[1].children, (cell) => cell.textContent).slice(
        priceStart,
        priceStart + 3,
      ),
    ).toEqual(["5,000원", "10,000원", "-"]);
    // Figma 10996:32355: the position column is 90px wide.
    expect(
      (rows[0] as HTMLElement).style.gridTemplateColumns.split(" ")[2],
    ).toBe("90px");
    expect(rows.slice(1).map((row) => row.children[2].textContent)).toEqual([
      "디자이너",
      "수석디자이너",
      "실장",
      "수석실장",
      "팀장",
      "부원장",
      "원장·점장",
      "새직급",
      "-",
      "-",
      "-",
    ]);
  } finally {
    await act(async () => root.unmount());
    client.clear();
    host.remove();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

it("예약 수락일과 등록일을 독립적으로 적용·해제하고 예약 안내 검색과 조합한다", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  const requests: Record<string, string>[] = [];
  document.cookie = "accessToken=JWT-test";
  const refunds: string[] = [];
  const countRequests: Record<string, string>[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === "/api/v1/admins/time-sale-menu-reservation-requests") {
      if (
        new Headers(init.headers).get("Authorization") !== "JWT-test" ||
        (init.method ?? "GET") !== "GET" ||
        searchParams.toString() !==
          "designerUserId=19&timeSaleMenuId=71&isFeeRefunded=true&acceptedAtStartKST=2026-12-03&acceptedAtEndKST=2026-12-03"
      )
        throw Error("unexpected query");
      refunds.push(url);
      return Response.json({ dataList: [], nextCursor: null });
    }
    if (
      pathname === "/api/v1/admins/time-sale-menus/price-verification-summary"
    ) {
      return Response.json({ data: { pendingCount: 0 } });
    }
    expect(pathname).toBe("/api/v1/admins/time-sale-menus");
    if (searchParams.get("priceVerificationStatus") === "VERIFIED") {
      countRequests.push(Object.fromEntries(searchParams));
      return Response.json({
        dataList: [{ id: 1 }],
        totalCount: 1234,
        page: 1,
        size: 1,
      });
    }
    requests.push(Object.fromEntries(searchParams));
    return Response.json({
      data: {
        dataList: [
          {
            id: 71,
            designerUserId: 19,
            name: "메뉴",
            createdAt: "2026-12-01",
            updatedAt: "2026-12-01",
            reservationFee: {
              chargedMongAmount: 35,
              chargedCount: 1,
              refundedMongAmount: 35,
              refundedCount: 1,
              netUsedMongAmount: 0,
              netUsedCount: 0,
            },
          },
        ],
        totalCount: 1,
        page: 1,
        size: 15,
      },
    });
  });

  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const changeDate = async (label: string, value: string) => {
    const input = Array.from(host.querySelectorAll("label"))
      .find((element) => element.textContent === label)
      ?.querySelector("input");
    if (!input) throw new Error(label);
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, value);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  };
  const submit = () =>
    act(async () => {
      host.querySelector("form")!.requestSubmit();
    });
  try {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <TimeSaleMenuContent />
        </QueryClientProvider>,
      );
    });
    const base = { orderBy: "latest", page: "1", size: "15" };
    const start = { reservationRequestAcceptedAtStartKST: "2026-12-03" };
    const end = { reservationRequestAcceptedAtEndKST: "2026-12-03" };
    expect(requests).toEqual([base]);
    await changeDate("예약 수락일 시작 (KST)", "2026-12-03");
    await changeDate("예약 수락일 종료 (KST)", "2026-12-02");
    expect(host.querySelector("form")!.checkValidity()).toBe(false);
    await submit();
    expect(requests).toEqual([base]);
    await changeDate("예약 수락일 종료 (KST)", "");
    await submit();
    await changeDate("예약 수락일 종료 (KST)", "2026-12-03");
    await submit();
    await changeDate("등록일 시작 (KST)", "2026-10-01");
    await submit();
    await changeDate("예약 수락일 종료 (KST)", "2026-12-05");
    await vi.waitFor(() =>
      expect(
        host.querySelector('[aria-label^="메뉴 #71 수수료"]'),
      ).toBeTruthy(),
    );
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>('[aria-label^="메뉴 #71 수수료"]')!
        .click(),
    );
    expect(refunds).toHaveLength(1);
    expect(location.search).not.toContain("postId");
    await act(async () =>
      Array.from(document.querySelectorAll("button"))
        .find((button) => button.textContent === "Close")!
        .click(),
    );
    await changeDate("예약 수락일 종료 (KST)", "2026-12-03");
    await changeDate("등록일 시작 (KST)", "");
    await changeDate("예약 수락일 시작 (KST)", "");
    await submit();
    await changeDate("예약 수락일 종료 (KST)", "");
    await submit();
    expect(requests).toEqual([
      base,
      { ...base, ...start },
      { ...base, ...start, ...end },
      { ...base, ...start, ...end, createdAtStartKST: "2026-10-01" },
      { ...base, ...end },
      base,
    ]);
    expect(countRequests).toEqual([
      { priceVerificationStatus: "VERIFIED", page: "1", size: "1" },
    ]);
    expect(
      host.querySelector('select[name="verification"]')?.closest("form")
        ?.textContent,
    ).toContain("인증완료전체: 1,234개");
    const searchType = host.querySelector<HTMLSelectElement>(
      'select[name="searchType"]',
    )!;
    const noticeOption = Array.from(searchType.options).find(
      (option) => option.text === "예약안내",
    )!;
    await act(async () => {
      searchType.value = noticeOption.value;
      searchType.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const keyword = host.querySelector<HTMLInputElement>(
      'input[name="searchKeyword"]',
    )!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(keyword, "  방문 전 연락  ");
      keyword.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await changeDate("예약 수락일 시작 (KST)", "2026-12-03");
    await submit();
    expect(requests.at(-1)).toEqual({
      ...base,
      ...start,
      searchType: "NAVER_RESERVATION_NOTICE",
      searchKeyword: "방문 전 연락",
    });
  } finally {
    await act(async () => root.unmount());
    document.cookie = "accessToken=; Max-Age=0";
    client.clear();
    host.remove();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
