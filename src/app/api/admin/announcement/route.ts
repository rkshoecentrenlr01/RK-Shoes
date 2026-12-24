import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string; enabled?: boolean };
    const text = String(body.text || "").trim().slice(0, 320);
    const enabled = Boolean(body.enabled);

    const sql = getSql();

    await sql`
      INSERT INTO site_settings (key, value, enabled, updated_at)
      VALUES ('announcement', ${text}, ${enabled}, NOW())
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value,
        enabled = EXCLUDED.enabled,
        updated_at = NOW()
    `;

    return NextResponse.json({
      ok: true,
      announcement: { text, enabled },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save announcement.",
      },
      { status: 500 }
    );
  }
}
