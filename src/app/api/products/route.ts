import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { ensureMigrations } from "@/lib/migrate";
import { mapProductRow, ProductRow } from "@/lib/products";
import { INITIAL_PRODUCTS } from "@/data/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureMigrations();
    const sql = getSql();
    const { searchParams } = req.nextUrl;

    const brand = (searchParams.get("brand") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const q = (searchParams.get("q") || "").trim();
    const status = (searchParams.get("status") || "").trim();

    const rawPage = Number(searchParams.get("page") || "1");
    const rawLimit = Number(searchParams.get("limit") || "24");
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(100, Math.floor(rawLimit))
        : 24;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (brand && brand !== "All") {
      params.push(brand);
      conditions.push(`brand = $${params.length}`);
    }

    if (category && category !== "All") {
      if (category === "Hawai" || category === "Hawaii") {
        params.push("Hawai", "Hawaii");
        conditions.push(
          `(category IN ($${params.length - 1}, $${params.length}) OR $${params.length - 1} = ANY(tags) OR $${params.length} = ANY(tags))`
        );
      } else {
        params.push(category);
        conditions.push(`(category = $${params.length} OR $${params.length} = ANY(tags))`);
      }
    }

    if (status && status !== "All") {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(sku ILIKE $${params.length} OR name ILIKE $${params.length} OR brand ILIKE $${params.length})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countQuery = `
      SELECT
        COUNT(*)::int AS total_count,
        COUNT(*) FILTER (WHERE status <> 'OUT_OF_STOCK')::int AS available_count
      FROM products
      ${whereClause}
    `;

    const countRows = (await sql.query(countQuery, params)) as {
      total_count: number;
      available_count: number;
    }[];

    const totalCount = countRows[0]?.total_count ?? 0;
    const availableCount = countRows[0]?.available_count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));

    const dataParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        id, sku, name, brand, category, tags, mrp, pack_size, size_range,
        colors, stock_matrix, status, images, is_new_arrival, is_best_seller, is_featured, description
      FROM products
      ${whereClause}
      ORDER BY is_featured DESC, created_at DESC, id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;

    const rows = (await sql.query(dataQuery, dataParams)) as ProductRow[];

    return NextResponse.json(
      {
        products: rows.map(mapProductRow),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          availableCount,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    // Local-only fallback when Neon is unreachable behind corporate DNS (never runs in Vercel production/preview)
    if (process.env.NODE_ENV === "development") {
      const { searchParams } = req.nextUrl;
      const brand = (searchParams.get("brand") || "").trim();
      const category = (searchParams.get("category") || "").trim();
      const q = (searchParams.get("q") || "").trim().toLowerCase();
      const status = (searchParams.get("status") || "").trim();
      const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
      const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "24") || 24));

      const localCatalog = Array.from({ length: 220 }, (_, i) => {
        const base = INITIAL_PRODUCTS[i % INITIAL_PRODUCTS.length];
        const batch = Math.floor(i / INITIAL_PRODUCTS.length) + 1;
        return batch === 1
          ? { ...base, mrp: base.mrp ?? 249 + (i % 6) * 50 }
          : {
              ...base,
              id: `${base.id}-d${batch}-${i}`,
              sku: `${base.sku}-D${i + 1}`,
              name: `${base.name} (Lot ${batch})`,
              mrp: 199 + (i % 8) * 50,
            };
      });

      const filtered = localCatalog.filter((p) => {
        if (brand && brand !== "All" && p.brand !== brand) return false;
        if (category && category !== "All" && p.category !== category) return false;
        if (status && status !== "All" && p.status !== status) return false;
        if (
          q &&
          !p.sku.toLowerCase().includes(q) &&
          !p.name.toLowerCase().includes(q) &&
          !p.brand.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });

      const totalCount = filtered.length;
      const availableCount = filtered.filter((p) => p.status !== "OUT_OF_STOCK").length;
      const totalPages = Math.max(1, Math.ceil(totalCount / limit));
      const slice = filtered.slice((page - 1) * limit, page * limit);

      return NextResponse.json({
        products: slice,
        pagination: { page, limit, totalCount, totalPages, availableCount },
        localFallback: true,
      });
    }

    const message =
      err instanceof Error ? err.message : "Failed to fetch products";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
