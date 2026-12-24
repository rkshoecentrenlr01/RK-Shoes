import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Order } from "@/types/catalog";

const BRAND_RED: [number, number, number] = [211, 18, 42];
const BRAND_INK: [number, number, number] = [20, 20, 20];
const ZINC_MUTED: [number, number, number] = [82, 82, 91];
const BORDER_GRAY: [number, number, number] = [212, 212, 216];
const LIGHT_BG: [number, number, number] = [250, 250, 250];

function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function getMonthLabel(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split("-");
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 15));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Generates a branded, print-ready RK Shoe Company Monthly Orders Report PDF
 * returning a base64 string (without data URL prefix) for storage in Neon DB.
 */
export function generateMonthlyOrdersPdfBase64(
  yearMonth: string,
  orders: Order[]
): string {
  const label = getMonthLabel(yearMonth);
  const totalPairs = orders.reduce((sum, o) => sum + (o.totalPairs || 0), 0);
  const generatedStr = formatDateShort(new Date().toISOString());

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;

  // Crimson top accent stripe (matches website invoice design)
  doc.setFillColor(...BRAND_RED);
  doc.rect(0, 0, pageWidth, 4.5, "F");

  // Optional Logo
  let textStartX = marginX;
  try {
    const logoPath = path.join(
      process.cwd(),
      "public",
      "images",
      "rk-shoes-logo.png"
    );
    if (fs.existsSync(logoPath)) {
      const logoBase64 = fs.readFileSync(logoPath).toString("base64");
      doc.setDrawColor(...BORDER_GRAY);
      doc.roundedRect(marginX, 10, 18, 18, 2, 2, "S");
      doc.addImage(
        `data:image/png;base64,${logoBase64}`,
        "PNG",
        marginX + 1.5,
        11.5,
        15,
        15
      );
      textStartX = marginX + 22;
    }
  } catch {
    // Non-fatal: continue without embedded logo
  }

  // Company Letterhead (Left)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...BRAND_INK);
  doc.text("RK SHOE COMPANY", textStartX, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...ZINC_MUTED);
  doc.text(
    "17/56/1, Shop No 1, Yedlavari Street, Sivapriya Back Side, Nellore, Andhra Pradesh",
    textStartX,
    21
  );
  doc.text(
    "Ph: 08614056044, 8247431170  |  rkshoecompanynlr.01@gmail.com",
    textStartX,
    25.5
  );

  // Report Heading (Right)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_RED);
  doc.text("MONTHLY ORDERS ARCHIVE", pageWidth - marginX, 14, {
    align: "right",
  });

  doc.setFontSize(15);
  doc.setTextColor(...BRAND_INK);
  doc.text(label.toUpperCase(), pageWidth - marginX, 20.5, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...ZINC_MUTED);
  doc.text(`Generated: ${generatedStr}`, pageWidth - marginX, 25.5, {
    align: "right",
  });

  // Divider line
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.3);
  doc.line(marginX, 31, pageWidth - marginX, 31);

  // Summary KPI Strip
  const boxY = 35;
  const boxH = 14;
  const boxGap = 4;
  const boxW = (pageWidth - marginX * 2 - boxGap * 2) / 3;

  const stats = [
    { title: "REPORT PERIOD", value: label, highlight: false },
    { title: "TOTAL ORDERS", value: String(orders.length), highlight: false },
    { title: "TOTAL PAIRS ORDERED", value: `${totalPairs} Pairs`, highlight: true },
  ];

  stats.forEach((stat, idx) => {
    const x = marginX + idx * (boxW + boxGap);
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...(stat.highlight ? BRAND_RED : BORDER_GRAY));
    doc.setLineWidth(stat.highlight ? 0.5 : 0.3);
    doc.roundedRect(x, boxY, boxW, boxH, 1.5, 1.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...(stat.highlight ? BRAND_RED : ZINC_MUTED));
    doc.text(stat.title, x + 4, boxY + 5);

    doc.setFontSize(11);
    doc.setTextColor(...(stat.highlight ? BRAND_RED : BRAND_INK));
    doc.text(stat.value, x + 4, boxY + 11);
  });

  // Orders Table
  const tableBody = orders.map((order, idx) => {
    const itemsSummary = order.items
      .map((item) => {
        const sizes = Object.entries(item.sizeQuantities || {})
          .filter(([, q]) => q > 0)
          .map(([sz, q]) => `${sz}:${q}`)
          .join(" ");
        return `${item.sku} (${item.selectedColor})${sizes ? ` [${sizes}]` : ""} - ${item.totalPairs}`;
      })
      .join("\n");

    return [
      String(idx + 1),
      `#${order.id}`,
      formatDateShort(order.createdAt),
      order.shopName,
      `${order.city}\n${order.phone}`,
      itemsSummary || "—",
      `${order.totalPairs}`,
      order.status,
    ];
  });

  autoTable(doc, {
    startY: 54,
    margin: { left: marginX, right: marginX, bottom: 16 },
    head: [
      [
        "S.No",
        "Order No.",
        "Date",
        "Client / Shop",
        "City & Phone",
        "Items, Colours & Sizes",
        "Pairs",
        "Status",
      ],
    ],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: BRAND_INK,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
      cellPadding: 2.5,
    },
    bodyStyles: {
      textColor: BRAND_INK,
      fontSize: 7.5,
      valign: "top",
      cellPadding: 2.5,
      lineColor: BORDER_GRAY,
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: LIGHT_BG,
    },
    columnStyles: {
      0: { cellWidth: 11, halign: "center" },
      1: { cellWidth: 26, fontStyle: "bold", textColor: BRAND_RED },
      2: { cellWidth: 23 },
      3: { cellWidth: 38, fontStyle: "bold" },
      4: { cellWidth: 34 },
      5: { cellWidth: "auto" },
      6: { cellWidth: 16, halign: "right", fontStyle: "bold" },
      7: { cellWidth: 22, halign: "center" },
    },
    didDrawPage: (data) => {
      // Footer on every page
      const pageCount = doc.getNumberOfPages();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...ZINC_MUTED);
      doc.setDrawColor(...BORDER_GRAY);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 10, pageWidth - marginX, pageHeight - 10);
      doc.text(
        "RK Shoe Company  •  Authorized Distributor: Walkaroo, VKC & Paragon  •  Wholesale Orders Archive (No Pricing)",
        marginX,
        pageHeight - 6
      );
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth - marginX,
        pageHeight - 6,
        { align: "right" }
      );
    },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer).toString("base64");
}
