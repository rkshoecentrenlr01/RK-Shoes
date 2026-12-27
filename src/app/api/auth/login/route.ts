import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, signAdminToken } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  // In-code rate limit: max 10 login attempts per 15 minutes per IP
  const ip = getClientIp(req);
  const limit = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many login attempts. Please retry in ${limit.retryAfterSec}s.`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  try {

    const inputEmail = (body.email || "").trim().toLowerCase();
    const inputPassword = body.password || "";

    if (!inputEmail || !inputPassword) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const sql = getSql();

    // Ensure admin_users table exists and auto-seed hashed env admin on first ever login
    const rows = (await sql`
      SELECT id, email, password_hash
      FROM admin_users
      WHERE LOWER(email) = ${inputEmail}
      LIMIT 1
    `) as { id: number; email: string; password_hash: string }[];

    let authenticatedEmail: string | null = null;

    if (rows.length > 0) {
      if (verifyPassword(inputPassword, rows[0].password_hash)) {
        authenticatedEmail = rows[0].email.toLowerCase();
      }
    } else {
      // One-time fallback seed only if admin_users table is completely empty
      const totalRows = (await sql`
        SELECT COUNT(*)::int AS cnt FROM admin_users
      `) as { cnt: number }[];
      const expectedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
      const expectedPassword = process.env.ADMIN_PASSWORD || "";

      if (
        totalRows[0]?.cnt === 0 &&
        expectedEmail &&
        expectedPassword &&
        inputEmail === expectedEmail
      ) {
        const seededHash = hashPassword(expectedPassword);
        if (verifyPassword(inputPassword, seededHash)) {
          await sql`
            INSERT INTO admin_users (email, password_hash)
            VALUES (${expectedEmail}, ${seededHash})
            ON CONFLICT (email) DO NOTHING
          `;
          authenticatedEmail = expectedEmail;
        }
      }
    }

    if (!authenticatedEmail) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signAdminToken(authenticatedEmail);
    const res = NextResponse.json({ ok: true, email: authenticatedEmail });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch (err) {
    console.error("Admin login error:", err);
    const message =
      err instanceof Error ? err.message : "Unable to reach authentication database.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
