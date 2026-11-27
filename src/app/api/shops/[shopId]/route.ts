import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  getShopConfig,
  upsertShopSettings,
} from "@/lib/db";
import type { ShopConfig } from "@/lib/types";
import { sanitizeShopId } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_000_000;

type RouteContext = { params: Promise<{ shopId: string }> };

function errorResponse(error: unknown) {
  if (error instanceof DatabaseNotConfiguredError) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_NOT_CONFIGURED" },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { ok: false, error: "DATABASE_ERROR" },
    { status: 500 },
  );
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { shopId: rawShopId } = await context.params;
  const shopId = sanitizeShopId(rawShopId);
  if (!shopId) {
    return NextResponse.json(
      { ok: false, error: "INVALID_SHOP_ID" },
      { status: 400 },
    );
  }

  try {
    const config = await getShopConfig(shopId);
    if (!config) {
      return NextResponse.json(
        { ok: false, error: "NOT_FOUND" },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { shopId: rawShopId } = await context.params;
  const shopId = sanitizeShopId(rawShopId);
  if (!shopId) {
    return NextResponse.json(
      { ok: false, error: "INVALID_SHOP_ID" },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: "PAYLOAD_TOO_LARGE" },
      { status: 413 },
    );
  }

  let body: Partial<ShopConfig>;
  try {
    body = JSON.parse(rawBody) as Partial<ShopConfig>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON" },
      { status: 400 },
    );
  }

  // Strip client-supplied subscription fields; only verified ECPay callback unlocks PRO.
  const safeSettings: Partial<ShopConfig> = {
    shopName: body.shopName,
    tagline: body.tagline,
    logoUrl: body.logoUrl,
    brandColor: body.brandColor,
    googleReviewUrl: body.googleReviewUrl,
    lineId: body.lineId,
    thresholdStar: body.thresholdStar,
    ratingCategories: body.ratingCategories,
    emailNotification: body.emailNotification,
    emailFormEndpoint: body.emailFormEndpoint,
    ratingMode: body.ratingMode,
  };

  try {
    const config = await upsertShopSettings(shopId, safeSettings);
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    return errorResponse(error);
  }
}
