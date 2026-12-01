import { describe, expect, it, vi } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { config, middleware } from "./middleware";

describe("middleware route matching", () => {
  it.each([
    "/v3-hair-preview/preview.css",
    "/v3-hair-preview/PretendardVariable.woff2",
    "/v3-hair-preview/assets/consultation/icon.svg",
    "/v3-hair-preview/assets/consultation/image.webp?v=1",
  ])("serves public preview assets without authentication: %s", (url) => {
    for (const cookies of [{}, { accessToken: "expired-token" }]) {
      expect(unstable_doesMiddlewareMatch({ config, url, cookies })).toBe(false);
    }
  });

  it.each(["/contents", "/user", "/api/private", "/v3-hair-preview-admin"])(
    "keeps authentication enabled outside the public directory: %s",
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    },
  );
});

it.each(["/", "/login"])("opens the dashboard for a signed-in admin at %s", async (path) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
  try {
    const request = new NextRequest(new URL(path, "http://localhost"), {
      headers: { cookie: "accessToken=test-token" },
    });
    const response = await middleware(request);
    expect(response.headers.get("location")).toBe("http://localhost/dashboard");
  } finally {
    vi.unstubAllGlobals();
  }
});
