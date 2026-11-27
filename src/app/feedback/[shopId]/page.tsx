import { notFound } from "next/navigation";
import { FeedbackPageClient } from "@/components/feedback/FeedbackPageClient";
import { getShopConfig, isDatabaseConfigured } from "@/lib/db";
import { getInitialShopConfig } from "@/lib/mockData";
import { sanitizeShopId } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface FeedbackPageProps {
  params: Promise<{ shopId: string }>;
}

export default async function FeedbackPage({ params }: FeedbackPageProps) {
  const { shopId: rawShopId } = await params;
  const shopId = sanitizeShopId(rawShopId);

  if (!shopId) {
    notFound();
  }

  let initialShop = getInitialShopConfig(shopId);
  if (isDatabaseConfigured()) {
    try {
      const fromDb = await getShopConfig(shopId);
      if (fromDb) {
        initialShop = fromDb;
      }
    } catch {
      // fallback to initial shop config if database is unreachable
    }
  }

  return <FeedbackPageClient initialShop={initialShop} />;
}
