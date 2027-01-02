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
  const onDeleteRequest = vi.fn();
  const longTitle = "펌 염색 헤어컨설팅등 각각 상품 메뉴를 만들어 등록해주세요";
  const expectedBodies = [
    {
      status: "REJECTED",
      submissionVersion: 7,
      reasonCodeList: ["CUSTOM", "NOT_CHEAPER_THAN_NAVER"],
      customReason: { title: longTitle, description: "한".repeat(200) },
    },
    {
      status: "REJECTED",
      submissionVersion: 7,
      reasonCodeList: ["PRICE_MISMATCH", "MENU_OR_PRICE_NOT_VISIBLE"],
    },
    {
      status: "CANCELED",
      submissionVersion: 7,
      reasonCodeList: ["CUSTOM"],
      customReason: { title: "취소 이유" },
    },
  ];
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async (_url, init) => {
      const body = JSON.parse(String(init.body));
      expect(body).toStrictEqual(expectedBodies.shift());
      if (body.status === "CANCELED")
        return Response.json({ data: body }, { status: 201 });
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
            onDeleteRequest={onDeleteRequest}
            onReload={onReload}
            onSaved={onSaved}
            onNext={async () => {}}
          />
        </QueryClientProvider>,
      ),
    );
    const hint = () => host.querySelector('[role="status"]')?.textContent;
    expect(hint()).toBe("판정을 선택해 주세요.");
    await act(async () =>
      host.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click(),
    );
    const save = [...host.querySelectorAll("button")].find(
      (x) => x.textContent === "판정 저장",
    )!;
    expect(save.disabled).toBe(true);
    expect(hint()).toBe("판정 사유를 1개 이상 선택해 주세요.");
    const reasons = host.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(
      Array.from(reasons, (input) => input.parentElement?.textContent?.trim()),
    ).toEqual([
      "메뉴 이름·가격이 안 보임",
      "가격 수정필요",
      "네이버 예약 화면 아님",
      "본인 메뉴 확인 불가",
      "다른 시술",
      "네이버보다 저렴하지 않음",
      "직접 입력",
    ]);
    const remove = [...host.querySelectorAll("button")].find(
      (button) => button.textContent === "사유 전송 및 메뉴 삭제",
    )!;
    expect(remove.disabled).toBe(false);
    await act(async () => remove.click());
    expect(onDeleteRequest).toHaveBeenCalledWith({ codes: [], custom: "" });
    expect(save.disabled).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    const custom = reasons[6];
    await act(async () => custom.click());
    const title = host.querySelector<HTMLInputElement>(
      'input[aria-label="제목"]',
    )!;
    const description = host.querySelector<HTMLTextAreaElement>("textarea")!;
    async function typeIn(
      el: HTMLInputElement | HTMLTextAreaElement,
      value: string,
    ) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          Object.getPrototypeOf(el),
          "value",
        )!.set!.call(el, value);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    expect(save.disabled).toBe(true);
    await typeIn(title, "  ");
    expect(save.disabled).toBe(true);
    expect(hint()).toBe("직접 입력 사유의 제목을 입력해 주세요.");
    await typeIn(description, "한".repeat(201));
    expect(hint()).toContain("직접 입력 사유의 제목을 입력해 주세요.");
    expect(hint()).toContain("내용을 200자 이내로 줄여 주세요. (현재 201자)");
    await typeIn(title, ` ${longTitle} `);
    expect(hint()).toBe("내용을 200자 이내로 줄여 주세요. (현재 201자)");
    expect(save.disabled).toBe(true);
    await typeIn(description, "한".repeat(200));
    expect(save.disabled).toBe(false);
    expect(hint()).toBe("");
    await act(async () => reasons[5].click());
    await act(async () => remove.click());
    expect(onDeleteRequest).toHaveBeenCalledWith({
      codes: ["CUSTOM", "NOT_CHEAPER_THAN_NAVER"],
      custom: `${longTitle}\n${"한".repeat(200)}`,
    });
    expect(fetch).not.toHaveBeenCalled();
    await act(async () => save.click());
    expect(JSON.parse(String(fetch.mock.calls[0][1].body))).toStrictEqual({
      status: "REJECTED",
      submissionVersion: 7,
      reasonCodeList: ["CUSTOM", "NOT_CHEAPER_THAN_NAVER"],
      customReason: { title: longTitle, description: "한".repeat(200) },
    });
    fetch.mockClear();
    onReload.mockClear();
    await act(async () => custom.click());
    await act(async () => reasons[5].click());
    expect(host.querySelector("textarea")).toBeNull();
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
    ).toEqual([
      "본인 메뉴 확인 불가",
      "다른 시술",
      "네이버 가격 바뀜",
      "직접 입력",
    ]);
    await act(async () =>
      host
        .querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[3]
        .click(),
    );
    await typeIn(
      host.querySelector<HTMLInputElement>('input[aria-label="제목"]')!,
      "취소 이유",
    );
    const cancelSave = [...host.querySelectorAll("button")].find(
      (button) => button.textContent === "판정 저장",
    )!;
    expect(cancelSave.disabled).toBe(false);
    await act(async () => cancelSave.click());
    expect(JSON.parse(String(fetch.mock.calls.at(-1)![1].body))).toStrictEqual({
      status: "CANCELED",
      submissionVersion: 7,
      reasonCodeList: ["CUSTOM"],
      customReason: { title: "취소 이유" },
    });
    expect(onSaved).toHaveBeenCalledOnce();
    expect(expectedBodies).toHaveLength(0);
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

