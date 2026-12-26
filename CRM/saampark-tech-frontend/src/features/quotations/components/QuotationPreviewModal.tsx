"use client";

import { useMemo } from "react";
import { Copy, Edit3, ExternalLink, Printer, Send } from "lucide-react";
import { toast } from "sonner";
import { resolveUploadUrl } from "@/common/utility/apiClient";
import { AppPopup } from "@/common/components/AppPopup";
import { DocumentPreviewSkeleton } from "@/common/components/Skeleton";
import { Button } from "@/common/components/ui/button";
import { printHtmlDocument } from "@/common/utility/printHtml";
import { resolveBillingThemeConfig, type BillingProfileFull, type BillingModeThemeConfig } from "@/features/invoices/constants/billingThemeDefaults";
import type { InvoiceRecord } from "@/features/invoices/schemas/invoice.schema";
import { useQuotationById, useSendQuotationEmail } from "../hooks/useQuotations";
import type { QuotationProposalMeta } from "../schemas/quotation.schema";

const escapeHtml = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const formatInr = (v: unknown) =>
  `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDateIn = (d: string | Date | null | undefined) => {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d).slice(0, 10);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

function amountInWordsInr(num: number): string {
  const n = Math.round(num);
  if (n <= 0) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number) => (x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ""}`);
  const three = (x: number) => (x >= 100 ? `${ones[Math.floor(x / 100)]} Hundred${x % 100 ? ` ${two(x % 100)}` : ""}` : two(x));
  const cr = Math.floor(n / 10000000);
  const lk = Math.floor((n % 10000000) / 100000);
  const th = Math.floor((n % 100000) / 1000);
  const rm = n % 1000;
  const parts = [cr ? `${two(cr)} Crore` : "", lk ? `${two(lk)} Lakh` : "", th ? `${two(th)} Thousand` : "", rm ? three(rm) : ""].filter(Boolean);
  return `${parts.join(" ")} Rupees Only`;
}

interface QuotationPrintModel {
  id: string;
  docType: "QUOTATION" | "ESTIMATE";
  billingType: "GST" | "NON_GST";
  quotationNo: string;
  createdAt: string;
  validUntil: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  termsNotes: string;
  verifyUrl?: string;
  qrDataUrl?: string;
  branch?: InvoiceRecord["branch"];
  subBranch?: InvoiceRecord["subBranch"];
  billingProfile?: Partial<BillingProfileFull> | null;
  party: {
    companyName: string;
    primaryContact?: string | null;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    gstin?: string | null;
  };
  meta: QuotationProposalMeta;
  items: Array<{
    id: string;
    description: string;
    details: string;
    durationCycles: number;
    unitPrice: number;
    setupFee: number;
    gstRate: number;
    lineTotal: number;
  }>;
}

