import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { Order } from "@/types/catalog";

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildOrderInvoiceHtml(
  order: Order,
  hasLogoCid: boolean,
  options: { showOrderId?: boolean } = {}
): string {
  const showOrderId = options.showOrderId ?? true;
  const formattedDate = formatOrderDate(order.createdAt);

  const rowsHtml = order.items
    .map((item, idx) => {
      const sizeBreakdown = Object.entries(item.sizeQuantities || {})
        .filter(([, qty]) => qty > 0)
        .map(([sz, qty]) => `${escapeHtml(sz)}: <strong>${qty}</strong>`)
        .join(" &middot; ");

      const rowBg = idx % 2 === 1 ? "#fafafa" : "#ffffff";

      return `
        <tr style="background-color:${rowBg};">
          <td style="padding:10px 8px;border:1px solid #d4d4d8;text-align:center;color:#3f3f46;font-size:12px;vertical-align:top;">
            ${idx + 1}
          </td>
          <td style="padding:10px 8px;border:1px solid #d4d4d8;font-weight:700;color:#141414;font-size:12px;white-space:nowrap;vertical-align:top;">
            ${escapeHtml(item.sku)}
          </td>
          <td style="padding:10px 10px;border:1px solid #d4d4d8;color:#141414;font-size:12px;vertical-align:top;">
            <div style="font-weight:700;color:#141414;">${escapeHtml(item.name)}</div>
            <div style="font-size:11px;color:#71717a;margin-top:2px;">${escapeHtml(item.brand)}</div>
          </td>
          <td style="padding:10px 8px;border:1px solid #d4d4d8;color:#27272a;font-size:12px;vertical-align:top;">
            ${escapeHtml(item.selectedColor)}
          </td>
          <td style="padding:10px 8px;border:1px solid #d4d4d8;color:#3f3f46;font-size:11px;vertical-align:top;">
            ${sizeBreakdown || "&mdash;"}
          </td>
          <td style="padding:10px 10px;border:1px solid #d4d4d8;text-align:right;font-weight:700;color:#141414;font-size:12px;white-space:nowrap;vertical-align:top;">
            ${item.totalPairs} Pairs
          </td>
        </tr>
      `;
    })
    .join("");

  const logoBlock = hasLogoCid
    ? `<img src="cid:rkshoeslogo" alt="RK Shoe Company" width="54" height="54" style="display:block;width:54px;height:54px;object-fit:contain;border:1px solid #e4e4e7;border-radius:8px;padding:3px;background:#ffffff;" />`
    : `<div style="width:52px;height:52px;border:2px solid #D3122A;border-radius:8px;color:#D3122A;font-weight:800;font-size:18px;line-height:52px;text-align:center;background:#ffffff;">RK</div>`;

  const notesBlock = order.notes
    ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #d4d4d8;font-size:11px;color:#52525b;"><strong>Order Note:</strong> ${escapeHtml(order.notes)}</div>`
    : "";

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${showOrderId ? `Order Invoice #${escapeHtml(order.id)}` : "Order Confirmed — RK Shoe Company"}</title>
    </head>
    <body style="margin:0;padding:24px 12px;background-color:#f4f4f5;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#141414;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #d4d4d8;border-top:5px solid #D3122A;border-collapse:collapse;">

        <!-- Formal Business Letterhead -->
        <tr>
          <td style="padding:24px 26px 18px 26px;border-bottom:1px solid #e4e4e7;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="vertical-align:top;width:68px;">
                  ${logoBlock}
                </td>
                <td style="vertical-align:top;padding-left:6px;padding-right:12px;">
                  <div style="font-size:19px;font-weight:800;letter-spacing:0.2px;color:#141414;line-height:1.2;">
                    RK SHOE COMPANY
                  </div>
                  <div style="font-size:11px;color:#52525b;line-height:1.5;margin-top:4px;">
                    17/56/1, Shop No 1, Yedlavari Street, Sivapriya Back Side<br />
                    Nellore, Andhra Pradesh<br />
                    Ph: 08614056044, 8247431170 &bull; rkshoecompanynlr.01@gmail.com
                  </div>
                </td>
                <td style="vertical-align:top;text-align:right;width:195px;">
                  <div style="font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#D3122A;">
                    ${showOrderId ? "Wholesale Order" : "Order Confirmed"}
                  </div>
                  <div style="font-size:22px;font-weight:800;letter-spacing:0.5px;color:#141414;line-height:1.15;margin-top:1px;">
                    INVOICE
                  </div>
                  <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:10px;margin-left:auto;border:1px solid #e4e4e7;background:#fafafa;">
                    ${
                      showOrderId
                        ? `<tr>
                      <td style="padding:4px 8px;font-size:10px;font-weight:700;text-transform:uppercase;color:#71717a;border-bottom:1px solid #e4e4e7;text-align:left;">Order No.</td>
                      <td style="padding:4px 8px;font-size:11px;font-weight:800;color:#141414;border-bottom:1px solid #e4e4e7;text-align:right;white-space:nowrap;">#${escapeHtml(order.id)}</td>
                    </tr>`
                        : `<tr>
                      <td style="padding:4px 8px;font-size:10px;font-weight:700;text-transform:uppercase;color:#71717a;border-bottom:1px solid #e4e4e7;text-align:left;">Status</td>
                      <td style="padding:4px 8px;font-size:11px;font-weight:800;color:#059669;border-bottom:1px solid #e4e4e7;text-align:right;white-space:nowrap;">Confirmed</td>
                    </tr>`
                    }
                    <tr>
                      <td style="padding:4px 8px;font-size:10px;font-weight:700;text-transform:uppercase;color:#71717a;text-align:left;">Date</td>
                      <td style="padding:4px 8px;font-size:11px;color:#27272a;text-align:right;white-space:nowrap;">${escapeHtml(formattedDate)}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- 2-Column Bill To / Order Details -->
        <tr>
          <td style="padding:18px 26px 10px 26px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #d4d4d8;border-collapse:collapse;background:#fafafa;">
              <tr>
                <td style="width:55%;vertical-align:top;padding:12px 14px;border-right:1px solid #d4d4d8;">
                  <div style="font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#D3122A;margin-bottom:5px;">
                    Bill To / Client Details
                  </div>
                  <div style="font-size:14px;font-weight:800;color:#141414;">
                    ${escapeHtml(order.shopName)}
                  </div>
                  <div style="font-size:12px;color:#3f3f46;line-height:1.55;margin-top:3px;">
                    City: ${escapeHtml(order.city)}<br />
                    Phone: <strong>${escapeHtml(order.phone)}</strong><br />
                    Email: ${escapeHtml(order.email)}
                  </div>
                </td>
                <td style="width:45%;vertical-align:top;padding:12px 14px;">
                  <div style="font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#D3122A;margin-bottom:5px;">
                    Order Summary
                  </div>
                  <div style="font-size:12px;color:#3f3f46;line-height:1.6;">
                    Authorized Brands: <strong>Walkaroo, VKC, Paragon</strong><br />
                    Total Line Items: <strong>${order.items.length}</strong><br />
                    Total Quantity: <strong style="color:#141414;">${order.totalPairs} Pairs</strong>
                  </div>
                </td>
              </tr>
            </table>
            ${notesBlock}
          </td>
        </tr>

        <!-- Formal Ruled Invoice Table -->
        <tr>
          <td style="padding:10px 26px 14px 26px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #d4d4d8;">
              <thead>
                <tr style="background-color:#f4f4f5;">
                  <th style="padding:9px 8px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:center;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;width:44px;">S.No</th>
                  <th style="padding:9px 8px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:left;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;">SKU ID</th>
                  <th style="padding:9px 10px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:left;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;">Item Name</th>
                  <th style="padding:9px 8px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:left;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;">Colour</th>
                  <th style="padding:9px 8px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:left;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;">Sizes</th>
                  <th style="padding:9px 10px;border:1px solid #d4d4d8;border-bottom:2px solid #D3122A;text-align:right;font-size:10px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#141414;">Count</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
          </td>
        </tr>

        <!-- Totals Box (Right Aligned) -->
        <tr>
          <td style="padding:2px 26px 22px 26px;">
            <table role="presentation" width="260" cellspacing="0" cellpadding="0" style="margin-left:auto;border-collapse:collapse;border:1px solid #d4d4d8;">
              <tr>
                <td style="padding:7px 12px;font-size:12px;color:#52525b;border-bottom:1px solid #e4e4e7;">Total Line Items</td>
                <td style="padding:7px 12px;font-size:12px;font-weight:700;color:#141414;text-align:right;border-bottom:1px solid #e4e4e7;">${order.items.length}</td>
              </tr>
              <tr style="background-color:#fafafa;">
                <td style="padding:9px 12px;font-size:12px;font-weight:800;text-transform:uppercase;color:#141414;border-top:2px solid #D3122A;">Total Quantity</td>
                <td style="padding:9px 12px;font-size:14px;font-weight:800;color:#D3122A;text-align:right;border-top:2px solid #D3122A;">${order.totalPairs} Pairs</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer & Disclaimer -->
        <tr>
          <td style="padding:14px 26px 18px 26px;background:#fafafa;border-top:1px solid #e4e4e7;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td style="vertical-align:top;font-size:11px;color:#52525b;line-height:1.5;">
                  <strong style="color:#141414;">Note:</strong> This is a computer-generated wholesale order invoice for dispatch confirmation.
                  Prices and final billing will be confirmed by RK Shoe Company.<br />
                  For dispatch queries: <strong>08614056044 / 8247431170</strong> &bull; <strong>rkshoecompanynlr.01@gmail.com</strong>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export function buildOrderInvoiceText(
  order: Order,
  options: { showOrderId?: boolean } = {}
): string {
  const showOrderId = options.showOrderId ?? true;
  const lines = order.items.map((item, idx) => {
    const sizes = Object.entries(item.sizeQuantities || {})
      .filter(([, q]) => q > 0)
      .map(([sz, q]) => `${sz}: ${q}`)
      .join(", ");
    return `${idx + 1}. [${item.sku}] ${item.name} | Colour: ${item.selectedColor} | Sizes: ${sizes} | Count: ${item.totalPairs} Pairs`;
  });

  return [
    showOrderId
      ? `RK SHOE COMPANY — WHOLESALE ORDER INVOICE #${order.id}`
      : `RK SHOE COMPANY — ORDER CONFIRMED`,
    `Date: ${formatOrderDate(order.createdAt)}`,
    `Client: ${order.shopName} (${order.city})`,
    `Contact: ${order.phone} | Email: ${order.email}`,
    `----------------------------------------`,
    ...lines,
    `----------------------------------------`,
    `Total Line Items: ${order.items.length}`,
    `Total Quantity: ${order.totalPairs} Pairs`,
    `----------------------------------------`,
    `Note: Computer-generated wholesale order invoice. Final billing confirmed by RK Shoe Company.`,
  ].join("\n");
}

export async function sendOrderEmails(order: Order): Promise<boolean> {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const receiver = (process.env.ORDER_RECEIVER_EMAIL || user).trim();

  if (!user || !pass) {
    console.warn("SMTP_USER or SMTP_PASS is missing; skipping order emails.");
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const logoPath = path.join(
    process.cwd(),
    "public",
    "images",
    "rk-shoes-logo.png"
  );
  const hasLogo = fs.existsSync(logoPath);

  const adminHtml = buildOrderInvoiceHtml(order, hasLogo, { showOrderId: true });
  const adminText = buildOrderInvoiceText(order, { showOrderId: true });

  const customerHtml = buildOrderInvoiceHtml(order, hasLogo, { showOrderId: false });
  const customerText = buildOrderInvoiceText(order, { showOrderId: false });

  const attachments = hasLogo
    ? [
        {
          filename: "rk-shoes-logo.png",
          path: logoPath,
          cid: "rkshoeslogo",
        },
      ]
    : [];

  // 1. Send to Client Dispatch Desk (includes sequential Order ID e.g. #RK-01)
  const dispatchPromise = transporter.sendMail({
    from: `"RK Shoe Company — Order Desk" <${user}>`,
    to: receiver,
    ...(order.email ? { replyTo: order.email } : {}),
    subject: `Order Invoice #${order.id} — ${order.shopName} (${order.totalPairs} Pairs)`,
    text: adminText,
    html: adminHtml,
    attachments,
  });

  // 2. Send Confirmation Copy to Customer ("Order Confirmed" — no Order ID exposed)
  const customerPromise =
    order.email && order.email.toLowerCase() !== receiver.toLowerCase()
      ? transporter.sendMail({
          from: `"RK Shoe Company" <${user}>`,
          to: order.email,
          subject: `Order Confirmed — RK Shoe Company`,
          text: customerText,
          html: customerHtml,
          attachments,
        })
      : Promise.resolve();

  await Promise.all([dispatchPromise, customerPromise]);
  return true;
}

export async function sendContactEnquiryEmail(enquiry: {
  shopName: string;
  ownerName: string;
  phone: string;
  city: string;
  gstin?: string;
  brandInterest: string;
  message?: string;
}): Promise<boolean> {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const receiver = (process.env.ORDER_RECEIVER_EMAIL || user).trim();

  if (!user || !pass) {
    console.warn("SMTP_USER or SMTP_PASS is missing; skipping contact email.");
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d4d4d8;border-top:5px solid #D3122A;background:#ffffff;padding:24px;color:#141414;">
      <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#D3122A;">New Wholesale Enquiry</div>
      <h2 style="margin:4px 0 16px;font-size:20px;color:#141414;">RK Shoe Company — Contact Form</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;width:36%;">Shop / Firm Name</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.shopName)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;">Contact Person</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.ownerName)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;">Mobile / WhatsApp</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.phone)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;">City / District</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.city)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;">GSTIN</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.gstin || "Not provided")}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;">Brand Interest</td><td style="padding:8px;border:1px solid #e4e4e7;">${escapeHtml(enquiry.brandInterest)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e4e4e7;background:#fafafa;font-weight:700;vertical-align:top;">Message</td><td style="padding:8px;border:1px solid #e4e4e7;white-space:pre-line;">${escapeHtml(enquiry.message || "—")}</td></tr>
      </table>
    </div>
  `;

  const text = [
    "RK SHOE COMPANY — NEW WHOLESALE ENQUIRY",
    `Shop / Firm: ${enquiry.shopName}`,
    `Contact Person: ${enquiry.ownerName}`,
    `Mobile: ${enquiry.phone}`,
    `City: ${enquiry.city}`,
    `GSTIN: ${enquiry.gstin || "Not provided"}`,
    `Brand Interest: ${enquiry.brandInterest}`,
    `Message: ${enquiry.message || "-"}`,
  ].join("\n");

  await transporter.sendMail({
    from: `"RK Shoe Company — Enquiry Desk" <${user}>`,
    to: receiver,
    subject: `New Wholesale Enquiry — ${enquiry.shopName} (${enquiry.city})`,
    text,
    html,
  });

  return true;
}
