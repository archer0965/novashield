import { NextResponse, type NextRequest } from "next/server";

const HUB_NOVASHIELD_BASE = "https://paycheck.com.de/novashield";

/**
 * Nova商譽寶已完整整合至拓新雲端主站（paycheck.com.de/novashield），
 * 共用 Supabase、綠界 ECPay 金流與 Resend 到期提醒。
 * 將舊獨立站網址自動導向主站對應路徑（含 /admin 與 /feedback/[shopId] QR Code）。
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error: "Nova商譽寶已整合至拓新雲端主站，請使用 https://paycheck.com.de/novashield",
        redirectUrl: `${HUB_NOVASHIELD_BASE}/admin`,
      },
      { status: 308, headers: { Location: `${HUB_NOVASHIELD_BASE}${pathname}${search}` } },
    );
  }

  const suffix = pathname === "/" ? "" : pathname;
  return NextResponse.redirect(`${HUB_NOVASHIELD_BASE}${suffix}${search}`, 307);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