export function buildQuotationPrintHtml(q: QuotationPrintModel, theme: BillingModeThemeConfig): string {
  const isGst = q.billingType === "GST";
  const bp = q.billingProfile;
  const originLogo = typeof window !== "undefined" ? `${window.location.origin}/saampark-logo.png` : "/saampark-logo.png";
  const logoSrc = bp?.invoiceLogoUrl ? resolveUploadUrl(bp.invoiceLogoUrl) : originLogo;
  const stampSrc = bp?.companyStampUrl ? resolveUploadUrl(bp.companyStampUrl) : "";
  const sigSrc = bp?.signatureImageUrl ? resolveUploadUrl(bp.signatureImageUrl) : "";
  const rawPayQr = (isGst ? bp?.gstPaymentQrUrl : bp?.nonGstPaymentQrUrl) || bp?.gstPaymentQrUrl || null;
  const payQrSrc = rawPayQr ? resolveUploadUrl(rawPayQr) : "";
  const bankName = (isGst ? bp?.gstBankName : bp?.nonGstBankName) || bp?.gstBankName || "";
  const accountHolder = (isGst ? bp?.gstAccountHolderName : bp?.nonGstAccountHolderName) || bp?.gstAccountHolderName || "";
  const accountNumber = (isGst ? bp?.gstAccountNumber : bp?.nonGstAccountNumber) || bp?.gstAccountNumber || "";
  const ifscCode = (isGst ? bp?.gstIfscCode : bp?.nonGstIfscCode) || bp?.gstIfscCode || "";
  const upiId = (isGst ? bp?.gstUpiId : bp?.nonGstUpiId) || bp?.gstUpiId || "";
  const fullProfileAddr = [bp?.addressLine, bp?.city, bp?.state, bp?.pincode].filter(Boolean).join(", ");
  const branchLoc = [q.branch?.city, q.branch?.state].filter(Boolean).join(", ");

  const mainTitle = bp?.brandTitle || bp?.billingEntityName || "SAAMPARK";
  const subTitle = bp?.brandSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED";

  const regRow: string[] = [];
  if (theme.showCin && bp?.cin) regRow.push(`CIN: <b>${escapeHtml(bp.cin)}</b>`);
  if (theme.showGstin && bp?.gstin) regRow.push(`GSTIN: <b>${escapeHtml(bp.gstin)}</b>`);
  if (theme.showMsme && bp?.msmeUdyamNo) regRow.push(`MSME: <b>${escapeHtml(bp.msmeUdyamNo)}</b>`);

  const renderHeader = () => `
    <div class="hdr">
      <div class="logo-box">${logoSrc ? `<img src="${escapeHtml(logoSrc)}" alt="Logo" />` : `<b>${escapeHtml(mainTitle.slice(0, 3))}</b>`}</div>
      <div class="brand-mid">
        <div class="brand-title">${escapeHtml(mainTitle)}${bp?.trademarkSymbol ? `<span class="tm">${escapeHtml(bp.trademarkSymbol)}</span>` : ""}</div>
        <div class="brand-sub">${escapeHtml(subTitle)}</div>
        ${theme.showCertificationBadge && bp?.certificationBadgeText ? `<div><span class="cert-pill">${escapeHtml(bp.certificationBadgeText)}</span></div>` : ""}
        ${regRow.length > 0 ? `<div class="reg-line">${regRow.join(" &nbsp;|&nbsp; ")}</div>` : ""}
      </div>
      <div class="inv-pill">
        <div class="inv-pill-top">
          <span class="inv-pill-title">${escapeHtml(q.docType)}</span>
          <span class="status-badge">${escapeHtml(q.status)}</span>
        </div>
        <div class="inv-no-lbl">Proposal / Ref No:</div>
        <div class="inv-no mono">${escapeHtml(q.quotationNo)}</div>
        <div class="inv-dates">
          <span>DATE:</span><b class="mono">${escapeHtml(formatDateIn(q.createdAt))}</b>
          <span>VALID:</span><b class="mono">${escapeHtml(formatDateIn(q.validUntil))}</b>
        </div>
      </div>
    </div>
    ${
      fullProfileAddr || bp?.supportPhone || bp?.supportEmail || bp?.websiteUrl
        ? `<div class="contact-bar">
            ${fullProfileAddr ? `<div><b>Office:</b> ${escapeHtml(fullProfileAddr)}</div>` : ""}
            <div class="contact-row2">
              ${bp?.supportPhone ? `<span><b>Tel:</b> ${escapeHtml(bp.supportPhone)}</span>` : ""}
              ${bp?.supportEmail ? `<span>${escapeHtml(bp.supportEmail)}</span>` : ""}
              ${bp?.websiteUrl ? `<span>${escapeHtml(bp.websiteUrl)}</span>` : ""}
            </div>
          </div>`
        : ""
    }
    ${
      q.branch
        ? `<div class="branch-strip">
            <div class="branch-left">
              ${logoSrc ? `<img src="${escapeHtml(logoSrc)}" class="branch-mini-logo" />` : ""}
              <div>
                <div><b style="color:#1d4ed8;">BRANCH:</b> <b>${escapeHtml(q.branch.name)}</b> <span class="branch-code mono">[${escapeHtml(q.branch.branchCode)}]</span>${q.subBranch ? ` <span class="branch-code mono">${escapeHtml(q.subBranch.name)} [${escapeHtml(q.subBranch.subBranchCode)}]</span>` : ""}</div>
                ${q.branch.phone || q.branch.email ? `<div class="muted-sm">${q.branch.phone ? `• Branch Tel: ${escapeHtml(q.branch.phone)}` : ""}${q.branch.email ? ` &nbsp;• ${escapeHtml(q.branch.email)}` : ""}</div>` : ""}
              </div>
            </div>
            ${branchLoc ? `<div class="branch-loc">${escapeHtml(branchLoc)}</div>` : ""}
          </div>`
        : ""
    }
  `;

  const renderFooter = (pageNo: number, totalPages: number) => `
    <div class="footer-bar">
      <span>${escapeHtml(fullProfileAddr || bp?.billingEntityName || "Saampark Technology & Research Pvt. Ltd.")}</span>
      ${bp?.websiteUrl ? `<span>${escapeHtml(bp.websiteUrl.split("/")[0].trim())}</span>` : `<span>saamparktechnology.com</span>`}
      <span>${bp?.supportPhone ? `Help-Line: ${escapeHtml(bp.supportPhone)} &nbsp;&nbsp;` : ""}<span class="page-tag">Page ${pageNo} of ${totalPages}</span></span>
    </div>
  `;

  // Chunk Features (9 per page) and Modules (9 per page) so 7-9 items stay on 1 A4 page
  const FEATURES_PER_PAGE = 9;
  const MODULES_PER_PAGE = 9;
  const featurePages: Array<typeof q.items> = [];
  for (let i = 0; i < q.items.length; i += FEATURES_PER_PAGE) {
    featurePages.push(q.items.slice(i, i + FEATURES_PER_PAGE));
  }
  if (featurePages.length === 0) featurePages.push([]);

  const modulesList = (q.meta.modules ?? []).filter((m) => m.title.trim() || m.details.trim());
  const modulePages: Array<typeof modulesList> = [];
  for (let i = 0; i < modulesList.length; i += MODULES_PER_PAGE) {
    modulePages.push(modulesList.slice(i, i + MODULES_PER_PAGE));
  }

  // Total pages = 1 (Cover) + featurePages + modulePages + 1 (Summary/Terms/Signatures)
  const totalPages = 1 + featurePages.length + modulePages.length + 1;
  let currentPage = 0;

  const provideList = q.meta.thingsWeProvide ?? [];
  const needList = q.meta.thingsWeNeed ?? [];

  // PAGE 1: Company, Branch, Client Details, Expected Timeline, Things We Provide & Need
  currentPage++;
  const page1Html = `
    <div class="page page-break">
      <div class="content">
        ${renderHeader()}
        <div class="section-banner">PROPOSAL OVERVIEW &amp; CLIENT BRIEF</div>
        <div class="two-col">
          <div class="tint-card">
            <div class="card-lbl">PREPARED FOR (CLIENT DETAILS)</div>
            <div class="card-title">${escapeHtml(q.party.companyName || "Valued Client")}</div>
            ${q.party.primaryContact || q.party.designation ? `<div><b>Contact:</b> ${escapeHtml(q.party.primaryContact || "—")}${q.party.designation ? ` (${escapeHtml(q.party.designation)})` : ""}</div>` : ""}
            ${q.party.phone ? `<div><b>Phone / WhatsApp:</b> ${escapeHtml(q.party.phone)}</div>` : ""}
            ${q.party.email ? `<div><b>Email:</b> ${escapeHtml(q.party.email)}</div>` : ""}
            ${q.party.address ? `<div><b>Address:</b> ${escapeHtml(q.party.address)}</div>` : ""}
            ${isGst && q.party.gstin ? `<div><b>Client GSTIN:</b> <b class="mono">${escapeHtml(q.party.gstin)}</b></div>` : ""}
          </div>
          <div class="tint-card cat-flex">
            <div>
              <div class="card-lbl">TIMELINE &amp; VALIDITY</div>
              <div class="card-title">${escapeHtml(q.meta.expectedDays || "15 Working Days")}</div>
              <div><b>Expected Delivery:</b> ${escapeHtml(q.meta.expectedDays || "As per agreed schedule")}</div>
              ${q.meta.deadlineDate ? `<div><b>Target Deadline:</b> <b class="mono">${escapeHtml(formatDateIn(q.meta.deadlineDate))}</b></div>` : ""}
              <div><b>Quotation Valid Until:</b> <b class="mono">${escapeHtml(formatDateIn(q.validUntil))}</b></div>
              <div><b>Tax Mode:</b> ${isGst ? "GST Applicable" : "Non-GST Commercial"}</div>
            </div>
            ${q.qrDataUrl ? `<div class="verify-qr-box"><img src="${q.qrDataUrl}" /><div class="qr-cap">SCAN &amp; VERIFY</div></div>` : ""}
          </div>
        </div>

        <div class="two-col">
          <div class="provide-card">
            <div class="card-lbl" style="color:#047857;">✓ THINGS WE WILL PROVIDE</div>
            ${provideList.length > 0 ? `<ul class="bullet-list">${provideList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<p class="muted">As per project scope &amp; deliverables.</p>`}
          </div>
          <div class="need-card">
            <div class="card-lbl" style="color:#b45309;">⚡ THINGS WE NEED FROM CLIENT</div>
            ${needList.length > 0 ? `<ul class="bullet-list">${needList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<p class="muted">Brand assets, domain/hosting access &amp; kickoff sign-off.</p>`}
          </div>
        </div>

        <div class="scope-snapshot">
          <div class="snap-item">
            <span class="snap-lbl">INCLUDED FEATURES</span>
            <strong class="snap-val">${q.items.length} Deliverable${q.items.length === 1 ? "" : "s"}</strong>
          </div>
          <div class="snap-item">
            <span class="snap-lbl">PROJECT MODULES</span>
            <strong class="snap-val">${modulesList.length} Module${modulesList.length === 1 ? "" : "s"}</strong>
          </div>
          <div class="snap-item">
            <span class="snap-lbl">ESTIMATED INVESTMENT</span>
            <strong class="snap-val mono" style="color:${escapeHtml(theme.primaryHex)};">${formatInr(q.grandTotal)}</strong>
          </div>
          <div class="snap-item">
            <span class="snap-lbl">DELIVERY TIMELINE</span>
            <strong class="snap-val">${escapeHtml(q.meta.expectedDays || "15 Working Days")}</strong>
          </div>
        </div>

        <div class="exec-note">
          <div class="card-lbl" style="color:#0f172a;">PROPOSAL STRUCTURE &amp; EXECUTION COMMITMENT</div>
          <div style="font-size:9.5px;color:#334155;line-height:1.5;">
            This technical &amp; commercial proposal outlines the complete feature breakdown, module architecture, investment summary, and delivery milestones prepared exclusively for <b>${escapeHtml(q.party.companyName || "Valued Client")}</b>. Dedicated engineering, QA testing, and post-launch support are included as detailed in the following pages.
          </div>
        </div>
      </div>
      ${renderFooter(currentPage, totalPages)}
    </div>
  `;

  // PAGE 2+: Features with Price & Details
  const featurePagesHtml = featurePages
    .map((chunk, pIdx) => {
      currentPage++;
      const startIdx = pIdx * FEATURES_PER_PAGE;
      const rowsHtml = chunk
        .map(
          (it, idx) => `
          <tr>
            <td class="center mono muted">${startIdx + idx + 1}</td>
            <td>
              <div class="bold" style="font-size:10.5px;color:#0f172a;">${escapeHtml(it.description)}</div>
              ${it.details ? `<div class="muted" style="font-size:9px;margin-top:2px;">${escapeHtml(it.details)}</div>` : ""}
            </td>
            <td class="center mono">${it.durationCycles}</td>
            <td class="right mono">${formatInr(it.unitPrice)}</td>
            <td class="right mono">${formatInr(it.setupFee)}</td>
            ${isGst ? `<td class="center mono">${it.gstRate}%</td>` : ""}
            <td class="right mono bold">${formatInr(it.lineTotal)}</td>
          </tr>
        `
        )
        .join("");

      return `
        <div class="page page-break">
          <div class="content">
            ${renderHeader()}
            <div class="section-banner">INCLUDED FEATURES &amp; PRICING${featurePages.length > 1 ? ` (PART ${pIdx + 1} OF ${featurePages.length})` : ""}</div>
            <div class="items-wrap">
              <table>
                <thead>
                  <tr>
                    <th class="center" style="width:30px;">#</th>
                    <th style="text-align:left;">Feature &amp; Detailed Scope</th>
                    <th class="center" style="width:52px;">Qty/Cyc</th>
                    <th class="right" style="width:86px;">Unit Price</th>
                    <th class="right" style="width:76px;">Setup Fee</th>
                    ${isGst ? `<th class="center" style="width:52px;">GST %</th>` : ""}
                    <th class="right" style="width:94px;">Total (INR)</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>
          ${renderFooter(currentPage, totalPages)}
        </div>
      `;
    })
    .join("");

  // NEXT PAGE(S): Project Modules & Details
  const modulePagesHtml = modulePages
    .map((chunk, mIdx) => {
      currentPage++;
      const startIdx = mIdx * MODULES_PER_PAGE;
      const cardsHtml = chunk
        .map(
          (mod, idx) => `
          <div class="module-card">
            <div class="module-head">
              <span class="module-num">MODULE ${startIdx + idx + 1}</span>
              <span class="module-title">${escapeHtml(mod.title || `Module ${startIdx + idx + 1}`)}</span>
            </div>
            <div class="module-body">${escapeHtml(mod.details || "Included in scope.")}</div>
          </div>
        `
        )
        .join("");

      return `
        <div class="page page-break">
          <div class="content">
            ${renderHeader()}
            <div class="section-banner">PROJECT MODULES &amp; TECHNICAL ARCHITECTURE${modulePages.length > 1 ? ` (PART ${mIdx + 1} OF ${modulePages.length})` : ""}</div>
            <div class="modules-stack">${cardsHtml}</div>
          </div>
          ${renderFooter(currentPage, totalPages)}
        </div>
      `;
    })
    .join("");

  // FINAL PAGE: Financial Summary, Payment Info, Terms & Conditions, Signatures & Stamp
  currentPage++;
  const finalPageHtml = `
    <div class="page">
      <div class="content">
        ${renderHeader()}
        <div class="section-banner">COMMERCIAL SUMMARY, TERMS &amp; AUTHORIZATION</div>
        <div class="lower-grid">
          <div class="left-stack">
            <div class="tint-card">
              <div class="card-lbl">ESTIMATED TOTAL IN WORDS</div>
              <div class="words-text">${escapeHtml(amountInWordsInr(q.grandTotal))}</div>
            </div>
            <div class="tint-card" style="flex:1;">
              <div class="card-lbl" style="color:#0f172a;">PAYMENT &amp; BANKING DETAILS</div>
              <div class="pay-flex">
                ${payQrSrc ? `<div class="qr-box"><img src="${escapeHtml(payQrSrc)}" class="pay-qr" /><div class="qr-cap">UPI QR</div></div>` : ""}
                <div class="bank-rows">
                  ${bankName ? `<div class="kv"><span>Bank:</span><b>${escapeHtml(bankName)}</b></div>` : ""}
                  ${accountHolder ? `<div class="kv"><span>A/C Name:</span><b>${escapeHtml(accountHolder)}</b></div>` : ""}
                  ${accountNumber ? `<div class="kv"><span>A/C No:</span><b class="mono">${escapeHtml(accountNumber)}</b></div>` : ""}
                  ${ifscCode ? `<div class="kv"><span>IFSC:</span><b class="mono">${escapeHtml(ifscCode)}</b></div>` : ""}
                  ${upiId ? `<div class="kv"><span>UPI ID:</span><span class="upi-pill">${escapeHtml(upiId)}</span></div>` : ""}
                </div>
              </div>
            </div>
          </div>

          <div class="summary-card">
            <div>
              <div class="sum-row"><span class="muted">Subtotal (Features &amp; Setup)</span><span class="mono bold">${formatInr(q.subtotal)}</span></div>
              ${q.discountAmount > 0 ? `<div class="sum-row green"><span>Discount</span><span class="mono bold">-${formatInr(q.discountAmount)}</span></div>` : ""}
              <div class="sum-row sum-base"><span>${isGst ? "Taxable Proposal Value" : "Net Proposal Value"}</span><span class="mono">${formatInr(Math.max(0, q.subtotal - q.discountAmount))}</span></div>
              ${isGst ? `<div class="sum-row muted"><span>CGST + SGST / IGST</span><span class="mono">${formatInr(q.taxAmount)}</span></div>` : ""}
            </div>
            <div class="grand-pill">
              <span class="grand-lbl">Estimated Grand Total</span>
              <span class="grand-val mono">${formatInr(q.grandTotal)}</span>
            </div>
            <div style="font-size:9px;color:#475569;border-top:1px solid #e2e8f0;padding-top:6px;">
              <b>Note:</b> This is an official commercial quotation/estimate valid until <b>${escapeHtml(formatDateIn(q.validUntil))}</b>.
            </div>
          </div>
        </div>

        <div class="terms-box">
          <h4>Terms &amp; Conditions:</h4>
          ${(q.termsNotes || "1. 50% advance on project kickoff, balance on delivery.\n2. Timeline starts after receipt of advance and required client assets.\n3. Any additional scope outside listed modules will be billed separately.")
            .split(/\r?\n/)
            .filter(Boolean)
            .map((l) => `<div>${escapeHtml(l)}</div>`)
            .join("")}
        </div>
      </div>

      <div class="bottom-anchor">
        <div class="sig-grid">
          <div class="sig-col">
            <div style="padding-top:34px;">
              <div class="sig-line">
                <div class="sig-lbl">Client Acceptance Signature</div>
                <div class="sig-sub">Approved &amp; Confirmed</div>
              </div>
            </div>
          </div>
          <div class="sig-col">
            ${stampSrc ? `<img src="${escapeHtml(stampSrc)}" class="stamp-img" />` : ""}
          </div>
          <div class="sig-col">
            <div style="font-size:8.5px;font-weight:800;color:#475569;text-transform:uppercase;">FOR ${escapeHtml(bp?.billingEntityName || "SAAMPARK TECHNOLOGY")}${q.branch ? ` (${escapeHtml(q.branch.name.toUpperCase())})` : ""}</div>
            ${sigSrc ? `<img src="${escapeHtml(sigSrc)}" class="sig-img" />` : `<div style="font-size:13px;font-weight:900;margin:8px 0 3px;">${escapeHtml(bp?.authorizedSignatory || "Authorized Signatory")}</div>`}
            ${bp?.digitalAuthNote ? `<div class="auth-note">✓ ${escapeHtml(bp.digitalAuthNote)}</div>` : ""}
            <div class="sig-line">
              <div class="sig-lbl">${escapeHtml(bp?.authorizedSignatory || "Authorized Signatory")}</div>
              ${bp?.authorizedSignatoryTitle ? `<div class="sig-sub">${escapeHtml(bp.authorizedSignatoryTitle)}</div>` : ""}
            </div>
          </div>
        </div>
        ${renderFooter(currentPage, totalPages)}
      </div>
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(q.docType)} - ${escapeHtml(q.quotationNo)}</title>
<style>
  @page { size: A4 portrait; margin: 6mm 7mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #fff; font-size: 10px; line-height: 1.36; }
  .page { width: 100%; display: flex; flex-direction: column; height: 281mm; max-height: 281mm; overflow: hidden; justify-content: space-between; }
  .page-break { page-break-after: always; break-after: page; }
  .content { display: flex; flex-direction: column; gap: 8px; }
  .mono { font-variant-numeric: tabular-nums; }
  .bold { font-weight: 700; }
  .right { text-align: right; }
  .center { text-align: center; }
  .muted { color: #64748b; }
  .muted-sm { color: #64748b; font-size: 8.8px; }
  .green { color: #047857; }

  .hdr { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .logo-box { width: 96px; height: 96px; margin-left: 14px; border: 1px solid #e2e8f0; border-radius: 10px; display: flex; align-items: center; justify-content: center; padding: 5px; flex-shrink: 0; }
  .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .brand-mid { flex: 1; text-align: center; }
  .brand-title { font-size: 22px; font-weight: 900; letter-spacing: 0.18em; color: #0f172a; line-height: 1.05; display: inline-flex; align-items: flex-start; gap: 3px; }
  .tm { font-size: 8.5px; font-weight: 800; border: 1px solid #0f172a; border-radius: 99px; padding: 0 3px; letter-spacing: 0; }
  .brand-sub { font-size: 10.5px; font-weight: 800; letter-spacing: 0.08em; color: #1e293b; text-transform: uppercase; margin-top: 2px; }
  .cert-pill { display: inline-block; margin-top: 3px; padding: 2px 9px; border-radius: 99px; border: 1.2px solid ${escapeHtml(theme.badgeAccentHex)}; background: #fffbeb; color: #92400e; font-size: 8.5px; font-weight: 800; }
  .reg-line { font-size: 9px; color: #475569; margin-top: 2px; }

  .inv-pill { width: 192px; background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 10px; padding: 8px 11px; flex-shrink: 0; }
  .inv-pill-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
  .inv-pill-title { font-size: 9.5px; font-weight: 900; letter-spacing: 0.06em; text-transform: uppercase; }
  .status-badge { background: #fff; color: ${escapeHtml(theme.primaryHex)}; font-size: 8px; font-weight: 900; padding: 1.5px 6px; border-radius: 99px; }
  .inv-no-lbl { font-size: 7.5px; opacity: 0.85; text-transform: uppercase; }
  .inv-no { font-size: 11.5px; font-weight: 900; margin-bottom: 4px; }
  .inv-dates { border-top: 1px solid rgba(255,255,255,0.22); padding-top: 4px; font-size: 8.5px; display: grid; grid-template-columns: 42px 1fr; gap: 1.5px; }

  .contact-bar { border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 4px 8px; text-align: center; font-size: 9px; color: #334155; }
  .contact-row2 { display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 1px; }

  .branch-strip { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 7px; padding: 5px 9px; display: flex; justify-content: space-between; align-items: center; font-size: 9px; }
  .branch-left { display: flex; align-items: center; gap: 7px; }
  .branch-mini-logo { width: 22px; height: 22px; object-fit: contain; background: #fff; border: 1px solid #bfdbfe; border-radius: 4px; padding: 1.5px; }
  .branch-code { background: #dbeafe; color: #1e40af; padding: 1px 5px; border-radius: 4px; font-weight: 800; font-size: 8px; }
  .branch-loc { background: #fff; border: 1px solid #bfdbfe; color: #1e40af; padding: 1.5px 7px; border-radius: 99px; font-weight: 700; font-size: 8.5px; }

  .section-banner { background: linear-gradient(90deg, ${escapeHtml(theme.primaryHex)} 0%, #1e293b 100%); color: #fff; font-size: 9.5px; font-weight: 900; letter-spacing: 0.08em; padding: 6px 11px; border-radius: 7px; text-transform: uppercase; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
  .tint-card { background: ${escapeHtml(theme.softBgHex)}; border: 1px solid ${escapeHtml(theme.borderTintHex)}; border-radius: 8px; padding: 9px 11px; }
  .provide-card { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 9px 11px; }
  .need-card { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 9px 11px; }
  .bullet-list { margin: 4px 0 0 14px; font-size: 9.5px; line-height: 1.5; color: #1e293b; }
  .card-lbl { font-size: 8.5px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.06em; color: ${escapeHtml(theme.primaryHex)}; margin-bottom: 3px; }
  .card-title { font-size: 12.5px; font-weight: 900; color: #0f172a; margin-bottom: 3px; }
  .cat-flex { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .verify-qr-box { background: #fff; border: 1px solid #cbd5e1; border-radius: 7px; padding: 5px; text-align: center; flex-shrink: 0; }
  .verify-qr-box img { width: 64px; height: 64px; display: block; }
  .qr-cap { font-size: 7px; font-weight: 900; color: #475569; margin-top: 2px; text-align: center; }

  .items-wrap { border: 1px solid ${escapeHtml(theme.borderTintHex)}; border-radius: 8px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; }
  .items-wrap thead th { background: ${escapeHtml(theme.primaryHex)}; color: #fff; font-size: 8.6px; text-transform: uppercase; padding: 6px 8px; font-weight: 800; }
  .items-wrap tbody td { padding: 5.5px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 9.3px; }

  .modules-stack { display: flex; flex-direction: column; gap: 5.5px; }
  .module-card { border: 1px solid #cbd5e1; border-left: 4px solid ${escapeHtml(theme.primaryHex)}; border-radius: 8px; padding: 6.5px 10px; background: #f8fafc; }
  .module-head { display: flex; align-items: center; gap: 8px; margin-bottom: 2px; }
  .module-num { background: ${escapeHtml(theme.primaryHex)}; color: #fff; font-size: 7.8px; font-weight: 900; padding: 1.5px 7px; border-radius: 99px; }
  .module-title { font-size: 10.5px; font-weight: 800; color: #0f172a; }
  .module-body { font-size: 9.2px; color: #334155; line-height: 1.4; }

  .scope-snapshot { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .snap-item { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; }
  .snap-lbl { font-size: 7.5px; font-weight: 900; color: #64748b; letter-spacing: 0.05em; text-transform: uppercase; }
  .snap-val { font-size: 11px; font-weight: 900; color: #0f172a; }
  .exec-note { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${escapeHtml(theme.primaryHex)}; border-radius: 8px; padding: 9px 11px; }
  .bottom-anchor { display: flex; flex-direction: column; gap: 6px; margin-top: auto; }

  .lower-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; align-items: stretch; }
  .left-stack { display: flex; flex-direction: column; gap: 7px; }
  .words-text { font-size: 10.5px; font-weight: 800; font-style: italic; color: #0f172a; }
  .pay-flex { display: flex; align-items: center; gap: 9px; margin-top: 4px; }
  .qr-box { background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; text-align: center; flex-shrink: 0; }
  .pay-qr { width: 66px; height: 66px; display: block; object-fit: contain; }
  .bank-rows { flex: 1; font-size: 9px; }
  .kv { display: flex; justify-content: space-between; gap: 6px; margin-bottom: 2px; }
  .kv span { color: #64748b; }
  .upi-pill { background: #eef2ff; border: 1px solid #c7d2fe; color: #3730a3; font-weight: 800; padding: 1px 5px; border-radius: 4px; font-size: 8.5px; }

  .summary-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; background: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; gap: 7px; }
  .sum-row { display: flex; justify-content: space-between; margin-bottom: 3px; font-size: 9.8px; }
  .sum-base { font-weight: 800; border-top: 1px solid #e2e8f0; padding-top: 4px; }
  .grand-pill { background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 99px; padding: 7px 12px; display: flex; justify-content: space-between; align-items: center; }
  .grand-lbl { font-size: 9px; font-weight: 900; text-transform: uppercase; }
  .grand-val { font-size: 14px; font-weight: 900; }

  .terms-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 11px; background: #f8fafc; font-size: 9.2px; color: #475569; line-height: 1.38; }
  .terms-box h4 { font-size: 9px; font-weight: 900; color: #0f172a; text-transform: uppercase; margin-bottom: 3px; }

  .sig-grid { display: grid; grid-template-columns: 1fr 96px 1fr; align-items: end; gap: 10px; padding-top: 8px; border-top: 1px solid #e2e8f0; }
  .sig-col { text-align: center; }
  .sig-line { border-top: 1px solid #64748b; padding-top: 3px; max-width: 175px; margin: 0 auto; }
  .sig-lbl { font-size: 8.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
  .sig-sub { font-size: 8px; color: #64748b; }
  .stamp-img { width: 60px; height: 60px; object-fit: contain; margin: 0 auto; display: block; }
  .sig-img { max-height: 30px; max-width: 130px; object-fit: contain; margin: 2px auto; display: block; }
  .auth-note { font-size: 7.5px; font-weight: 900; color: #047857; margin-bottom: 2px; }

  .footer-bar { background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 7px; padding: 5px 10px; display: flex; justify-content: space-between; align-items: center; font-size: 8.5px; font-weight: 700; margin-top: 4px; }
  .page-tag { background: rgba(255,255,255,0.18); padding: 1px 6px; border-radius: 4px; }
</style>
</head>
<body>
${page1Html}
${featurePagesHtml}
${modulePagesHtml}
${finalPageHtml}
</body>
</html>`;
}

export function QuotationPreviewModal({
  id,
  onClose,
  onEdit,
}: {
  id: string | null;
  onClose: () => void;
  onEdit?: (id: string) => void;
}) {
  const { data: q, isLoading } = useQuotationById(id);
  const sendMut = useSendQuotationEmail();

  const handleSend = async () => {
    if (!q) return;
    try {
      await sendMut.mutateAsync(q.id);
      toast.success("Proposal emailed with public acceptance link");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Email send failed");
    }
  };

  const copyActionLink = () => {
    if (!q) return;
    navigator.clipboard?.writeText(`${window.location.origin}/proposals/${q.publicActionToken}`);
    toast.success("Public proposal link copied");
  };

  const adapted = useMemo(() => {
    if (!q) return null;
    const raw = q as unknown as {
      billingProfile?: Partial<BillingProfileFull> | null;
      branch?: InvoiceRecord["branch"];
      subBranch?: InvoiceRecord["subBranch"];
      client?: InvoiceRecord["client"];
      lead?: { id: string; businessName: string; primaryContact?: string | null; phone?: string | null; email?: string | null; address?: string | null; city?: string | null; state?: string | null; pincode?: string | null; gstin?: string | null } | null;
      createdAt?: string;
      subtotal?: number | string;
      discountAmount?: number | string;
      taxAmount?: number | string;
      taxTotal?: number | string;
      termsNotes?: string | null;
      proposalMetaJson?: QuotationProposalMeta | null;
      items: Array<{ id: string; description: string; durationCycles: number; unitPrice: number | string; setupFee?: number | string; gstRate?: number | string; lineTotal: number | string }>;
    };
    const isGst = q.billingType === "GST";
    const baseTheme = resolveBillingThemeConfig(
      isGst,
      isGst ? raw.billingProfile?.gstThemeConfigJson : raw.billingProfile?.nonGstThemeConfigJson
    );
    const meta = raw.proposalMetaJson || {};
    const customC = meta.customClient;
    const party = customC?.companyName
      ? {
          companyName: customC.companyName,
          primaryContact: customC.primaryContact,
          designation: customC.designation,
          phone: customC.phone,
          email: customC.email,
          address: [customC.address, customC.city, customC.state, customC.pincode].filter(Boolean).join(", "),
          gstin: customC.gstin,
        }
      : raw.client
        ? {
            companyName: raw.client.companyName,
            primaryContact: raw.client.primaryContact,
            designation: raw.client.designation,
            phone: raw.client.phone,
            email: raw.client.email,
            address: [raw.client.billingAddress, raw.client.city, raw.client.state, raw.client.pincode].filter(Boolean).join(", "),
            gstin: raw.client.gstin,
          }
        : raw.lead
          ? {
              companyName: raw.lead.businessName,
              primaryContact: raw.lead.primaryContact,
              phone: raw.lead.phone,
              email: raw.lead.email,
              address: [raw.lead.address, raw.lead.city, raw.lead.state, raw.lead.pincode].filter(Boolean).join(", "),
              gstin: raw.lead.gstin,
            }
          : { companyName: "Valued Client" };

    const model: QuotationPrintModel = {
      id: q.id,
      docType: q.docType,
      billingType: q.billingType,
      quotationNo: q.quotationNo,
      createdAt: raw.createdAt || new Date().toISOString(),
      validUntil: q.validUntil,
      status: q.status,
      subtotal: Number(raw.subtotal ?? q.grandTotal),
      discountAmount: Number(raw.discountAmount ?? 0),
      taxAmount: Number(raw.taxAmount ?? raw.taxTotal ?? 0),
      grandTotal: Number(q.grandTotal),
      termsNotes: raw.termsNotes || "",
      verifyUrl: q.verifyUrl,
      qrDataUrl: q.qrDataUrl,
      branch: raw.branch ?? null,
      subBranch: raw.subBranch ?? null,
      billingProfile: raw.billingProfile ?? null,
      party,
      meta,
      items: (raw.items ?? []).map((it, idx) => ({
        id: it.id,
        description: it.description,
        details: meta.featureDetails?.[idx] || "",
        durationCycles: Math.max(1, Number(it.durationCycles || 1)),
        unitPrice: Number(it.unitPrice || 0),
        setupFee: Number(it.setupFee || 0),
        gstRate: isGst ? Number(it.gstRate || 0) : 0,
        lineTotal: Number(it.lineTotal || 0),
      })),
    };

    return { model, theme: baseTheme, html: buildQuotationPrintHtml(model, baseTheme) };
  }, [q]);

  return (
    <AppPopup
      visible={Boolean(id)}
      onClose={onClose}
      title={q ? `${q.docType} — ${q.quotationNo}` : "Proposal Preview"}
      subtitle="Multi-page A4 Proposal with Page 1 Overview, Features, Modules & Commercial Summary (Header & Footer on every page)."
      size="xl"
      footer={
        q && adapted ? (
          <>
            {onEdit && (
              <Button variant="secondary" size="sm" onClick={() => onEdit(q.id)}><Edit3 size={13} /> Edit / Revise</Button>
            )}
            <Button variant="secondary" size="sm" onClick={copyActionLink}><Copy size={13} /> Copy Client Link</Button>
            <Button variant="secondary" size="sm" onClick={() => window.open(`/proposals/${encodeURIComponent(q.publicActionToken)}`, "_blank", "noopener,noreferrer")}><ExternalLink size={13} /> Open Client Page</Button>
            <Button variant="secondary" size="sm" onClick={handleSend} isLoading={sendMut.isPending}><Send size={13} /> Email Proposal</Button>
            <Button size="sm" onClick={() => printHtmlDocument(adapted.html, `${q.docType}-${q.quotationNo}`)}><Printer size={13} /> Print A4 / Save PDF</Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !adapted ? (
        <DocumentPreviewSkeleton />
      ) : (
        <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-md p-2 border border-border">
          <iframe
            title="Quotation Multi-Page Preview"
            srcDoc={adapted.html}
            className="w-full h-[72vh] rounded bg-white border border-slate-200"
          />
        </div>
      )}
    </AppPopup>
  );
}
