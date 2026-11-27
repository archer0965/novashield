import { neon } from "@neondatabase/serverless";
import { normalizeShopConfig } from "./shopNormalize";
import type { ShopConfig } from "./types";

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

function ensureSchema(): Promise<void> {
  schemaReady ??= (async () => {
    await getSql()`
      CREATE TABLE IF NOT EXISTS shop_configs (
        shop_id TEXT PRIMARY KEY,
        config JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
    SELECT shop_id, config FROM shop_configs
  `) as { shop_id: string; config: Partial<ShopConfig> }[];

  const result: Record<string, ShopConfig> = {};
  for (const row of rows) {
    result[row.shop_id] = normalizeShopConfig(row.shop_id, row.config);
  }
  return result;
}

export async function getShopConfig(shopId: string): Promise<ShopConfig | null> {
  await ensureSchema();
  const rows = (await getSql()`
    SELECT config FROM shop_configs WHERE shop_id = ${shopId} LIMIT 1
  `) as { config: Partial<ShopConfig> }[];

  if (rows.length === 0) {
    return null;
  }
  return normalizeShopConfig(shopId, rows[0].config);
}

export async function upsertShopConfig(config: ShopConfig): Promise<void> {
  await ensureSchema();
  const payload = JSON.stringify(config);
  await getSql()`
    INSERT INTO shop_configs (shop_id, config, updated_at)
    VALUES (${config.shopId}, ${payload}::jsonb, now())
    ON CONFLICT (shop_id)
    DO UPDATE SET config = EXCLUDED.config, updated_at = now()
  `;
}
