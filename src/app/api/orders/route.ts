import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { sendOrderEmails } from "@/lib/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { Order, OrderItem } from "@/types/catalog";

export const dynamic = "force-dynamic";

const MAX_ITEMS_PER_ORDER = 100;
const MAX_QTY_PER_SIZE = 10000;

interface CreateOrderBody {
  shopName?: string;
  email?: string;
  phone?: string;
  city?: string;
  notes?: string;
  items?: OrderItem[];
}

export async function POST(req: NextRequest) {
  // In-code rate limit: max 8 orders per 10 minutes per IP
  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:${ip}`, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many order requests. Please wait ${limit.retryAfterSec}s and try again.`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as CreateOrderBody;

    const shopName = (body.shopName || "").trim().slice(0, 100);
    const email = (body.email || "").trim().slice(0, 120);
    const phone = (body.phone || "").trim();
    const city = (body.city || "").trim().slice(0, 60);
    const notes = (body.notes || "").trim().slice(0, 400) || null;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!shopName || !email || !phone || !city) {
      return NextResponse.json(
        { error: "Shop name, email, mobile number, and city are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address with a domain." },
        { status: 400 }
      );
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0 || rawItems.length > MAX_ITEMS_PER_ORDER) {
      return NextResponse.json(
        {
          error: `Order must contain between 1 and ${MAX_ITEMS_PER_ORDER} line items.`,
        },
        { status: 400 }
      );
    }

    // Recompute all quantities & totals strictly on the server (never trust client totals)
    const sanitizedItems: OrderItem[] = [];
    for (const raw of rawItems) {
      if (!raw || typeof raw.sku !== "string" || typeof raw.name !== "string") {
        continue;
      }
      const sku = raw.sku.trim().slice(0, 64);
      const name = raw.name.trim().slice(0, 200);
      const brand = (String(raw.brand || "Others").trim().slice(0, 32) ||
        "Others") as OrderItem["brand"];
      const selectedColor =
        String(raw.selectedColor || "Standard").trim().slice(0, 64) ||
        "Standard";

      const cleanSizes: Record<string, number> = {};
      let computedLineTotal = 0;

      if (raw.sizeQuantities && typeof raw.sizeQuantities === "object") {
        for (const [sz, qty] of Object.entries(raw.sizeQuantities)) {
          const n = Number(qty);
          if (!Number.isInteger(n) || n <= 0) continue;
          if (n > MAX_QTY_PER_SIZE) {
            return NextResponse.json(
              {
                error: `Quantity for ${sku} size ${sz} exceeds maximum (${MAX_QTY_PER_SIZE}).`,
              },
              { status: 400 }
            );
          }
          cleanSizes[String(sz).trim().slice(0, 16)] = n;
          computedLineTotal += n;
        }
      }

      if (sku && name && computedLineTotal > 0) {
        sanitizedItems.push({
          sku,
          name,
          brand,
          selectedColor,
          sizeQuantities: cleanSizes,
          totalPairs: computedLineTotal,
        });
      }
    }

    if (sanitizedItems.length === 0) {
      return NextResponse.json(
        { error: "At least one item with valid positive pair quantities is required." },
        { status: 400 }
      );
    }

    const totalPairs = sanitizedItems.reduce((sum, i) => sum + i.totalPairs, 0);

    const sql = getSql();
    await sql`CREATE SEQUENCE IF NOT EXISTS order_seq START WITH 1 INCREMENT BY 1`;

    // Generate sequential order ID starting from RK-01, RK-02, ...
    const [seqRow] = (await sql`
      SELECT nextval('order_seq')::text AS num
    `) as { num: string }[];
    const orderCode = `RK-${seqRow.num.padStart(2, "0")}`;

    // Single atomic CTE transaction: inserts order + all order_items together or rolls back completely
    const itemsPayload = JSON.stringify(sanitizedItems);
    const [insertedOrder] = (await sql`
      WITH new_order AS (
        INSERT INTO orders (
          order_code, shop_name, email, phone, city, notes, total_cartons, total_pairs, status
        )
        VALUES (
          ${orderCode}, ${shopName}, ${email}, ${phoneDigits}, ${city}, ${notes}, ${0}, ${totalPairs}, 'PENDING'
        )
        RETURNING id, order_code, shop_name, email, phone, city, notes, total_pairs, status, created_at
      ),
      inserted_items AS (
        INSERT INTO order_items (
          order_id, sku, name, brand, selected_color, size_quantities, cartons, pack_size, total_pairs
        )
        SELECT
          new_order.id,
          (elem->>'sku'),
          (elem->>'name'),
          (elem->>'brand'),
          (elem->>'selectedColor'),
          (elem->'sizeQuantities')::jsonb,
          0,
          1,
          (elem->>'totalPairs')::int
        FROM new_order, jsonb_array_elements(${itemsPayload}::jsonb) AS elem
        RETURNING id
      )
      SELECT * FROM new_order
    `) as {
      id: number;
      order_code: string;
      shop_name: string;
      email: string;
      phone: string;
      city: string;
      notes: string | null;
      total_pairs: number;
      status: "PENDING" | "PACKED" | "DISPATCHED";
      created_at: string;
    }[];

    const order: Order = {
      id: insertedOrder.order_code,
      shopName: insertedOrder.shop_name,
      email: insertedOrder.email,
      phone: insertedOrder.phone,
      city: insertedOrder.city,
      notes: insertedOrder.notes || undefined,
      items: sanitizedItems,
      totalPairs: insertedOrder.total_pairs,
      status: insertedOrder.status,
      createdAt: insertedOrder.created_at,
    };

    let emailSent = false;
    try {
      emailSent = await sendOrderEmails(order);
    } catch (mailErr) {
      console.error("Order email delivery failed:", mailErr);
    }

    // Customer response confirms order without exposing sequential Order ID
    return NextResponse.json(
      { ok: true, message: "Order Confirmed", emailSent },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to submit order.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
