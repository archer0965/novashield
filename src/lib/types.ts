export type PlanTier = "FREE" | "PRO";

export type BillingCycle = "monthly" | "yearly";

export type RatingMode = "single" | "multi";

export interface ShopConfig {
  shopId: string;
  shopName: string;
  logoUrl?: string;
  googleReviewUrl: string;
  lineId: string; // 例如 @ourshop
  plan: PlanTier; // 免費版或專業版（專業版僅於綠界付款成功後由伺服器開通）
  billingCycle?: BillingCycle | null;
  planExpiresAt?: string | null; // ISO 8601 到期時間
  reminder3dSentFor?: string | null;
  subscriptionExpired?: boolean;
  thresholdStar: number; // 預設 4 星
  ratingCategories: string[]; // 專業版可自訂，如 ['餐點品質', '服務態度', '環境衛生']
  emailNotification: string; // 店家信箱（免費版客訴通知 + 專業版到期前3天繳費提醒）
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
