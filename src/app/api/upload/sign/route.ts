import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ALLOWED_FOLDERS: Record<string, string> = {
  products: "rk-shoes/products",
  banners: "rk-shoes/banners",
};

export async function POST(req: NextRequest) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          "Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.",
      },
      { status: 500 }
    );
  }

  let folderKey = "products";
  try {
    const body = (await req.json().catch(() => ({}))) as { folder?: string };
    if (body.folder && ALLOWED_FOLDERS[body.folder]) {
      folderKey = body.folder;
    }
  } catch {
    // default to products
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = ALLOWED_FOLDERS[folderKey];

  // Cloudinary signature requires parameters sorted alphabetically
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign + apiSecret)
    .digest("hex");

  return NextResponse.json({
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
  });
}
