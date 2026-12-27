import { getSql } from "@/lib/db";

interface Migration {
  id: string;
  sql: string;
}

/**
 * Ordered, idempotent schema migrations — equivalent to FastAPI/Alembic startup checks.
 * Append new migrations at the bottom; never edit or delete already-applied entries.
 */
const MIGRATIONS: Migration[] = [
  {
    id: "001_mrp_numeric_2dp",
    sql: `ALTER TABLE products ALTER COLUMN mrp TYPE NUMERIC(10, 2) USING mrp::numeric(10, 2)`,
  },
  {
    id: "002_is_featured",
    sql: `ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE`,
  },
];

let migrationPromise: Promise<void> | null = null;

async function runPendingMigrations(): Promise<void> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(128) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const appliedRows = (await sql`
    SELECT id FROM schema_migrations
  `) as { id: string }[];
  const applied = new Set(appliedRows.map((r) => r.id));

  for (const m of MIGRATIONS) {
    if (applied.has(m.id)) continue;
    await sql.query(m.sql);
    await sql`
      INSERT INTO schema_migrations (id)
      VALUES (${m.id})
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

/**
 * Runs any unapplied migrations once per serverless instance cold start.
 * Warm requests return immediately with zero extra DB queries.
 */
export async function ensureMigrations(): Promise<void> {
  if (!migrationPromise) {
    migrationPromise = runPendingMigrations().catch((err) => {
      // Allow retry on the next request if a transient network error occurred
      migrationPromise = null;
      throw err;
    });
  }
  return migrationPromise;
}
