import { notFound } from "next/navigation";
import { FeedbackPageClient } from "@/components/feedback/FeedbackPageClient";
import { getInitialShopConfig } from "@/lib/mockData";
import { sanitizeShopId } from "@/lib/validation";

interface FeedbackPageProps {
  params: Promise<{ shopId: string }>;
}

export default async function FeedbackPage({ params }: FeedbackPageProps) {
  const { shopId: rawShopId } = await params;
  const shopId = sanitizeShopId(rawShopId);

  if (!shopId) {
    notFound();
  }

  const initialShop = getInitialShopConfig(shopId);

  return <FeedbackPageClient initialShop={initialShop} />;
}
