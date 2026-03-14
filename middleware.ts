import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // const { pathname } = request.nextUrl;
  // const isAuthenticated = request.cookies.get("monetio-admin-auth")?.value === "1";

  // const protectedRoutes = ["/dashboard", "/devices", "/messages", "/settings"];
  // const isProtectedRoute = protectedRoutes.some(
  //   (route) => pathname === route || pathname.startsWith(`${route}/`),
  // );

  // if (isProtectedRoute && !isAuthenticated) {
  //   return NextResponse.redirect(new URL("/login", request.url));
  // }

  // if (pathname === "/login" && isAuthenticated) {
  //   return NextResponse.redirect(new URL("/dashboard", request.url));
  // }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/devices/:path*", "/messages/:path*", "/settings/:path*"],
};
