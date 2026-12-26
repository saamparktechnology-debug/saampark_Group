import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

function findLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), "../saampark-tech-frontend/public/saampark-logo.png"),
    "/var/www/Saampark-Group/CRM/saampark-tech-frontend/public/saampark-logo.png",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function fmtInr(n: unknown): string {
  const num = Number(n ?? 0);
  return `INR ${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(d: unknown): string {
  if (!d) return "—";
  const s = String(d).slice(0, 10);
  const p = s.split("-");
  return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : s;
}

function amountToWordsInr(amount: unknown): string {
  const num = Math.round(Number(amount ?? 0));
  if (!Number.isFinite(num) || num <= 0) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n: number): string => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`);
  const three = (n: number): string => (n >= 100 ? `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? " " + two(n % 100) : ""}` : two(n));
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (rest) parts.push(three(rest));
  return `${parts.join(" ")} Rupees Only`;
}

export async function generateInvoicePdfBuffer(params: {
  companyName: string;
  companyAddress?: string | null;
  branchName?: string | null;
  branchCode?: string | null;
  invoiceNo: string;
  billingType: string;
  status: string;
  invoiceDate: Date | string;
  dueDate: Date | string;
  clientName: string;
  clientContact?: string | null;
  clientEmail?: string | null;
  clientPhone?: string | null;
  clientAddress?: string | null;
  clientGstin?: string | null;
  items: Array<{
    description: string;
    quantity: number;
    unitLabel?: string | null;
    unitRate: unknown;
    gstRate?: unknown;
    totalAmount: unknown;
  }>;
  subtotal: unknown;
  discountAmount?: unknown;
  cgstAmount?: unknown;
  sgstAmount?: unknown;
  igstAmount?: unknown;
  grandTotal: unknown;
  amountPaid: unknown;
  balanceDue: unknown;
  verifyUrl?: string;
}): Promise<Buffer> {
  const qrBuffer = params.verifyUrl
    ? await QRCode.toBuffer(params.verifyUrl, { width: 120, margin: 1 }).catch(() => null)
    : null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const logoPath = findLogoPath();
    if (logoPath) {
      try {
        doc.image(logoPath, 40, 36, { fit: [52, 52] });
      } catch {
        // ignore logo errors
      }
    }

    // Header Company Info
    doc.fillColor("#0f2347").font("Helvetica-Bold").fontSize(15).text(params.companyName.toUpperCase(), 102, 38, { width: 290 });
    if (params.branchName) {
      doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(9.5).text(
        `Branch: ${params.branchName}${params.branchCode ? ` [${params.branchCode}]` : ""}`,
        102,
        doc.y + 2
      );
    }
    if (params.companyAddress) {
      doc.fillColor("#475569").font("Helvetica").fontSize(8.5).text(params.companyAddress, 102, doc.y + 2, { width: 280 });
    }

    // Right Invoice Badge Box
    doc.roundedRect(405, 36, 150, 68, 8).fill("#0f766e");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11).text(
      params.billingType === "GST" ? "TAX INVOICE" : "INVOICE",
      416,
      46
    );
    doc.fontSize(9.5).text(params.invoiceNo, 416, 62, { width: 130 });
    doc.font("Helvetica").fontSize(8).text(`Date: ${fmtDate(params.invoiceDate)}   Due: ${fmtDate(params.dueDate)}`, 416, 78);
    doc.font("Helvetica-Bold").fontSize(8).text(`Status: ${params.status}`, 416, 90);

    // Divider
    doc.moveTo(40, 118).lineTo(555, 118).strokeColor("#cbd5e1").lineWidth(1).stroke();

    // Bill To Box
    doc.roundedRect(40, 128, 360, 78, 8).fillAndStroke("#f8fafc", "#cbd5e1");
    doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(8.5).text("BILL TO", 52, 138);
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(11).text(params.clientName, 52, 150, { width: 335 });
    const billLines = [
      params.clientContact ? `Attn: ${params.clientContact}` : "",
      [params.clientPhone, params.clientEmail].filter(Boolean).join(" • "),
      params.clientAddress || "",
      params.clientGstin ? `GSTIN: ${params.clientGstin}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    doc.fillColor("#334155").font("Helvetica").fontSize(8.5).text(billLines, 52, 165, { width: 335 });

    if (qrBuffer) {
      doc.roundedRect(415, 128, 140, 78, 8).fillAndStroke("#ffffff", "#cbd5e1");
      doc.image(qrBuffer, 452, 134, { fit: [54, 54] });
      doc.fillColor("#475569").font("Helvetica-Bold").fontSize(7).text("SCAN TO VERIFY", 415, 192, { width: 140, align: "center" });
    }

    // Items Table Header
    let y = 222;
    doc.rect(40, y, 515, 22).fill("#0f766e");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8.5);
    doc.text("#", 48, y + 7, { width: 22 });
    doc.text("DESCRIPTION", 72, y + 7, { width: 225 });
    doc.text("QTY", 300, y + 7, { width: 42, align: "right" });
    doc.text("RATE", 348, y + 7, { width: 70, align: "right" });
    doc.text("GST%", 422, y + 7, { width: 40, align: "right" });
    doc.text("AMOUNT", 466, y + 7, { width: 82, align: "right" });
    y += 24;

    params.items.forEach((item, idx) => {
      if (y > 690) {
        doc.addPage();
        y = 40;
      }
      if (idx % 2 === 1) {
        doc.rect(40, y, 515, 22).fill("#f8fafc");
      }
      doc.fillColor("#0f172a").font("Helvetica").fontSize(8.5);
      doc.text(String(idx + 1), 48, y + 6, { width: 22 });
      doc.text(item.description, 72, y + 6, { width: 225 });
      doc.text(`${item.quantity} ${item.unitLabel || ""}`.trim(), 300, y + 6, { width: 42, align: "right" });
      doc.text(fmtInr(item.unitRate), 348, y + 6, { width: 70, align: "right" });
      doc.text(`${Number(item.gstRate ?? 0)}%`, 422, y + 6, { width: 40, align: "right" });
      doc.font("Helvetica-Bold").text(fmtInr(item.totalAmount), 466, y + 6, { width: 82, align: "right" });
      y += 22;
      doc.moveTo(40, y).lineTo(555, y).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
    });

    // Totals Box
    y += 14;
    if (y > 670) {
      doc.addPage();
      y = 40;
    }
    const totalsX = 330;
    const rows: Array<[string, string, boolean?]> = [
      ["Subtotal", fmtInr(params.subtotal)],
    ];
    if (Number(params.discountAmount ?? 0) > 0) rows.push(["Discount", `- ${fmtInr(params.discountAmount)}`]);
    if (Number(params.cgstAmount ?? 0) > 0) rows.push(["CGST", fmtInr(params.cgstAmount)]);
    if (Number(params.sgstAmount ?? 0) > 0) rows.push(["SGST", fmtInr(params.sgstAmount)]);
    if (Number(params.igstAmount ?? 0) > 0) rows.push(["IGST", fmtInr(params.igstAmount)]);
    rows.push(["Grand Total", fmtInr(params.grandTotal), true]);
    rows.push(["Amount Paid", fmtInr(params.amountPaid)]);
    rows.push(["Balance Due", fmtInr(params.balanceDue), true]);

    rows.forEach(([label, val, bold]) => {
      if (label === "Grand Total") {
        doc.roundedRect(totalsX, y - 2, 225, 20, 4).fill("#0f766e");
        doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
      } else {
        doc.fillColor(label === "Balance Due" ? "#be123c" : "#334155")
          .font(bold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(9);
      }
      doc.text(label, totalsX + 8, y + 3, { width: 105 });
      doc.text(val, totalsX + 115, y + 3, { width: 102, align: "right" });
      y += 20;
    });

    // Footer
    doc.fillColor("#64748b").font("Helvetica").fontSize(8).text(
      `This is a computer-generated document issued by ${params.companyName}. Verify online: ${params.verifyUrl || "https://crm.saamparktechnology.com/public/verify"}`,
      40,
      775,
      { width: 515, align: "center" }
    );

    doc.end();
  });
}

export async function generateQuotationPdfBuffer(params: {
  companyName: string;
  companyAddress?: string | null;
  branchName?: string | null;
  branchCode?: string | null;
  quotationNo: string;
  docType: string;
  status: string;
  createdAt: Date | string;
  validUntil: Date | string;
  clientName: string;
  clientContact?: string | null;
  clientEmail?: string | null;
  clientPhone?: string | null;
  items: Array<{
    description: string;
    billingCycle?: string | null;
    durationCycles?: number;
    unitPrice: unknown;
    setupFee?: unknown;
    gstRate?: unknown;
    lineTotal: unknown;
  }>;
  subtotal: unknown;
  discountAmount?: unknown;
  taxAmount?: unknown;
  grandTotal: unknown;
  termsNotes?: string | null;
  proposalUrl?: string;
}): Promise<Buffer> {
  const qrBuffer = params.proposalUrl
    ? await QRCode.toBuffer(params.proposalUrl, { width: 130, margin: 1 }).catch(() => null)
    : null;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 36 });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const logoPath = findLogoPath();
    if (logoPath) {
      try {
        doc.image(logoPath, 38, 34, { fit: [54, 54] });
      } catch {
        // ignore
      }
    }

    // Top-Left Company Identity
    doc.fillColor("#0f2347").font("Helvetica-Bold").fontSize(15).text(params.companyName.toUpperCase(), 102, 36, { width: 280 });
    if (params.branchName) {
      doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(9).text(
        `Branch: ${params.branchName}${params.branchCode ? ` [${params.branchCode}]` : ""}`,
        102,
        doc.y + 3
      );
    }
    if (params.companyAddress) {
      doc.fillColor("#475569").font("Helvetica").fontSize(8.5).text(params.companyAddress, 102, doc.y + 2, { width: 280 });
    }

    // Top-Right Executive Proposal Card
    doc.roundedRect(398, 34, 160, 72, 10).fill("#312e81");
    doc.roundedRect(398, 34, 160, 22, 10).fill("#4338ca");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(10.5).text(params.docType || "QUOTATION", 410, 41, { width: 95 });
    // Status pill
    doc.roundedRect(496, 39, 54, 13, 6).fill("#ffffff");
    doc.fillColor("#312e81").font("Helvetica-Bold").fontSize(6.5).text(params.status || "SENT", 496, 43, { width: 54, align: "center" });

    doc.fillColor("#c7d2fe").font("Helvetica").fontSize(7.5).text("PROPOSAL NO:", 410, 62);
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(10).text(params.quotationNo, 410, 71, { width: 140 });
    doc.fillColor("#e0e7ff").font("Helvetica").fontSize(7.5).text(
      `Date: ${fmtDate(params.createdAt)}   •   Valid: ${fmtDate(params.validUntil)}`,
      410,
      88,
      { width: 142 }
    );

    // Subtle divider
    doc.moveTo(38, 118).lineTo(558, 118).strokeColor("#cbd5e1").lineWidth(0.8).stroke();

    // 2-Column Prepared For & Proposal Summary + QR
    doc.roundedRect(38, 128, 290, 82, 8).fillAndStroke("#f8fafc", "#cbd5e1");
    doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(8).text("PREPARED FOR", 50, 137);
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(11).text(params.clientName, 50, 149, { width: 266 });
    const partyLines = [
      params.clientContact ? `Contact: ${params.clientContact}` : "",
      params.clientPhone ? `Phone: ${params.clientPhone}` : "",
      params.clientEmail ? `Email: ${params.clientEmail}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    doc.fillColor("#334155").font("Helvetica").fontSize(8.5).text(partyLines || "Valued Customer", 50, 165, { width: 266 });

    doc.roundedRect(338, 128, 220, 82, 8).fillAndStroke("#f5f3ff", "#c7d2fe");
    doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(8).text("PROPOSAL OVERVIEW", 350, 137);
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(9.5).text(
      params.docType === "ESTIMATE" ? "Project Estimate" : "Commercial Proposal",
      350,
      150,
      { width: 120 }
    );
    doc.fillColor("#475569").font("Helvetica").fontSize(8).text(
      `Items: ${params.items.length}\nValid Until: ${fmtDate(params.validUntil)}\n${params.branchName ? `Branch: ${params.branchName}` : "Head Office"}`,
      350,
      166,
      { width: 120 }
    );
    if (qrBuffer) {
      doc.roundedRect(482, 136, 66, 66, 6).fillAndStroke("#ffffff", "#c7d2fe");
      doc.image(qrBuffer, 488, 139, { fit: [54, 54] });
      doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(5.5).text("SCAN TO ACCEPT", 482, 194, { width: 66, align: "center" });
    }

    // Items Table
    let y = 224;
    doc.roundedRect(38, y, 520, 22, 4).fill("#312e81");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
    doc.text("#", 46, y + 7, { width: 20 });
    doc.text("SERVICE / SCOPE OF WORK", 68, y + 7, { width: 235 });
    doc.text("CYCLE / QTY", 306, y + 7, { width: 64, align: "right" });
    doc.text("RATE", 374, y + 7, { width: 68, align: "right" });
    doc.text("GST%", 446, y + 7, { width: 38, align: "right" });
    doc.text("TOTAL (INR)", 486, y + 7, { width: 64, align: "right" });
    y += 24;

    params.items.forEach((item, idx) => {
      if (y > 650) {
        doc.addPage();
        y = 40;
      }
      if (idx % 2 === 1) doc.rect(38, y, 520, 22).fill("#f8fafc");
      doc.fillColor("#0f172a").font("Helvetica").fontSize(8.5);
      doc.text(String(idx + 1), 46, y + 6, { width: 20 });
      doc.text(item.description, 68, y + 6, { width: 235 });
      doc.text(`${item.durationCycles ?? 1}x ${item.billingCycle || ""}`.trim(), 306, y + 6, { width: 64, align: "right" });
      doc.text(fmtInr(item.unitPrice), 374, y + 6, { width: 68, align: "right" });
      doc.text(`${Number(item.gstRate ?? 0)}%`, 446, y + 6, { width: 38, align: "right" });
      doc.font("Helvetica-Bold").text(fmtInr(item.lineTotal), 486, y + 6, { width: 64, align: "right" });
      y += 22;
      doc.moveTo(38, y).lineTo(558, y).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
    });

    // Amount in Words (Left) + Totals Card (Right)
    y += 14;
    if (y > 640) {
      doc.addPage();
      y = 40;
    }

    doc.roundedRect(38, y, 260, 56, 8).fillAndStroke("#f5f3ff", "#c7d2fe");
    doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(7.5).text("TOTAL QUOTED AMOUNT IN WORDS", 50, y + 10);
    doc.fillColor("#0f172a").font("Helvetica-BoldOblique").fontSize(9).text(amountToWordsInr(params.grandTotal), 50, y + 24, { width: 236 });

    const totalsX = 312;
    const qRows: Array<[string, string, boolean?]> = [["Subtotal", fmtInr(params.subtotal)]];
    if (Number(params.discountAmount ?? 0) > 0) qRows.push(["Discount", `- ${fmtInr(params.discountAmount)}`]);
    if (Number(params.taxAmount ?? 0) > 0) {
      const halfTax = Number(params.taxAmount) / 2;
      qRows.push(["CGST", fmtInr(halfTax)]);
      qRows.push(["SGST", fmtInr(halfTax)]);
    }
    qRows.push(["ESTIMATED GRAND TOTAL", fmtInr(params.grandTotal), true]);

    let ty = y;
    qRows.forEach(([label, val, bold]) => {
      if (bold) {
        doc.roundedRect(totalsX, ty, 246, 24, 12).fill("#312e81");
        doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
        doc.text(label, totalsX + 12, ty + 7, { width: 130 });
        doc.text(val, totalsX + 144, ty + 7, { width: 90, align: "right" });
        ty += 28;
      } else {
        doc.fillColor("#334155").font("Helvetica").fontSize(8.5);
        doc.text(label, totalsX + 8, ty + 2, { width: 120 });
        doc.font("Helvetica-Bold").text(val, totalsX + 130, ty + 2, { width: 108, align: "right" });
        ty += 17;
      }
    });

    const nextY = Math.max(y + 68, ty + 8);
    // Terms Box
    doc.roundedRect(38, nextY, 520, 52, 8).fillAndStroke("#f8fafc", "#cbd5e1");
    doc.fillColor("#0f2347").font("Helvetica-Bold").fontSize(8).text("TERMS & CONDITIONS", 50, nextY + 8);
    doc.fillColor("#475569").font("Helvetica").fontSize(7.8).text(
      params.termsNotes ||
        "1. This proposal is valid until the date mentioned above.\n2. Work commences upon formal acceptance and advance milestone payment.\n3. Taxes are applicable as per prevailing government norms.",
      50,
      nextY + 20,
      { width: 496 }
    );

    // Signatures
    const sigY = nextY + 72;
    if (sigY < 735) {
      doc.moveTo(60, sigY + 18).lineTo(200, sigY + 18).strokeColor("#94a3b8").lineWidth(0.8).stroke();
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8).text("CLIENT ACCEPTANCE", 60, sigY + 23, { width: 140, align: "center" });
      doc.fillColor("#64748b").font("Helvetica").fontSize(7).text("Accepted & Confirmed", 60, sigY + 34, { width: 140, align: "center" });

      doc.fillColor("#0f2347").font("Helvetica-Bold").fontSize(7.5).text(`FOR ${params.companyName.toUpperCase()}`, 340, sigY, { width: 205, align: "center" });
      doc.fillColor("#059669").font("Helvetica-Bold").fontSize(7).text("✓ DIGITALLY AUTHORIZED", 340, sigY + 12, { width: 205, align: "center" });
      doc.moveTo(360, sigY + 24).lineTo(525, sigY + 24).strokeColor("#94a3b8").lineWidth(0.8).stroke();
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8).text("AUTHORIZED SIGNATORY", 340, sigY + 28, { width: 205, align: "center" });
    }

    // Bottom Indigo Bar
    doc.roundedRect(38, 770, 520, 22, 6).fill("#312e81");
    doc.fillColor("#e0e7ff").font("Helvetica").fontSize(7.5).text(
      `Review, Accept or Comment Online: ${params.proposalUrl || "https://crm.saamparktechnology.com"}`,
      50,
      777,
      { width: 496, align: "center" }
    );

    doc.end();
  });
}
