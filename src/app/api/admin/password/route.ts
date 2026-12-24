import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = token ? await verifyAdminToken(token) : null;
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      oldPassword?: string;
      newPassword?: string;
    };

    const oldPassword = body.oldPassword || "";
    const newPassword = body.newPassword || "";

    if (!oldPassword || !newPassword) {
      return NextResponse.json(
        { error: "Both current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const sql = getSql();
    const rows = (await sql`
      SELECT id, password_hash
      FROM admin_users
      WHERE LOWER(email) = ${session.email.toLowerCase()}
      LIMIT 1
    `) as { id: number; password_hash: string }[];

    if (rows.length === 0 || !verifyPassword(oldPassword, rows[0].password_hash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const nextHash = hashPassword(newPassword);
    await sql`
      UPDATE admin_users
      SET password_hash = ${nextHash}
      WHERE id = ${rows[0].id}
    `;

    return NextResponse.json({
      ok: true,
      message: "Admin password updated successfully.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to change password.",
      },
      { status: 500 }
    );
  }
}
