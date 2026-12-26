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
    ? await QRCode.toBuffer(params.proposalUrl, { width: 120, margin: 1 }).catch(() => null)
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
        // ignore
      }
    }

    doc.fillColor("#1e1b4b").font("Helvetica-Bold").fontSize(15).text(params.companyName.toUpperCase(), 102, 38, { width: 290 });
    if (params.branchName) {
      doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(9.5).text(
        `Branch: ${params.branchName}${params.branchCode ? ` [${params.branchCode}]` : ""}`,
        102,
        doc.y + 2
      );
    }
    if (params.companyAddress) {
      doc.fillColor("#475569").font("Helvetica").fontSize(8.5).text(params.companyAddress, 102, doc.y + 2, { width: 280 });
    }

    doc.roundedRect(405, 36, 150, 68, 8).fill("#4338ca");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11).text(params.docType || "QUOTATION", 416, 46);
    doc.fontSize(9.5).text(params.quotationNo, 416, 62, { width: 130 });
    doc.font("Helvetica").fontSize(8).text(`Date: ${fmtDate(params.createdAt)}   Valid: ${fmtDate(params.validUntil)}`, 416, 78);
    doc.font("Helvetica-Bold").fontSize(8).text(`Status: ${params.status}`, 416, 90);

    doc.moveTo(40, 118).lineTo(555, 118).strokeColor("#cbd5e1").lineWidth(1).stroke();

    doc.roundedRect(40, 128, 360, 74, 8).fillAndStroke("#f5f3ff", "#c7d2fe");
    doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(8.5).text("PREPARED FOR", 52, 138);
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(11).text(params.clientName, 52, 150, { width: 335 });
    const lines = [
      params.clientContact ? `Attn: ${params.clientContact}` : "",
      [params.clientPhone, params.clientEmail].filter(Boolean).join(" • "),
    ]
      .filter(Boolean)
      .join("\n");
    doc.fillColor("#334155").font("Helvetica").fontSize(8.5).text(lines, 52, 166, { width: 335 });

    if (qrBuffer) {
      doc.roundedRect(415, 128, 140, 74, 8).fillAndStroke("#ffffff", "#c7d2fe");
      doc.image(qrBuffer, 452, 133, { fit: [52, 52] });
      doc.fillColor("#4338ca").font("Helvetica-Bold").fontSize(7).text("REVIEW ONLINE", 415, 189, { width: 140, align: "center" });
    }

    let y = 218;
    doc.rect(40, y, 515, 22).fill("#4338ca");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8.5);
    doc.text("#", 48, y + 7, { width: 22 });
    doc.text("SERVICE / SCOPE", 72, y + 7, { width: 235 });
    doc.text("CYCLE", 310, y + 7, { width: 65, align: "right" });
    doc.text("RATE", 380, y + 7, { width: 68, align: "right" });
    doc.text("GST%", 452, y + 7, { width: 34, align: "right" });
    doc.text("TOTAL", 490, y + 7, { width: 58, align: "right" });
    y += 24;

    params.items.forEach((item, idx) => {
      if (y > 690) {
        doc.addPage();
        y = 40;
      }
      if (idx % 2 === 1) doc.rect(40, y, 515, 22).fill("#f8fafc");
      doc.fillColor("#0f172a").font("Helvetica").fontSize(8.5);
      doc.text(String(idx + 1), 48, y + 6, { width: 22 });
      doc.text(item.description, 72, y + 6, { width: 235 });
      doc.text(`${item.durationCycles ?? 1}x ${item.billingCycle || ""}`.trim(), 310, y + 6, { width: 65, align: "right" });
      doc.text(fmtInr(item.unitPrice), 380, y + 6, { width: 68, align: "right" });
      doc.text(`${Number(item.gstRate ?? 0)}%`, 452, y + 6, { width: 34, align: "right" });
      doc.font("Helvetica-Bold").text(fmtInr(item.lineTotal), 490, y + 6, { width: 58, align: "right" });
      y += 22;
      doc.moveTo(40, y).lineTo(555, y).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
    });

    y += 14;
    const totalsX = 330;
    const qRows: Array<[string, string, boolean?]> = [
      ["Subtotal", fmtInr(params.subtotal)],
    ];
    if (Number(params.discountAmount ?? 0) > 0) qRows.push(["Discount", `- ${fmtInr(params.discountAmount)}`]);
    if (Number(params.taxAmount ?? 0) > 0) qRows.push(["GST / Tax", fmtInr(params.taxAmount)]);
    qRows.push(["Grand Total", fmtInr(params.grandTotal), true]);

    qRows.forEach(([label, val, bold]) => {
      if (bold) {
        doc.roundedRect(totalsX, y - 2, 225, 20, 4).fill("#4338ca");
        doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
      } else {
        doc.fillColor("#334155").font("Helvetica").fontSize(9);
      }
      doc.text(label, totalsX + 8, y + 3, { width: 105 });
      doc.text(val, totalsX + 115, y + 3, { width: 102, align: "right" });
      y += 20;
    });

    if (params.termsNotes) {
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(9).text("Terms & Notes:", 40, y + 10);
      doc.fillColor("#475569").font("Helvetica").fontSize(8.5).text(params.termsNotes, 40, y + 23, { width: 515 });
    }

    doc.fillColor("#64748b").font("Helvetica").fontSize(8).text(
      `Proposal issued by ${params.companyName}. Review & accept online: ${params.proposalUrl || "https://crm.saamparktechnology.com"}`,
      40,
      775,
      { width: 515, align: "center" }
    );

    doc.end();
  });
}
