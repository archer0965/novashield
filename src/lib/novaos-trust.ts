/**
 * 拓新雲端 NovaOS 統一品牌、法律文件、官方客服與跨站產品矩陣設定。
 * 與主站 paycheck.com.de 及各旗下微服務對齊。
 */

export const NOVAOS_HUB_URL =
  (process.env.NEXT_PUBLIC_NOVAOS_URL || "").trim().replace(/\/+$/, "") ||
  "https://paycheck.com.de";

export const NOVASHIELD_SITE_URL =
  (process.env.NEXT_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "") ||
  "https://novashield-mauve.vercel.app";

/** 官方 LINE 客服（全產品共用） */
export const NOVAOS_LINE_ID = "@469uykad";
export const NOVAOS_LINE_URL = "https://line.me/R/ti/p/@469uykad";
export const NOVAOS_SUPPORT_EMAIL = "archer0965@gmail.com";

export const NOVAOS_LEGAL = {
  hub: `${NOVAOS_HUB_URL}/legal`,
  terms: `${NOVAOS_HUB_URL}/terms`,
  privacy: `${NOVAOS_HUB_URL}/privacy`,
  refund: `${NOVAOS_HUB_URL}/refund`,
  disclaimer: `${NOVAOS_HUB_URL}/disclaimer`,
  contact: `${NOVAOS_HUB_URL}/contact`,
  memberCenter: `${NOVAOS_HUB_URL}/dashboard/pass`,
} as const;

export const NOVAOS_MATRIX = [
  {
    id: "hub",
    name: "NovaOS 主站",
    href: NOVAOS_HUB_URL,
    role: "會員中心／訂閱中控",
  },
  {
    id: "novastore",
    name: "NovaStore",
    href: "https://novastore-omega.vercel.app",
    role: "賣場與對帳",
  },
  {
    id: "booking",
    name: "拓脈預約",
    href: "https://taiwanbiz.vercel.app",
    role: "美業預約與排班",
  },
  {
    id: "novashield",
    name: "Nova商譽寶",
    href: NOVASHIELD_SITE_URL,
    role: "門市好評引導與客訴防護",
  },
  {
    id: "dimension",
    name: "拓維空間",
    href: "https://novadimension.vercel.app",
    role: "AI 空間擬真預覽",
  },
  {
    id: "subkeeper",
    name: "訂閱管家",
    href: "https://temporary-speedy-reef-cy4xhhu.vercel.app",
    role: "個人訂閱管理（永久免費）",
  },
] as const;

export function toSafeLocalPath(raw: string | null | undefined, fallback = "/admin"): string {
  const s = (raw || "").trim();
  if (!s.startsWith("/") || s.startsWith("//") || s.includes("://") || s.includes("@")) {
    return fallback;
  }
  return s;
}

/** 建立 NovaOS 主站統一登入導回連結（經由 /auth/receive 返回本站）。 */
export function getNovaOsLoginUrl(returnPath = "/admin"): string {
  const local = toSafeLocalPath(returnPath, "/admin");
  const receive = `${NOVASHIELD_SITE_URL}/auth/receive?next=${encodeURIComponent(local)}`;
  return `${NOVAOS_HUB_URL}/login?next=${encodeURIComponent(receive)}&product=novashield`;
}

export function getNovaOsSignupUrl(returnPath = "/admin"): string {
  const local = toSafeLocalPath(returnPath, "/admin");
  const receive = `${NOVASHIELD_SITE_URL}/auth/receive?next=${encodeURIComponent(local)}`;
  return `${NOVAOS_HUB_URL}/signup?next=${encodeURIComponent(receive)}&product=novashield`;
}
