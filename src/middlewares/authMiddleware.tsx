// middlewares/authMiddleware.ts
import type { NextRequest } from "next/server";
import { adminReturnPath } from "@/lib/admin-return-path";
import { NextResponse } from "next/server";

export async function authMiddleware(request: NextRequest) {
  const token = request.cookies.get("accessToken")?.value;
  const pathname = request.nextUrl.pathname;

  const isLoginPage = request.nextUrl.pathname === "/login";
  const isRoot = pathname === "/";

  const login = new URL("/login", request.url);
  const destination = adminReturnPath(pathname + request.nextUrl.search);
  if (destination !== "/dashboard") login.searchParams.set("next", destination);
  if (!token) {
    if (isLoginPage) return null;
    return NextResponse.redirect(login);
  }

  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/admins/me`,
      {
        method: "GET",
        headers: {
          Authorization: `${token}`,
        },
      },
    );

    if (!res.ok) {
      if (isLoginPage || isRoot) return null;
      return NextResponse.redirect(login);
    }

    if (isLoginPage || isRoot) {
      return NextResponse.redirect(
        new URL(
          isLoginPage
            ? adminReturnPath(request.nextUrl.searchParams.get("next"))
            : "/dashboard",
          request.url,
        ),
      );
    }

    return null; // 정상 통과
  } catch (err) {
    console.error("Auth validation failed:", err);
    if (isLoginPage) return null;
    return NextResponse.redirect(login);
  }

  return null; // 아무것도 안 하면 통과
}
