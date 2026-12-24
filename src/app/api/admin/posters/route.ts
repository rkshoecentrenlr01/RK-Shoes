import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      imageUrl?: string;
      publicId?: string;
      title?: string;
    };

    const imageUrl = String(body.imageUrl || "").trim();
    const publicId = String(body.publicId || "").trim();
    const title = String(body.title || "").trim().slice(0, 160);

    if (!imageUrl || !publicId) {
      return NextResponse.json(
        { error: "imageUrl and publicId are required." },
        { status: 400 }
      );
    }

    const sql = getSql();

    const rows = (await sql`
      INSERT INTO celebration_posters (image_url, public_id, title)
      VALUES (${imageUrl}, ${publicId}, ${title})
      RETURNING id, image_url, public_id, title, created_at
    `) as {
      id: number;
      image_url: string;
      public_id: string;
      title: string;
      created_at: string;
    }[];

    return NextResponse.json({
      ok: true,
      poster: {
        id: rows[0].id,
        imageUrl: rows[0].image_url,
        publicId: rows[0].public_id,
        title: rows[0].title,
        createdAt: rows[0].created_at,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save poster." },
      { status: 500 }
    );
  }
}
