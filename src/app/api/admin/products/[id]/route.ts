import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureMigrations } from "@/lib/migrate";
import { mapProductRow, ProductRow } from "@/lib/products";
import { BrandName, CategoryName, StockStatus } from "@/types/catalog";

export const dynamic = "force-dynamic";

const VALID_STATUSES: StockStatus[] = ["AVAILABLE", "LOW_STOCK", "OUT_OF_STOCK"];

interface UpdateProductBody {
  sku?: string;
  name?: string;
  brand?: BrandName;
  category?: CategoryName;
  tags?: CategoryName[];
  mrp?: number;
  sizeRange?: string;
  colors?: string[];
  stockMatrix?: Record<string, Record<string, boolean>>;
  status?: StockStatus;
  images?: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  description?: string;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const body = (await req.json()) as UpdateProductBody;
    const updates: string[] = [];
    const values: unknown[] = [];

    if (body.sku !== undefined) {
      values.push(body.sku.trim().toUpperCase());
      updates.push(`sku = $${values.length}`);
    }
    if (body.name !== undefined) {
      values.push(body.name.trim());
      updates.push(`name = $${values.length}`);
    }
    if (body.brand !== undefined) {
      values.push(body.brand);
      updates.push(`brand = $${values.length}`);
    }
    if (body.category !== undefined) {
      values.push(body.category);
      updates.push(`category = $${values.length}`);
    }
    if (Array.isArray(body.tags) && body.tags.length > 0) {
      values.push([...new Set(body.tags.map((t) => String(t).trim()).filter(Boolean))]);
      updates.push(`tags = $${values.length}`);
    }
    if (body.mrp !== undefined) {
      const m =
        Number(body.mrp) > 0 ? Math.round(Number(body.mrp) * 100) / 100 : null;
      values.push(m);
      updates.push(`mrp = $${values.length}`);
    }
    if (body.sizeRange !== undefined) {
      values.push(body.sizeRange.trim());
      updates.push(`size_range = $${values.length}`);
    }
    if (Array.isArray(body.colors) && body.colors.length > 0) {
      values.push(body.colors.map((c) => c.trim()).filter(Boolean));
      updates.push(`colors = $${values.length}`);
    }
    if (body.stockMatrix && typeof body.stockMatrix === "object") {
      values.push(JSON.stringify(body.stockMatrix));
      updates.push(`stock_matrix = $${values.length}::jsonb`);
    }
    if (body.status !== undefined) {
      if (!VALID_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid stock status." }, { status: 400 });
      }
      values.push(body.status);
      updates.push(`status = $${values.length}`);
    }
    if (Array.isArray(body.images) && body.images.length > 0) {
      values.push(body.images.map((u) => u.trim()).filter(Boolean).slice(0, 8));
      updates.push(`images = $${values.length}`);
    }
    if (typeof body.isNewArrival === "boolean") {
      values.push(body.isNewArrival);
      updates.push(`is_new_arrival = $${values.length}`);
    }
    if (typeof body.isBestSeller === "boolean") {
      values.push(body.isBestSeller);
      updates.push(`is_best_seller = $${values.length}`);
    }
    if (typeof body.isFeatured === "boolean") {
      if (body.isFeatured) {
        const featuredCountSql = getSql();
        await ensureMigrations();
        const cntRows = (await featuredCountSql`
          SELECT COUNT(*)::int AS cnt
          FROM products
          WHERE is_featured = TRUE AND id <> ${productId}
        `) as { cnt: number }[];
        if ((cntRows[0]?.cnt ?? 0) >= 15) {
          return NextResponse.json(
            {
              error:
                "Maximum of 15 products can be featured. Un-feature an existing item first.",
            },
            { status: 409 }
          );
        }
      }
      values.push(body.isFeatured);
      updates.push(`is_featured = $${values.length}`);
    }
    if (body.description !== undefined) {
      values.push(body.description.trim());
      updates.push(`description = $${values.length}`);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    updates.push(`updated_at = NOW()`);
    values.push(productId);

    await ensureMigrations();
    const sql = getSql();
    const query = `
      UPDATE products
      SET ${updates.join(", ")}
      WHERE id = $${values.length}
      RETURNING
        id, sku, name, brand, category, tags, mrp, pack_size, size_range,
        colors, stock_matrix, status, images, is_new_arrival, is_best_seller, is_featured, description
    `;

    const rows = (await sql.query(query, values)) as ProductRow[];
    if (rows.length === 0) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, product: mapProductRow(rows[0]) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update product.";
    if (message.toLowerCase().includes("unique") || message.toLowerCase().includes("duplicate")) {
      return NextResponse.json(
        { error: "Another product with this SKU already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    await ensureMigrations();
    const sql = getSql();
    const rows = (await sql`
      DELETE FROM products
      WHERE id = ${productId}
      RETURNING id, sku
    `) as { id: number; sku: string }[];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deleted: rows[0] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete product.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
