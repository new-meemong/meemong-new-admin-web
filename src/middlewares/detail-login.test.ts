import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { authMiddleware } from "./authMiddleware";
import { adminReturnPath } from "@/lib/admin-return-path";

it.each([
  "/contents?tabId=5&postId=99&commentId=12",
  "/dashboard?tab=activity&role=model&period=7",
])("keeps %s through the admin login check", async (path) => {
  const response = await authMiddleware(
    new NextRequest(new URL(path, "https://admin.test")),
  );
  const login = new URL(response!.headers.get("location")!);
  expect(login.pathname).toBe("/login");
  expect(login.searchParams.get("next")).toBe(path);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response()));
  try {
    const result = await authMiddleware(
      new NextRequest(login, { headers: { cookie: "accessToken=test" } }),
    );
    expect(result?.headers.get("location")).toBe("https://admin.test" + path);
  } finally {
    vi.unstubAllGlobals();
  }
});
it.each([
  "//elsewhere.test",
  "/user/../login",
  "https://elsewhere.test",
  "/contents\\elsewhere.test",
])("rejects unrelated login destinations %s", (value) => {
  expect(adminReturnPath(value)).toBe("/dashboard");
});
