import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { invalidPinPeriod, noticeFields, type Notice } from "@/apis/notices";
import { useSaveNotice } from "./notices";
import { koreaTime } from "@/components/features/notices/editor";

const row: Notice = {
  id: 7,
  title: "점검",
  summary: "일시 안내",
  target: "MODEL",
  bodyBlockList: [{ type: "paragraph", text: "내용" }],
  isHidden: false,
  isPinned: true,
  publishedAt: "2026-12-23T17:30:00Z",
  pinEndAt: "2026-12-25T00:00:00Z",
  readUserCount: 12,
  status: "SCHEDULED",
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("한국 날짜 경계를 넘긴 게시 시각과 고정 종료 해제", () => {
  expect(koreaTime(row.publishedAt)).toBe("2026-12-24T02:30:00");
  expect(noticeFields({ ...row, pinEndAt: null }, row)).toEqual({
    pinEndAt: null,
  });
  expect(
    noticeFields(
      { ...row, isHidden: true, isPinned: false, pinEndAt: null },
      row,
    ),
  ).toEqual({ isHidden: true, isPinned: false });
  expect(noticeFields({ ...row, summary: "변경" }, row)).toEqual({
    summary: "변경",
  });
});
it("편집 중 고정 만료 시 본문은 수정할 수 있고 지난 종료 시각으로 변경할 수 없다", () => {
  const now = Date.parse("2026-12-26T00:00:00Z");
  const edited = { ...row, title: "수정" };
  expect(invalidPinPeriod(edited, noticeFields(edited, row), now)).toBe(false);
  const expired = { ...edited, pinEndAt: "2026-12-25T03:00:00Z" };
  expect(invalidPinPeriod(expired, noticeFields(expired, row), now)).toBe(true);
  const delayed = { ...edited, publishedAt: "2026-12-27T00:00:00Z" };
  expect(invalidPinPeriod(delayed, noticeFields(delayed, row), now)).toBe(true);
});
it.each([true, false])(
  "저장 요청은 허용된 필드만 전송하고 성공 시 공지 목록을 갱신한다 (등록 %s)",
  async (create) => {
    const client = new QueryClient();
    const listKeys = [
      ["notices", { page: 1 }],
      ["notices", { page: 2, status: "HIDDEN" }],
    ];
    listKeys.forEach((key) => client.setQueryData(key, []));
    client.setQueryData(["faqs"], []);
    let save!: ReturnType<typeof useSaveNotice>["mutateAsync"];
    function Harness() {
      save = useSaveNotice().mutateAsync;
      return null;
    }
    renderToString(
      <QueryClientProvider client={client}>
        <Harness />
      </QueryClientProvider>,
    );
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://admin.example");
    vi.stubGlobal("fetch", async (url: string, options: RequestInit) => {
      expect(url).toBe(
        "https://admin.example/api/v1/admins/notices" + (create ? "" : "/7"),
      );
      expect(options.method).toBe(create ? "POST" : "PUT");
      expect(JSON.parse(String(options.body))).toStrictEqual(
        create
          ? {
              title: "점검",
              summary: "일시 안내",
              target: "MODEL",
              bodyBlockList: [{ type: "paragraph", text: "내용" }],
              isPinned: true,
              isHidden: false,
              publishedAt: row.publishedAt,
              pinEndAt: row.pinEndAt,
            }
          : { isPinned: false },
      );
      return Response.json({ data: row }, { status: create ? 201 : 200 });
    });
    const draft = {
      ...row,
      isPinned: create,
      bodyBlockList: [{ type: "paragraph" as const, text: "내용", extra: 1 }],
    };
    await save({ draft, original: create ? undefined : row });
    listKeys.forEach((key) =>
      expect(client.getQueryState(key)?.isInvalidated).toBe(true),
    );
    expect(client.getQueryState(["faqs"])?.isInvalidated).toBe(false);
    client.clear();
  },
);
