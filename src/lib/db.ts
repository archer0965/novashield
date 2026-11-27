import { neon } from "@neondatabase/serverless";
import { getInitialShopConfig } from "./mockData";
import { normalizeShopConfig } from "./shopNormalize";
import { calculateNextExpiry } from "./subscription";
import type { BillingCycle, PlanTier, ShopConfig } from "./types";

type SqlClient = ReturnType<typeof neon>;

let sqlClient: SqlClient | null = null;
let schemaReady: Promise<void> | null = null;

function getConnectionString(): string {
  return (process.env.POSTGRES_URL ?? process.env.DATABASE_URL ?? "").trim();
}

export function isDatabaseConfigured(): boolean {
  return getConnectionString() !== "";
}

function getSql(): SqlClient {
  const url = getConnectionString();
  if (!url) {
    throw new DatabaseNotConfiguredError();
  }
  sqlClient ??= neon(url);
  return sqlClient;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_NOT_CONFIGURED");
    this.name = "DatabaseNotConfiguredError";
  }
}

interface ShopConfigRow {
  shop_id: string;
  config: Partial<ShopConfig>;
  plan: string | null;
  billing_cycle: string | null;
  plan_expires_at: string | Date | null;
  reminder_3d_for: string | Date | null;
}

function toIsoOrNull(val: string | Date | null | undefined): string | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function rowToShopConfig(row: ShopConfigRow): ShopConfig {
  const dbPlan: PlanTier =
    row.plan === "PRO" || row.config?.plan === "PRO" ? "PRO" : "FREE";
  const dbCycle: BillingCycle | null =
    row.billing_cycle === "yearly" || row.billing_cycle === "monthly"
      ? row.billing_cycle
      : row.config?.billingCycle === "yearly" ||
          row.config?.billingCycle === "monthly"
        ? row.config.billingCycle
        : null;
  const dbExpiresAt =
    toIsoOrNull(row.plan_expires_at) ?? row.config?.planExpiresAt ?? null;
  const dbReminder = toIsoOrNull(row.reminder_3d_for);

  return normalizeShopConfig(row.shop_id, {
    ...row.config,
    shopId: row.shop_id,
    plan: dbPlan,
    billingCycle: dbCycle,
    planExpiresAt: dbExpiresAt,
    reminder3dSentFor: dbReminder,
  });
}

