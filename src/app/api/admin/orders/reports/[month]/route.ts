import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ month: string }> }
) {
  try {
    const { month } = await context.params;
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json(
        { error: "Invalid month format. Expected YYYY-MM." },
        { status: 400 }
      );
    }

    const sql = getSql();
    const rows = (await sql`
      SELECT report_month, pdf_base64
      FROM monthly_order_reports
      WHERE report_month = ${month}
      LIMIT 1
    `) as { report_month: string; pdf_base64: string }[];

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Monthly report not found." },
        { status: 404 }
      );
    }

    const pdfBuffer = Buffer.from(rows[0].pdf_base64, "base64");
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="RK-Shoes-Orders-${rows[0].report_month}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to download report.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
