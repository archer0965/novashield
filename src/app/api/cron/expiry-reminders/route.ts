import { NextResponse } from "next/server";
import { sendExpiryReminderEmail } from "@/lib/billingEmail";
import { authorizeCronRequest } from "@/lib/cron-auth";
import {
  DatabaseNotConfiguredError,
  listExpiringProShops,
  markExpiryReminderSent,
} from "@/lib/db";
import { daysUntilExpiry } from "@/lib/subscription";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function runReminders() {
  const now = new Date();
  const candidates = await listExpiringProShops(now);

  let sent = 0;
  let skipped = 0;
  const skipReasons: Record<string, number> = {};

  for (const shop of candidates) {
    const daysLeft = daysUntilExpiry(shop.planExpiresAt, now);

    // Send once when 1 to 3 days remain before expiry (primary trigger: 3 days before expiry)
    if (daysLeft < 1 || daysLeft > 3) {
      skipped += 1;
      skipReasons.outside_3d_window = (skipReasons.outside_3d_window || 0) + 1;
      continue;
    }

    if (shop.reminder3dSentFor === shop.planExpiresAt) {
      skipped += 1;
      skipReasons.already_sent = (skipReasons.already_sent || 0) + 1;
      continue;
    }

    const mail = await sendExpiryReminderEmail({
      to: shop.emailNotification,
      shopId: shop.shopId,
      shopName: shop.shopName,
      billingCycle: shop.billingCycle,
      expiresAt: shop.planExpiresAt,
      daysLeft,
    });

    if (!mail.ok) {
      skipped += 1;
      const reason = mail.skipped ? "resend_not_configured" : "mail_failed";
      skipReasons[reason] = (skipReasons[reason] || 0) + 1;
      continue;
    }

    await markExpiryReminderSent(shop.shopId, shop.planExpiresAt);
    sent += 1;
  }

  return {
    checked: candidates.length,
    sent,
    skipped,
    skipReasons,
    at: now.toISOString(),
  };
}

export async function GET(request: Request) {
  if (!authorizeCronRequest(request, "novashield-expiry-reminders")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await runReminders();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: "DATABASE_NOT_CONFIGURED" },
        { status: 503 },
      );
    }
    console.error("[novashield-expiry-reminders]", error);
    return NextResponse.json(
      { ok: false, error: "CRON_FAILED" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
