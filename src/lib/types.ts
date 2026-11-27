export type PlanTier = "FREE" | "PRO";

export type RatingMode = "single" | "multi";

export interface ShopConfig {
  shopId: string;
  shopName: string;
  logoUrl?: string;
  googleReviewUrl: string;
  lineId: string; // 例如 @ourshop
  plan: PlanTier; // 免費版或專業版 (預設可透過切換模擬)
  thresholdStar: number; // 預設 4 星
  ratingCategories: string[]; // 專業版可自訂，如 ['餐點品質', '服務態度', '環境衛生']
  emailNotification: string; // 免費版接收客訴信箱
  tagline?: string;
  brandColor?: string;
  emailFormEndpoint?: string;
  ratingMode?: RatingMode;
}

export interface DimensionScore {
  label: string;
  score: number;
}

export interface LineDeepLinkResult {
  lineOfficialId: string;
  messageText: string;
  deepLinkUrl: string;
}

export interface EmailFeedbackResult {
  mode: "live" | "mock";
  providerLabel: string;
  recipientEmail: string;
  subject: string;
  bodyText: string;
  sentAt: string;
}