it("정가인증에 매장명과 앱 시술명, 커트 옵션을 함께 표시한다", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <VerificationPanel
        menu={
          {
            originalPrice: 10000,
            discountPrice: 7000,
            designer: { companyName: " 테스트 살롱 " },
            treatmentType: "두피케어",
            cutOption: "컷트 포함",
          } as ITimeSaleMenu
        }
        onSaved={vi.fn()}
        onReload={vi.fn()}
        onNext={vi.fn()}
      />
    </QueryClientProvider>,
  );
  expect(
    Array.from(host.querySelectorAll("dl dt"), (label) => [
      label.textContent,
      label.nextElementSibling?.textContent,
    ]),
  ).toEqual([
    ["매장명", "테스트 살롱"],
    ["시술 종류", "헤드스파, 컷트 포함"],
  ]);
});

it.each(["VERIFIED", "REJECTED", "CANCELED", "NONE"] as const)(
  "%s에서 판정 변경 없이 삭제를 시작할 수 있는지 확인한다",
  async (status) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const client = new QueryClient();
    const onDeleteRequest = vi.fn();
    try {
      await act(async () =>
        root.render(
          <QueryClientProvider client={client}>
            <VerificationPanel
              menu={
                {
                  id: 71,
                  name: "테스트 메뉴",
                  originalPrice: 20000,
                  discountPrice: 20000,
                  priceVerification: { status, submissionVersion: 7 },
                } as ITimeSaleMenu
              }
              onDeleteRequest={onDeleteRequest}
              onSaved={vi.fn()}
              onReload={vi.fn()}
              onNext={vi.fn()}
            />
          </QueryClientProvider>,
        ),
      );
      const remove = [...host.querySelectorAll("button")].find(
        (b) => b.textContent === "사유 전송 및 메뉴 삭제",
      );
      if (status === "NONE") {
        expect(remove).toBeUndefined();
        return;
      }
      expect(remove?.disabled).toBe(false);
      await act(async () => remove!.click());
      expect(onDeleteRequest).toHaveBeenCalledWith({ codes: [], custom: "" });
      if (status === "VERIFIED") {
        const pick = (label: string) =>
          [...host.querySelectorAll("label")]
            .find((el) => el.textContent?.trim() === label)!
            .querySelector("input")!
            .click();
        await act(async () => pick("인증 취소"));
        await act(async () => pick("네이버 가격 바뀜"));
        await act(async () => remove!.click());
        expect(onDeleteRequest).toHaveBeenLastCalledWith({
          codes: ["NAVER_PRICE_CHANGED"],
          custom: "",
        });
      }
    } finally {
      await act(async () => root.unmount());
      client.clear();
      vi.unstubAllGlobals();
    }
  },
);
