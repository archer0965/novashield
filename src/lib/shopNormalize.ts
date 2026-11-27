import {
  DEFAULT_RATING_CATEGORIES,
  getInitialShopConfig,
} from "./mockData";
import type { ShopConfig } from "./types";

export function normalizeShopConfig(
  shopId: string,
  partial?: Partial<ShopConfig>,
): ShopConfig {
  const base = getInitialShopConfig(shopId);
  if (!partial) {
    return base;
  }

  const rawCategories = Array.isArray(partial.ratingCategories)
    ? partial.ratingCategories
        .map((c) => (typeof c === "string" ? c.trim().slice(0, 30) : ""))
        .filter(Boolean)
        .slice(0, 8)
    : base.ratingCategories;

  const plan =
    partial.plan === "FREE" || partial.plan === "PRO" ? partial.plan : base.plan;

  const thresholdRaw =
    typeof partial.thresholdStar === "number"
      ? Math.round(partial.thresholdStar)
      : base.thresholdStar;

  return {
    ...base,
    ...partial,
    shopId,
    shopName:
      typeof partial.shopName === "string" && partial.shopName.trim()
        ? partial.shopName.trim().slice(0, 80)
        : base.shopName,
    plan,
    thresholdStar: Math.max(2, Math.min(5, thresholdRaw)),
    ratingCategories:
      rawCategories.length > 0 ? rawCategories : [...DEFAULT_RATING_CATEGORIES],
    logoUrl: partial.logoUrl ?? base.logoUrl ?? "",
    brandColor: partial.brandColor || base.brandColor || "#F59E0B",
    lineId: partial.lineId ?? base.lineId,
    emailNotification: partial.emailNotification ?? base.emailNotification,
    emailFormEndpoint: partial.emailFormEndpoint ?? base.emailFormEndpoint ?? "",
    ratingMode:
      partial.ratingMode === "single" || partial.ratingMode === "multi"
        ? partial.ratingMode
        : plan === "FREE"
          ? "single"
          : "multi",
  };
}
