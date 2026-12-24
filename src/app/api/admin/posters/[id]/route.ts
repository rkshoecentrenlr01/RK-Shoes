import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

async function destroyCloudinaryAsset(publicId: string): Promise<void> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret || !publicId) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash("sha1")
    .update(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST",
    body: form,
  }).catch(() => {});
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const posterId = Number(id);
    if (!Number.isInteger(posterId) || posterId <= 0) {
      return NextResponse.json({ error: "Invalid poster ID." }, { status: 400 });
    }

    const sql = getSql();
    const rows = (await sql`
      DELETE FROM celebration_posters
      WHERE id = ${posterId}
      RETURNING id, public_id
    `) as { id: number; public_id: string }[];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Poster not found." }, { status: 404 });
    }

    // Permanently remove asset from Cloudinary storage too
    await destroyCloudinaryAsset(rows[0].public_id);

    return NextResponse.json({ ok: true, deletedId: rows[0].id });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to delete poster.",
      },
      { status: 500 }
    );
  }
}
