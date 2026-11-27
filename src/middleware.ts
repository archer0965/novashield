import { NextResponse, type NextRequest } from "next/server";

const HUB_NOVASHIELD_BASE = "https://paycheck.com.de/novashield";

/**
 * Nova商譽寶已完整整合至拓新雲端主站（paycheck.com.de/novashield），
 * 共用 Supabase、綠界 ECPay 金流與 Resend 到期提醒。
 * 將舊獨立站網址自動導向主站對應路徑（含 /admin 與 /feedback/[shopId] QR Code）。
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 舊獨立站仍持有 Neon 店家資料；API 回呼與 QR 回饋頁須維持可用，避免付款回呼被 308 擋下或顧客掃碼失效。
  if (pathname.startsWith("/api/") || pathname.startsWith("/feedback/")) {
    return NextResponse.next();
  }

  const suffix = pathname === "/" ? "" : pathname;
  return NextResponse.redirect(`${HUB_NOVASHIELD_BASE}${suffix}${search}`, 307);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
