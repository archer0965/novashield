import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError, listShopConfigs } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const shops = await listShopConfigs();
    return NextResponse.json({ ok: true, shops });
  } catch (error) {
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
}
