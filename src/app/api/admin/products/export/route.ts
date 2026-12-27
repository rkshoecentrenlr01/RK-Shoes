import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getSql } from "@/lib/db";
import { formatMrp } from "@/lib/products";

export const dynamic = "force-dynamic";

interface ExportRow {
  sku: string;
  name: string;
  brand: string;
  category: string;
  tags: string[] | null;
  size_range: string;
  mrp: number | string | null;
  colors: string[] | null;
  status: string;
  images: string[] | null;
  description: string | null;
}

export async function GET() {
  try {
    const sql = getSql();
    const rows = (await sql`
      SELECT sku, name, brand, category, tags, size_range, mrp, colors, status, images, description
      FROM products
      ORDER BY brand ASC, sku ASC
    `) as ExportRow[];

    const sheetRows = rows.map((r) => ({
      sku: r.sku,
      name: r.name,
      brand: r.brand,
      category: r.category,
      tags: Array.isArray(r.tags) && r.tags.length > 0 ? r.tags.join(", ") : r.category,
      sizeRange: r.size_range || "6 - 10",
      mrp: formatMrp(r.mrp),
      colors: Array.isArray(r.colors) ? r.colors.join(", ") : "Standard",
      status: r.status || "AVAILABLE",
      images: Array.isArray(r.images) ? r.images.join("|") : "",
      description: r.description || "",
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    XLSX.utils.book_append_sheet(wb, ws, "Products_Backup");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="RK-Shoes-Catalog-Backup-${dateStamp}.xlsx"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to export backup file.",
      },
      { status: 500 }
    );
  }
}
