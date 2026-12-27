import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureMigrations } from "@/lib/migrate";
import { mapProductRow, ProductRow } from "@/lib/products";
import { BrandName, CategoryName, StockStatus } from "@/types/catalog";

export const dynamic = "force-dynamic";

const VALID_STATUSES: StockStatus[] = ["AVAILABLE", "LOW_STOCK", "OUT_OF_STOCK"];

interface CreateProductBody {
  sku?: string;
  name?: string;
  brand?: BrandName;
  category?: CategoryName;
  tags?: CategoryName[];
  mrp?: number;
  packSize?: number;
  sizeRange?: string;
  colors?: string[];
  status?: StockStatus;
  images?: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  description?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CreateProductBody;

    const sku = (body.sku || "").trim().toUpperCase();
    const name = (body.name || "").trim();
    const brand = (body.brand || "Walkaroo").trim();
    const category = (body.category || "Mens").trim();
    const tags =
      Array.isArray(body.tags) && body.tags.length > 0
        ? [...new Set(body.tags.map((t) => String(t).trim()).filter(Boolean))]
        : [category];
    const mrp =
      body.mrp !== undefined && Number(body.mrp) > 0
        ? Math.round(Number(body.mrp) * 100) / 100
        : null;
    const packSize = Number(body.packSize) > 0 ? Math.floor(Number(body.packSize)) : 1;
    const sizeRange = (body.sizeRange || "6 - 10").trim();
    const colors =
      Array.isArray(body.colors) && body.colors.length > 0
        ? body.colors.map((c) => c.trim()).filter(Boolean)
        : ["Standard"];
    const status: StockStatus = VALID_STATUSES.includes(body.status as StockStatus)
      ? (body.status as StockStatus)
      : "AVAILABLE";
    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images.map((u) => u.trim()).filter(Boolean).slice(0, 8)
        : ["/images/prod-sandal.jpg"];
    const isNewArrival = body.isNewArrival ?? true;
    const isBestSeller = body.isBestSeller ?? false;
    const description = (body.description || "").trim();

    if (!sku || !name) {
      return NextResponse.json(
        { error: "SKU and product name are required." },
        { status: 400 }
      );
    }

    await ensureMigrations();
    const sql = getSql();

    const rows = (await sql`
      INSERT INTO products (
        sku, name, brand, category, tags, mrp, pack_size, size_range,
        colors, status, images, is_new_arrival, is_best_seller, description
      )
      VALUES (
        ${sku}, ${name}, ${brand}, ${category}, ${tags}, ${mrp}, ${packSize}, ${sizeRange},
        ${colors}, ${status}, ${images}, ${isNewArrival}, ${isBestSeller}, ${description}
      )
      RETURNING
        id, sku, name, brand, category, tags, mrp, pack_size, size_range,
        colors, stock_matrix, status, images, is_new_arrival, is_best_seller, is_featured, description
    `) as ProductRow[];

    return NextResponse.json(
      { ok: true, product: mapProductRow(rows[0]) },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create product.";
    if (message.toLowerCase().includes("unique") || message.toLowerCase().includes("duplicate")) {
      return NextResponse.json(
        { error: "A product with this SKU already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
