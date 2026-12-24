import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { CelebrationPoster, SiteAnnouncement } from "@/types/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = getSql();

    const settingRows = (await sql`
      SELECT value, enabled
      FROM site_settings
      WHERE key = 'announcement'
      LIMIT 1
    `) as { value: string; enabled: boolean }[];

    const announcement: SiteAnnouncement =
      settingRows.length > 0
        ? { text: settingRows[0].value, enabled: Boolean(settingRows[0].enabled) }
        : { text: "", enabled: false };

    const posterRows = (await sql`
      SELECT id, image_url, public_id, title, created_at
      FROM celebration_posters
      ORDER BY created_at DESC, id DESC
    `) as {
      id: number;
      image_url: string;
      public_id: string;
      title: string;
      created_at: string;
    }[];

    const posters: CelebrationPoster[] = posterRows.map((p) => ({
      id: p.id,
      imageUrl: p.image_url,
      publicId: p.public_id,
      title: p.title || "",
      createdAt: p.created_at,
    }));

    return NextResponse.json(
      { ok: true, announcement, posters },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    // Graceful empty fallback so public pages never break if DB is briefly unreachable
    return NextResponse.json({
      ok: false,
      announcement: { text: "", enabled: false },
      posters: [],
      error: err instanceof Error ? err.message : "Failed to load site data",
    });
  }
}