function ensureSchema(): Promise<void> {
  schemaReady ??= (async () => {
    const sql = getSql();
    await sql`
      CREATE TABLE IF NOT EXISTS shop_configs (
        shop_id TEXT PRIMARY KEY,
        config JSONB NOT NULL,
        plan TEXT NOT NULL DEFAULT 'FREE',
        billing_cycle TEXT,
        plan_expires_at TIMESTAMPTZ,
        reminder_3d_for TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    await sql`ALTER TABLE shop_configs ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'FREE'`;
    await sql`ALTER TABLE shop_configs ADD COLUMN IF NOT EXISTS billing_cycle TEXT`;
    await sql`ALTER TABLE shop_configs ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ`;
    await sql`ALTER TABLE shop_configs ADD COLUMN IF NOT EXISTS reminder_3d_for TIMESTAMPTZ`;
    await sql`
      CREATE TABLE IF NOT EXISTS ecpay_processed_trades (
        merchant_trade_no TEXT PRIMARY KEY,
        shop_id TEXT NOT NULL,
        billing_cycle TEXT NOT NULL,
        amount INTEGER NOT NULL,
        rtn_code TEXT NOT NULL,
        processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
  })().catch((error: unknown) => {
    schemaReady = null;
    throw error;
  });
  return schemaReady;
}

export async function listShopConfigs(): Promise<Record<string, ShopConfig>> {
  await ensureSchema();
  const rows = (await getSql()`
    SELECT shop_id, config, plan, billing_cycle, plan_expires_at, reminder_3d_for
    FROM shop_configs
  `) as ShopConfigRow[];

  const result: Record<string, ShopConfig> = {};
  for (const row of rows) {
    result[row.shop_id] = rowToShopConfig(row);
  }
  return result;
}

export async function getShopConfig(shopId: string): Promise<ShopConfig | null> {
  await ensureSchema();
  const rows = (await getSql()`
    SELECT shop_id, config, plan, billing_cycle, plan_expires_at, reminder_3d_for
    FROM shop_configs
    WHERE shop_id = ${shopId}
    LIMIT 1
  `) as ShopConfigRow[];

  if (rows.length === 0) {
    return null;
  }
  return rowToShopConfig(rows[0]);
}

/**
 * Updates editable merchant settings while strictly preserving server-owned
 * subscription fields (plan, billing_cycle, plan_expires_at) so clients cannot
 * self-upgrade to PRO without verified ECPay payment.
 */
export async function upsertShopSettings(
  shopId: string,
  incoming: Partial<ShopConfig>,
): Promise<ShopConfig> {
  await ensureSchema();
  const existing = await getShopConfig(shopId);
  const base = existing ?? getInitialShopConfig(shopId);

  const authoritativePlan: PlanTier = base.plan;
  const authoritativeCycle: BillingCycle | null = base.billingCycle ?? null;
  const authoritativeExpiresAt: string | null = base.planExpiresAt ?? null;
  const authoritativeReminder: string | null = base.reminder3dSentFor ?? null;

  const merged = normalizeShopConfig(shopId, {
    ...base,
    ...incoming,
    shopId,
    plan: authoritativePlan,
    billingCycle: authoritativeCycle,
    planExpiresAt: authoritativeExpiresAt,
    reminder3dSentFor: authoritativeReminder,
  });

  const payload = JSON.stringify(merged);
  await getSql()`
    INSERT INTO shop_configs (
      shop_id, config, plan, billing_cycle, plan_expires_at, reminder_3d_for, updated_at
    )
    VALUES (
      ${shopId},
      ${payload}::jsonb,
      ${merged.plan},
      ${merged.billingCycle ?? null},
      ${merged.planExpiresAt ?? null},
      ${merged.reminder3dSentFor ?? null},
      now()
    )
    ON CONFLICT (shop_id)
    DO UPDATE SET
      config = EXCLUDED.config,
      updated_at = now()
  `;

  return merged;
}

/**
 * Idempotently claims an ECPay MerchantTradeNo before granting PRO access.
 * Returns false if this trade was already processed (safe duplicate ack).
 */
export async function claimEcpayTrade(params: {
  merchantTradeNo: string;
  shopId: string;
  billingCycle: BillingCycle;
  amount: number;
  rtnCode: string;
}): Promise<boolean> {
  await ensureSchema();
  const rows = (await getSql()`
    INSERT INTO ecpay_processed_trades (
      merchant_trade_no, shop_id, billing_cycle, amount, rtn_code
    )
    VALUES (
      ${params.merchantTradeNo},
      ${params.shopId},
      ${params.billingCycle},
      ${params.amount},
      ${params.rtnCode}
    )
    ON CONFLICT (merchant_trade_no) DO NOTHING
    RETURNING merchant_trade_no
  `) as { merchant_trade_no: string }[];

  return rows.length > 0;
}

export async function releaseEcpayTradeClaim(
  merchantTradeNo: string,
): Promise<void> {
  await ensureSchema();
  await getSql()`
    DELETE FROM ecpay_processed_trades
    WHERE merchant_trade_no = ${merchantTradeNo}
  `;
}

/**
 * Activates or extends PRO subscription ONLY from verified ECPay callback.
 */
export async function activateShopProSubscription(params: {
  shopId: string;
  cycle: BillingCycle;
}): Promise<ShopConfig> {
  await ensureSchema();
  const existing = await getShopConfig(params.shopId);
  const base = existing ?? getInitialShopConfig(params.shopId);

  const nextExpiresAt = calculateNextExpiry({
    cycle: params.cycle,
    currentExpiresAt: base.planExpiresAt,
  });

  const upgraded = normalizeShopConfig(params.shopId, {
    ...base,
    shopId: params.shopId,
    plan: "PRO",
    billingCycle: params.cycle,
    planExpiresAt: nextExpiresAt,
    reminder3dSentFor: null,
    ratingMode: "multi",
  });

  const payload = JSON.stringify(upgraded);
  await getSql()`
    INSERT INTO shop_configs (
      shop_id, config, plan, billing_cycle, plan_expires_at, reminder_3d_for, updated_at
    )
    VALUES (
      ${params.shopId},
      ${payload}::jsonb,
      'PRO',
      ${params.cycle},
      ${nextExpiresAt},
      NULL,
      now()
    )
    ON CONFLICT (shop_id)
    DO UPDATE SET
      config = EXCLUDED.config,
      plan = 'PRO',
      billing_cycle = EXCLUDED.billing_cycle,
      plan_expires_at = EXCLUDED.plan_expires_at,
      reminder_3d_for = NULL,
      updated_at = now()
  `;

  return upgraded;
}

export interface ExpiringShopCandidate {
  shopId: string;
  shopName: string;
  emailNotification: string;
  billingCycle: BillingCycle | null;
  planExpiresAt: string;
  reminder3dSentFor: string | null;
}

/**
 * Lists active PRO shops expiring within the next 4 days that have not yet
 * received a reminder for their current expiry timestamp.
 */
export async function listExpiringProShops(
  now = new Date(),
): Promise<ExpiringShopCandidate[]> {
  await ensureSchema();
  const inFourDays = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
  const rows = (await getSql()`
    SELECT shop_id, config, plan, billing_cycle, plan_expires_at, reminder_3d_for
    FROM shop_configs
    WHERE plan = 'PRO'
      AND plan_expires_at IS NOT NULL
      AND plan_expires_at > ${now.toISOString()}
      AND plan_expires_at <= ${inFourDays.toISOString()}
      AND (reminder_3d_for IS NULL OR reminder_3d_for <> plan_expires_at)
  `) as ShopConfigRow[];

  return rows
    .map((row) => rowToShopConfig(row))
    .filter((shop) => Boolean(shop.planExpiresAt && shop.emailNotification))
    .map((shop) => ({
      shopId: shop.shopId,
      shopName: shop.shopName,
      emailNotification: shop.emailNotification,
      billingCycle: shop.billingCycle ?? "monthly",
      planExpiresAt: shop.planExpiresAt!,
      reminder3dSentFor: shop.reminder3dSentFor ?? null,
    }));
}

export async function markExpiryReminderSent(
  shopId: string,
  expectedExpiresAt: string,
): Promise<void> {
  await ensureSchema();
  await getSql()`
    UPDATE shop_configs
    SET reminder_3d_for = ${expectedExpiresAt}::timestamptz,
        updated_at = now()
    WHERE shop_id = ${shopId}
      AND plan_expires_at = ${expectedExpiresAt}::timestamptz
  `;
}
