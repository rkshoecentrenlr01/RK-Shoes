import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureMigrations } from "@/lib/migrate";
import { StockStatus } from "@/types/catalog";

export const dynamic = "force-dynamic";

const VALID_STATUSES: StockStatus[] = ["AVAILABLE", "LOW_STOCK", "OUT_OF_STOCK"];

interface BulkProductInput {
  sku?: string;
  name?: string;
  brand?: string;
  category?: string;
  tags?: string[];
  mrp?: number | string | null;
  sizeRange?: string;
  colors?: string[];
  status?: string;
  images?: string[];
  description?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { products?: BulkProductInput[] };
    const rows = Array.isArray(body.products) ? body.products : [];

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No product rows provided." },
        { status: 400 }
      );
    }

    await ensureMigrations();
    const sql = getSql();

    let upsertedCount = 0;
    const skipped: string[] = [];

    for (const r of rows) {
      const sku = String(r.sku || "").trim().toUpperCase();
      const name = String(r.name || "").trim();
      if (!sku || !name) {
        skipped.push(sku || "(blank SKU)");
        continue;
      }

      const brand = String(r.brand || "Walkaroo").trim();
      const category = String(r.category || "Mens").trim();
      const tags =
        Array.isArray(r.tags) && r.tags.length > 0
          ? [...new Set(r.tags.map((t) => String(t).trim()).filter(Boolean))]
          : [category];
      const mrpNum = Number(r.mrp);
      const mrp =
        Number.isFinite(mrpNum) && mrpNum > 0
          ? Math.round(mrpNum * 100) / 100
          : null;
      const sizeRange = String(r.sizeRange || "6 - 10").trim();
      const colors =
        Array.isArray(r.colors) && r.colors.length > 0
          ? [...new Set(r.colors.map((c) => c.trim()).filter(Boolean))]
          : ["Standard"];
      const statusRaw = String(r.status || "AVAILABLE").trim().toUpperCase();
      const status: StockStatus = VALID_STATUSES.includes(statusRaw as StockStatus)
        ? (statusRaw as StockStatus)
        : "AVAILABLE";
      const images =
        Array.isArray(r.images) && r.images.length > 0
          ? [...new Set(r.images.map((u) => u.trim()).filter(Boolean))].slice(0, 4)
          : ["/images/prod-sandal.jpg"];
      const description = String(r.description || "").trim();

      await sql`
        INSERT INTO products (
          sku, name, brand, category, tags, mrp, pack_size, size_range,
          colors, status, images, is_new_arrival, is_best_seller, description
        )
        VALUES (
          ${sku}, ${name}, ${brand}, ${category}, ${tags}, ${mrp}, ${1}, ${sizeRange},
          ${colors}, ${status}, ${images}, ${true}, ${false}, ${description}
        )
        ON CONFLICT (sku) DO UPDATE SET
          name = EXCLUDED.name,
          brand = EXCLUDED.brand,
          category = EXCLUDED.category,
          tags = EXCLUDED.tags,
          mrp = EXCLUDED.mrp,
          size_range = EXCLUDED.size_range,
          colors = EXCLUDED.colors,
          status = EXCLUDED.status,
          images = EXCLUDED.images,
          description = EXCLUDED.description,
          updated_at = NOW()
      `;
      upsertedCount++;
    }

    return NextResponse.json({
      ok: true,
      upsertedCount,
      skipped,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bulk import failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
