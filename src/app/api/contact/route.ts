import { NextRequest, NextResponse } from "next/server";
import { sendContactEnquiryEmail } from "@/lib/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  // In-code rate limit: max 5 contact enquiries per 10 minutes per IP
  const ip = getClientIp(req);
  const limit = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many enquiries sent. Please wait ${limit.retryAfterSec}s.`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      shopName?: string;
      ownerName?: string;
      phone?: string;
      city?: string;
      gstin?: string;
      brandInterest?: string;
      message?: string;
    };

    const shopName = String(body.shopName || "").trim().slice(0, 100);
    const ownerName = String(body.ownerName || "").trim().slice(0, 80);
    const phoneDigits = String(body.phone || "").replace(/\D/g, "");
    const city = String(body.city || "").trim().slice(0, 60);
    const gstin = String(body.gstin || "").trim().toUpperCase().slice(0, 15);
    const brandInterest = String(
      body.brandInterest || "All Brands (Walkaroo, VKC, Paragon)"
    )
      .trim()
      .slice(0, 80);
    const message = String(body.message || "").trim().slice(0, 500);

    if (!shopName || !ownerName || !city) {
      return NextResponse.json(
        { error: "Shop name, contact person, and city are required." },
        { status: 400 }
      );
    }

    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (
      gstin &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)
    ) {
      return NextResponse.json(
        { error: "Invalid GSTIN format." },
        { status: 400 }
      );
    }

    await sendContactEnquiryEmail({
      shopName,
      ownerName,
      phone: phoneDigits,
      city,
      gstin: gstin || undefined,
      brandInterest,
      message: message || undefined,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to send enquiry.",
      },
      { status: 500 }
    );
  }
}
