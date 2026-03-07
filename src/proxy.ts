import { NextResponse } from "next/server";

import { auth } from "@/auth";

const publicRoutes = new Set(["/login"]);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic = publicRoutes.has(pathname);
  const isAuthRoute = pathname.startsWith("/api/auth");

  if (isPublic || isAuthRoute) {
    if (pathname === "/login" && req.auth?.user) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  }

  if (!req.auth?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
