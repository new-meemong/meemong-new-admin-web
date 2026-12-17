// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import Page from "./page";

const user = {
  id: 8,
  displayName: "회원",
  phone: "01000000000",
  role: 1,
  loginType: "APPLE",
  joinedAt: "2026-01-01T00:00:00Z",
  withdrawnAt: null,
  noShowCount: 3,
  lastNoShowReviewAt: "2026-12-01T00:00:00Z",
};
const rows = [
  user,
  {
    ...user,
    id: 11,
    role: 2,
    noShowCount: 1,
    withdrawnAt: "2026-12-02T00:00:00Z",
  },
];

afterEach(() => {
  document.cookie = "accessToken=; max-age=0";
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function renderPage() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://example.test");
  document.cookie = "accessToken=test-admin";
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const client = new QueryClient();
  const requests: string[] = [];
  let fail = false;
  vi.stubGlobal("fetch", async (url: string, options: RequestInit) => {
    const { pathname, search, searchParams: q } = new URL(url);
    requests.push(pathname + search);
    const page = Number(q.get("page")),
      size = Number(q.get("size"));
    if (
      pathname !== "/api/v1/admins/users/no-show-recipients" ||
      (options.method ?? "GET") !== "GET" ||
      options.body ||
      new Headers(options.headers).get("Authorization") !== "test-admin" ||
      [...q.keys()].some(
        (k) =>
          !["page", "size", "phone"].includes(k) || q.getAll(k).length !== 1,
      ) ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > 2147483647 ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 50 ||
      (q.has("phone") && !/^\+?\d{7,15}$/.test(q.get("phone")!))
    )
      return Response.json({}, { status: 400 });
    if (fail) return Response.json({ message: "error" }, { status: 500 });
    return Response.json({
      page,
      size,
      hasNext: page === 1,
      dataList: page === 1 ? rows : [],
    });
  });
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    ),
  );
  const button = (name: string) =>
    Array.from(host.querySelectorAll("button")).find(
      (b) => b.textContent === name,
    )!;
  const click = async (name: string) => act(() => button(name).click());
  const search = async (phone: string) => {
    const input = host.querySelector("input")!;
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, phone);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click("검색");
  };
  const wait = async (text: string) => {
    await act(async () => {
      await vi.waitFor(() => expect(client.isFetching()).toBe(0));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(host.textContent).toContain(text);
  };
  return {
    host,
    button,
    click,
    search,
    requests,
    wait,
    setError: (v: boolean) => {
      fail = v;
    },
    close: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

it("keeps separate accounts in server order and pages by submitted phone and size", async () => {
  const { host, button, click, search, requests, wait, close } =
    await renderPage();
  try {
    await wait("ID 8");
    const rendered = Array.from(
      host.querySelectorAll("tbody tr"),
      (r) => r.textContent,
    );
    expect(rendered).toEqual([
      expect.stringMatching(/ID 8모델.*3건.*가입 중/),
      expect.stringMatching(/ID 11디자이너.*1건.*탈퇴/),
    ]);
    expect(rendered[0]).toContain("01000000000APPLE");
    expect(rendered[0]).toMatch(/2026\. 12\. 1\. (오전|AM) 9:00/);
    expect(rendered[0]).toMatch(/2026\. 1\. 1\. (오전|AM) 9:00가입 중/);
    expect(rendered[1]).toMatch(/탈퇴 2026\. 12\. 2\. (오전|AM) 9:00/);
    await click("다음");
    await wait("조회 결과가 없습니다");
    expect(button("다음").disabled).toBe(true);
    await search("+82 10-0000-0000");
    await wait("ID 8");
    await click("다음");
    await wait("조회 결과가 없습니다");
    const select = host.querySelector("select")!;
    act(() => {
      select.value = "50";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await wait("ID 8");
    await click("초기화");
    await wait("ID 8");
    expect(requests).toEqual(
      [
        "page=1&size=20",
        "page=2&size=20",
        "page=1&size=20&phone=%2B821000000000",
        "page=2&size=20&phone=%2B821000000000",
        "page=1&size=50&phone=%2B821000000000",
        "page=1&size=50",
      ].map((q) => "/api/v1/admins/users/no-show-recipients?" + q),
    );
  } finally {
    close();
  }
});

it("rejects invalid numbers without a request and retries failed searches", async () => {
  const { search, requests, click, wait, setError, close } = await renderPage();
  try {
    await wait("ID 8");
    for (const phone of ["123456", "010abc00000000", "1234567890123456"]) {
      await search(phone);
      await wait("7~15자리");
    }
    expect(requests).toHaveLength(1);
    setError(true);
    await search("010-0000-0000");
    await wait("다시 시도");
    setError(false);
    await click("다시 시도");
    await wait("ID 8");
    expect(requests[1]).toContain("phone=01000000000");
    expect(requests[2]).toBe(requests[1]);
  } finally {
    close();
  }
});
