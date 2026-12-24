import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import {
  generateMonthlyOrdersPdfBase64,
  getMonthLabel,
} from "@/lib/monthlyReportPdf";
import {
  MonthlyOrderReport,
  Order,
  OrderItem,
  OrderStatus,
} from "@/types/catalog";

export const dynamic = "force-dynamic";

interface DbOrderRow {
  id: number;
  order_code: string;
  shop_name: string;
  email: string;
  phone: string;
  city: string;
  notes: string | null;
  total_pairs: number;
  status: OrderStatus;
  created_at: string;
}

interface DbOrderItemRow {
  order_id: number;
  sku: string;
  name: string;
  brand: OrderItem["brand"];
  selected_color: string;
  size_quantities: Record<string, number> | null;
  total_pairs: number;
}

interface DbReportMetaRow {
  report_month: string;
  label: string;
  order_count: number;
  total_pairs: number;
  created_at: string;
}

function getCurrentMonthStartIso(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01T00:00:00.000Z`;
}

function toYearMonth(iso: string): string {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

async function hydrateOrders(
  sql: ReturnType<typeof getSql>,
  orderRows: DbOrderRow[]
): Promise<Order[]> {
  if (orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const itemRows = (await sql`
    SELECT order_id, sku, name, brand, selected_color, size_quantities, total_pairs
    FROM order_items
    WHERE order_id = ANY(${orderIds}::int[])
    ORDER BY id ASC
  `) as DbOrderItemRow[];

  const itemsByOrder = new Map<number, OrderItem[]>();
  for (const item of itemRows) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id)!.push({
      sku: item.sku,
      name: item.name,
      brand: item.brand,
      selectedColor: item.selected_color,
      sizeQuantities: item.size_quantities || {},
      totalPairs: item.total_pairs,
    });
  }

  return orderRows.map((o) => ({
    id: o.order_code,
    shopName: o.shop_name,
    email: o.email,
    phone: o.phone,
    city: o.city,
    notes: o.notes || undefined,
    items: itemsByOrder.get(o.id) || [],
    totalPairs: o.total_pairs,
    status: o.status,
    createdAt: o.created_at,
  }));
}

export async function GET() {
  try {
    const sql = getSql();

    await sql`
      CREATE TABLE IF NOT EXISTS monthly_order_reports (
        id SERIAL PRIMARY KEY,
        report_month VARCHAR(7) UNIQUE NOT NULL,
        label VARCHAR(40) NOT NULL,
        order_count INTEGER NOT NULL DEFAULT 0,
        total_pairs INTEGER NOT NULL DEFAULT 0,
        pdf_base64 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    const currentMonthStart = getCurrentMonthStartIso();

    // 1. Auto-archive any completed previous-month orders into PDFs in Neon
    const oldOrderRows = (await sql`
      SELECT id, order_code, shop_name, email, phone, city, notes, total_pairs, status, created_at
      FROM orders
      WHERE created_at < ${currentMonthStart}::timestamptz
      ORDER BY created_at ASC
    `) as DbOrderRow[];

    if (oldOrderRows.length > 0) {
      const grouped = new Map<string, DbOrderRow[]>();
      for (const row of oldOrderRows) {
        const ym = toYearMonth(row.created_at);
        if (!grouped.has(ym)) grouped.set(ym, []);
        grouped.get(ym)!.push(row);
      }

      for (const [ym, monthRows] of grouped.entries()) {
        const hydrated = await hydrateOrders(sql, monthRows);
        const totalPairs = hydrated.reduce((s, o) => s + o.totalPairs, 0);
        const label = getMonthLabel(ym);
        const pdfBase64 = generateMonthlyOrdersPdfBase64(ym, hydrated);

        // Save PDF permanently first (never delete raw orders until confirmed stored)
        await sql`
          INSERT INTO monthly_order_reports (report_month, label, order_count, total_pairs, pdf_base64)
          VALUES (${ym}, ${label}, ${hydrated.length}, ${totalPairs}, ${pdfBase64})
          ON CONFLICT (report_month) DO NOTHING
        `;

        // Verify archive exists in DB before removing those month's raw order rows
        const savedCheck = (await sql`
          SELECT report_month FROM monthly_order_reports
          WHERE report_month = ${ym}
          LIMIT 1
        `) as { report_month: string }[];

        if (savedCheck.length > 0) {
          const idsToDelete = monthRows.map((r) => r.id);
          await sql`
            DELETE FROM orders
            WHERE id = ANY(${idsToDelete}::int[])
          `;
        }
      }
    }

    // 2. Fetch ONLY current active month's orders for Admin UI
    const currentRows = (await sql`
      SELECT id, order_code, shop_name, email, phone, city, notes, total_pairs, status, created_at
      FROM orders
      WHERE created_at >= ${currentMonthStart}::timestamptz
      ORDER BY created_at DESC
    `) as DbOrderRow[];

    const orders = await hydrateOrders(sql, currentRows);

    // 3. Fetch ONLY the single most recent archived month PDF metadata for UI
    const latestReportRows = (await sql`
      SELECT report_month, label, order_count, total_pairs, created_at
      FROM monthly_order_reports
      ORDER BY report_month DESC
      LIMIT 1
    `) as DbReportMetaRow[];

    const latestReport: MonthlyOrderReport | null =
      latestReportRows.length > 0
        ? {
            reportMonth: latestReportRows[0].report_month,
            label: latestReportRows[0].label,
            orderCount: latestReportRows[0].order_count,
            totalPairs: latestReportRows[0].total_pairs,
            createdAt: latestReportRows[0].created_at,
          }
        : null;

    return NextResponse.json(
      { ok: true, orders, latestReport },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load orders.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
