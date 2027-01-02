// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer, toast } from "react-toastify";
import { expect, it, vi } from "vitest";
import type { ITimeSaleMenu } from "@/models/timeSaleMenus";
import { MenuDeletionDialog } from "./menu-deletion-dialog";
import { SUPPORT_CHAT_ASSIGNEES } from "@/components/features/support-chat/support-chat-model";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/firebase/support-chat", () => ({
  ensureSupportAdminSession: mocks.auth,
}));
vi.mock("@/apis/firestore/supportNotice", () => ({
  sendSupportNotice: mocks.send,
}));

it.each([
  ["PENDING", "204"],
  ["PENDING", "응답 유실"],
  ["VERIFIED", "204"],
  ["REJECTED", "204"],
  ["CANCELED", "204"],
] as const)(
  "%s 삭제 %s · 권한과 접수를 확인하며 안내 재전송 시 삭제하지 않는다",
  async (status, response) => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.meemong.com");
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const menu = {
      id: 71,
      name: "커트",
      designerUserId: 42,
      userInfo: { userId: 42, role: 2, displayName: "테스트" },
      priceVerification: { status, submissionVersion: 3 },
    } as ITimeSaleMenu;
    let latest = menu;
    const calls: string[] = [];
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      if (
        url !== "https://api.meemong.com/api/v1/admins/time-sale-menus/71" ||
        init.body != null
      )
        throw Error("invalid request");
      if ((init.method ?? "GET") === "GET") {
        calls.push("get");
        if (
          response === "응답 유실" &&
          calls.filter((x) => x === "delete").length === 2
        )
          return Response.json(
            { error: { code: "NOT_FOUND_ERROR", message: "not found error" } },
            { status: 404 },
          );
        return Response.json({ data: latest });
      }
      if (init.method !== "DELETE") throw Error("unexpected method");
      calls.push("delete");
      if (
        response === "응답 유실" &&
        calls.filter((x) => x === "delete").length === 2
      )
        throw new TypeError("network");
      return new Response(null, {
        status: calls.filter((x) => x === "delete").length === 1 ? 409 : 204,
      });
    });
    vi.stubGlobal("fetch", fetch);
    mocks.auth
      .mockRejectedValueOnce(Error("운영자 확인 실패"))
      .mockResolvedValue({ adminId: "admin" });
    mocks.send
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValue("member_42");
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const client = new QueryClient();
    const done = vi.fn();
    const button = (label: string) =>
      [...document.querySelectorAll("button")].find(
        (x) => x.textContent === label,
      )!;
    const confirm = async () => {
      await act(async () => {
        button("삭제 후 메시지 전송").click();
      });
    };
    try {
      await act(async () =>
        root.render(
          <QueryClientProvider client={client}>
            <MenuDeletionDialog
              menu={menu}
              initialNotice={{
                codes: status === "PENDING" ? ["CUSTOM"] : [],
                custom: status === "PENDING" ? "삭제 안내" : "",
              }}
              onCancel={vi.fn()}
              onDeleted={done}
            />
            <ToastContainer />
          </QueryClientProvider>,
        ),
      );
      expect(button("삭제 후 메시지 전송").disabled).toBe(true);
      await act(async () => button("담당자 선택").click());
      await act(async () =>
        document.querySelector<HTMLButtonElement>("[role=option]")!.click(),
      );
      if (status !== "PENDING") {
        expect(button("삭제 후 메시지 전송").disabled).toBe(true);
        const checkbox = (label: string) =>
          [...document.querySelectorAll("label")]
            .find((el) => el.textContent === label)!
            .querySelector("input")!;
        await act(async () => checkbox("네이버보다 저렴하지 않음").click());
        await act(async () => checkbox("다른 시술").click());
      }
      await confirm();
      expect(fetch).not.toHaveBeenCalled();
      latest = {
        ...menu,
        priceVerification: { ...menu.priceVerification!, submissionVersion: 4 },
      };
      await confirm();
      expect(calls).toEqual(["get"]);
      latest = {
        ...menu,
        priceVerification: {
          ...menu.priceVerification!,
          status: status === "VERIFIED" ? "CANCELED" : "VERIFIED",
        },
      };
      await confirm();
      expect(calls).toEqual(["get", "get"]);
      latest = menu;
      await confirm();
      expect(calls).toEqual(["get", "get", "get", "delete"]);
      expect(done).not.toHaveBeenCalled();
      expect(mocks.send).not.toHaveBeenCalled();
      await confirm();
      if (response === "응답 유실") {
        expect(done).not.toHaveBeenCalled();
        expect(mocks.send).not.toHaveBeenCalled();
        await act(async () => button("메시지만 전송").click());
      }
      expect(done).toHaveBeenCalledTimes(1);
      expect(mocks.send).toHaveBeenCalledWith({
        userId: 42,
        displayName: "테스트",
        role: "DESIGNER",
        adminId: "admin",
        assignee: SUPPORT_CHAT_ASSIGNEES[0],
        text: `다음 리뷰특가 메뉴가 삭제되었습니다.\n‘커트’\n\n삭제 사유\n• ${status === "PENDING" ? "삭제 안내" : "네이버보다 저렴하지 않음\n• 다른 시술"}`,
        messageId: "menu_deleted_71",
      });
      await act(async () => button("메시지 재전송").click());
      expect(mocks.send).toHaveBeenCalledTimes(2);
      expect(mocks.send.mock.calls[1]).toEqual(mocks.send.mock.calls[0]);
      expect(calls).toEqual([
        "get",
        "get",
        "get",
        "delete",
        "get",
        "delete",
        ...(response === "응답 유실" ? ["get"] : []),
      ]);
    } finally {
      await act(async () => {
        toast.dismiss();
        root.unmount();
      });
      host.remove();
      client.clear();
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  },
);
