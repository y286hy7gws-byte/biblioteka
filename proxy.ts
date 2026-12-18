import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n";

export function proxy(request: NextRequest) {
  const queryLang = request.nextUrl.searchParams.get("lang");
  if (queryLang !== "kk" && queryLang !== "ru") return NextResponse.next();

  const current = request.cookies.get(LANG_COOKIE)?.value;
  if (current === queryLang) return NextResponse.next();

  const headers = new Headers(request.headers);
  const cookieHeader = request.headers.get("cookie");
  const cookies = cookieHeader
    ? cookieHeader
        .split(/;\s*/)
        .filter((part) => part && !part.startsWith(`${LANG_COOKIE}=`))
    : [];
  cookies.push(`${LANG_COOKIE}=${queryLang}`);
  headers.set("cookie", cookies.join("; "));

  const response = NextResponse.next({ request: { headers } });
  response.cookies.set(LANG_COOKIE, queryLang, {
    path: "/",
    maxAge: 31536000,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
