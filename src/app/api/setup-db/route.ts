import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { hashPassword } from "@/lib/password";

export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(64) UNIQUE NOT NULL,
    name TEXT NOT NULL,
    brand VARCHAR(32) NOT NULL,
    category VARCHAR(64) NOT NULL,
    tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    mrp INTEGER,
    pack_size INTEGER NOT NULL DEFAULT 1,
    size_range VARCHAR(32) NOT NULL DEFAULT '6 - 10',
    colors TEXT[] NOT NULL DEFAULT ARRAY['Standard']::TEXT[],
    stock_matrix JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
      CHECK (status IN ('AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK')),
    images TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
    is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_brand ON products (brand)`,
  `CREATE INDEX IF NOT EXISTS idx_products_category ON products (category)`,
  `CREATE INDEX IF NOT EXISTS idx_products_status ON products (status)`,
  `CREATE INDEX IF NOT EXISTS idx_products_created_at ON products (created_at DESC)`,
  `CREATE SEQUENCE IF NOT EXISTS order_seq START WITH 1 INCREMENT BY 1`,
  `CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_code VARCHAR(32) UNIQUE NOT NULL,
    shop_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone VARCHAR(32) NOT NULL,
    city VARCHAR(100) NOT NULL,
    notes TEXT,
    total_cartons INTEGER NOT NULL DEFAULT 0,
    total_pairs INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
      CHECK (status IN ('PENDING', 'PACKED', 'DISPATCHED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    sku VARCHAR(64) NOT NULL,
    name TEXT NOT NULL,
    brand VARCHAR(32) NOT NULL,
    selected_color VARCHAR(64) NOT NULL,
    size_quantities JSONB NOT NULL DEFAULT '{}'::jsonb,
    cartons INTEGER NOT NULL DEFAULT 0,
    pack_size INTEGER NOT NULL DEFAULT 1,
    total_pairs INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id)`,
  `CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS monthly_order_reports (
    id SERIAL PRIMARY KEY,
    report_month VARCHAR(7) UNIQUE NOT NULL,
    label VARCHAR(40) NOT NULL,
    order_count INTEGER NOT NULL DEFAULT 0,
    total_pairs INTEGER NOT NULL DEFAULT 0,
    pdf_base64 TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_monthly_reports_month ON monthly_order_reports (report_month DESC)`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    key VARCHAR(64) PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS celebration_posters (
    id SERIAL PRIMARY KEY,
    image_url TEXT NOT NULL,
    public_id TEXT NOT NULL,
    title VARCHAR(160) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
];

export async function GET(req: NextRequest) {
  const expectedSecret = process.env.JWT_SECRET || "";
  const providedSecret = req.nextUrl.searchParams.get("secret") || "";

  if (!expectedSecret || !providedSecret || !secretsMatch(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sql = getSql();

    for (const stmt of SCHEMA_STATEMENTS) {
      await sql.query(stmt);
    }

    // Seed hashed admin account from env if admin_users is empty
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "";
    let adminSeeded = false;

    if (adminEmail && adminPassword) {
      const existing = (await sql`
        SELECT COUNT(*)::int AS cnt FROM admin_users
      `) as { cnt: number }[];
      if ((existing[0]?.cnt ?? 0) === 0) {
        const hash = hashPassword(adminPassword);
        await sql`
          INSERT INTO admin_users (email, password_hash)
          VALUES (${adminEmail}, ${hash})
          ON CONFLICT (email) DO NOTHING
        `;
        adminSeeded = true;
      }
    }

    const tables = (await sql.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    )) as { table_name: string }[];

    const seq = (await sql.query(
      "SELECT last_value, is_called FROM order_seq"
    )) as { last_value: string; is_called: boolean }[];

    const adminCount = (await sql.query(
      "SELECT COUNT(*)::int AS cnt FROM admin_users"
    )) as { cnt: number }[];

    return NextResponse.json({
      ok: true,
      message: "Client Neon DB initialized successfully. Delete /api/setup-db after verifying.",
      tables: tables.map((t) => t.table_name),
      orderSeq: seq[0],
      adminUsersCount: adminCount[0]?.cnt ?? 0,
      adminSeeded,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "DB setup failed" },
      { status: 500 }
    );
  }
}
