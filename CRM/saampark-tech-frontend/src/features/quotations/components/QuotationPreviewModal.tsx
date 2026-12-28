"use client";

import { useMemo } from "react";
import { Copy, Download, Edit3, ExternalLink, Printer, Send } from "lucide-react";
import { toast } from "sonner";
import { resolveUploadUrl } from "@/common/utility/apiClient";
import { AppPopup } from "@/common/components/AppPopup";
import { DocumentPreviewSkeleton } from "@/common/components/Skeleton";
import { Button } from "@/common/components/ui/button";
import { downloadHtmlDocument, printHtmlDocument } from "@/common/utility/printHtml";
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
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "2-digit" });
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

export function buildQuotationPrintHtml(q: QuotationPrintModel, baseTheme: BillingModeThemeConfig): string {
  const isGst = q.billingType === "GST";
  // Enforce GST = Green (#047857) and Non-GST = Blue (#0284c7)
  const theme: BillingModeThemeConfig = isGst
    ? { ...baseTheme, primaryHex: "#047857", softBgHex: "#ecfdf5", borderTintHex: "#a7f3d0" }
    : { ...baseTheme, primaryHex: "#0284c7", softBgHex: "#eff6ff", borderTintHex: "#bae6fd" };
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

  const mainTitle = bp?.brandTitle || bp?.billingEntityName || "SAAMPARK";
  const subTitle = bp?.brandSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED";

  const regRow: string[] = [];
  if (theme.showCin && bp?.cin) regRow.push(`CIN: <b>${escapeHtml(bp.cin)}</b>`);
  if (theme.showGstin && bp?.gstin) regRow.push(`GSTIN: <b>${escapeHtml(bp.gstin)}</b>`);
  if (theme.showMsme && bp?.msmeUdyamNo) regRow.push(`MSME: <b>${escapeHtml(bp.msmeUdyamNo)}</b>`);

  const branchLoc = [q.branch?.city, q.branch?.state].filter(Boolean).join(", ");

  const renderCompanyHeader = () => `
    <div class="hdr-wrap">
      <div class="hdr">
        <div class="logo-box">${logoSrc ? `<img src="${escapeHtml(logoSrc)}" alt="Logo" />` : `<b>${escapeHtml(mainTitle.slice(0, 3))}</b>`}</div>
        <div class="brand-mid">
          <div class="brand-title">${escapeHtml(mainTitle)}${bp?.trademarkSymbol ? `<span class="tm">${escapeHtml(bp.trademarkSymbol)}</span>` : ""}</div>
          <div class="brand-sub">${escapeHtml(subTitle)}</div>
          ${theme.showCertificationBadge && bp?.certificationBadgeText ? `<div><span class="cert-pill">${escapeHtml(bp.certificationBadgeText)}</span></div>` : ""}
          ${regRow.length > 0 ? `<div class="reg-line">${regRow.join(" &nbsp;•&nbsp; ")}</div>` : ""}
        </div>
        <div class="inv-pill">
          <div class="inv-pill-top">
            <span class="inv-pill-title">COMMERCIAL ${escapeHtml(q.docType)}</span>
            <span class="status-badge">${escapeHtml(q.status)}</span>
          </div>
          <div class="inv-no mono">${escapeHtml(q.quotationNo)}</div>
          <div class="inv-dates">
            <span>Issue Date:</span><b class="mono">${escapeHtml(formatDateIn(q.createdAt))}</b>
            <span>Valid Till:</span><b class="mono">${escapeHtml(formatDateIn(q.validUntil))}</b>
          </div>
        </div>
      </div>
      ${
        fullProfileAddr || bp?.supportPhone || bp?.supportEmail || bp?.websiteUrl
          ? `<div class="contact-bar">
              ${fullProfileAddr ? `<span><b>Office:</b> ${escapeHtml(fullProfileAddr)}</span>` : ""}
              ${bp?.supportPhone ? `<span><b>Tel:</b> ${escapeHtml(bp.supportPhone)}</span>` : ""}
              ${bp?.supportEmail ? `<span><b>Email:</b> ${escapeHtml(bp.supportEmail)}</span>` : ""}
              ${bp?.websiteUrl ? `<span><b>Web:</b> ${escapeHtml(bp.websiteUrl)}</span>` : ""}
            </div>`
          : ""
      }
    </div>
  `;

  const renderCompanyFooter = () => `
    <div class="footer-bar">
      <span>${escapeHtml(mainTitle)} ${escapeHtml(subTitle)} • Commercial ${escapeHtml(q.docType)} (${escapeHtml(q.quotationNo)})</span>
      <span>${bp?.supportPhone ? `Help-Line: ${escapeHtml(bp.supportPhone)}` : ""}${bp?.supportEmail ? ` • ${escapeHtml(bp.supportEmail)}` : ""}</span>
    </div>
  `;

  const modulesList = (q.meta.modules ?? []).filter((m) => m.title.trim() || m.details.trim());
  const provideList = q.meta.thingsWeProvide ?? [];
  const needList = q.meta.thingsWeNeed ?? [];

  const branchStripHtml = q.branch
    ? `<div class="branch-strip avoid-break">
        <div class="branch-left">
          ${logoSrc ? `<img src="${escapeHtml(logoSrc)}" class="branch-mini-logo" />` : ""}
          <div>
            <b style="color:${escapeHtml(theme.primaryHex)};">BRANCH:</b> <b>${escapeHtml(q.branch.name)}</b> <span class="branch-code mono">[${escapeHtml(q.branch.branchCode)}]</span>${q.subBranch ? ` <span class="branch-code mono">${escapeHtml(q.subBranch.name)} [${escapeHtml(q.subBranch.subBranchCode)}]</span>` : ""}
            ${q.branch.phone || q.branch.email ? `<span class="muted-sm"> &nbsp;• ${q.branch.phone ? `Tel: ${escapeHtml(q.branch.phone)}` : ""}${q.branch.email ? ` • ${escapeHtml(q.branch.email)}` : ""}</span>` : ""}
          </div>
        </div>
        ${branchLoc ? `<div class="branch-loc">${escapeHtml(branchLoc)}</div>` : ""}
      </div>`
    : "";

  const clientProfileHtml = `
    <div class="box-card avoid-break">
      <div class="box-head">
        <span>PREPARED EXCLUSIVELY FOR CLIENT &amp; INSTITUTION</span>
        <span class="pill-tag">${isGst ? "GST COMMERCIAL ENTITY" : "VERIFIED COMMERCIAL ENTITY"}</span>
      </div>
      <div class="two-col-tight">
        <div>
          <div class="lbl-sm">INSTITUTION / CLIENT NAME</div>
          <div class="client-name">${escapeHtml(q.party.companyName || "Valued Client")}</div>
          <div class="meta-line">
            ${q.party.primaryContact || q.party.designation ? `<span><b>Contact:</b> ${escapeHtml(q.party.primaryContact || "—")}${q.party.designation ? ` (${escapeHtml(q.party.designation)})` : ""}</span>` : ""}
            ${q.party.email ? `<span><b>Email:</b> ${escapeHtml(q.party.email)}</span>` : ""}
            ${q.party.phone ? `<span><b>Phone:</b> ${escapeHtml(q.party.phone)}</span>` : ""}
          </div>
        </div>
        <div style="text-align:right;">
          <div class="lbl-sm">BILLING &amp; DEPLOYMENT LOCATION</div>
          <div style="font-size:9.3px;font-weight:700;color:#0f172a;">${escapeHtml(q.party.address || "India")}</div>
          <div class="muted-sm">${isGst ? `GSTIN: <b class="mono">${escapeHtml(q.party.gstin || "Unregistered")}</b>` : "B2C / Non-GST Commercial Entity"}</div>
          ${q.meta.deadlineDate ? `<div class="muted-sm">Target Delivery: <b class="mono">${escapeHtml(formatDateIn(q.meta.deadlineDate))}</b></div>` : ""}
        </div>
      </div>
    </div>

    <div class="box-card avoid-break">
      <div class="box-head">
        <span>PROJECT PROFILE &amp; EXECUTIVE SCOPE</span>
        <span class="pill-tag">CATEGORY: ${escapeHtml((q.meta.projectCategory || "SOFTWARE DEVELOPMENT").toUpperCase())}</span>
      </div>
      <div class="proj-title">${escapeHtml(q.meta.projectTitle || q.items[0]?.description || "Custom Software & Digital Transformation Suite")}</div>
      ${q.meta.executiveScope ? `<div class="muted-sm" style="margin-bottom:6px;line-height:1.4;">${escapeHtml(q.meta.executiveScope)}</div>` : ""}
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-lbl">ESTIMATED TIMELINE</div>
          <div class="kpi-val">${escapeHtml(q.meta.expectedDays || "15 Working Days")}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">DELIVERY MODEL</div>
          <div class="kpi-val">${escapeHtml(q.meta.deliveryModel || (modulesList.length > 0 ? `${modulesList.length}-Module Rollout` : "Milestone Delivery"))}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">TOTAL SCOPE</div>
          <div class="kpi-val">${q.items.length} Item${q.items.length === 1 ? "" : "s"}${modulesList.length > 0 ? ` / ${modulesList.length} Mod` : ""}</div>
        </div>
        <div class="kpi-box kpi-highlight">
          <div class="kpi-lbl">TOTAL INVESTMENT</div>
          <div class="kpi-val mono" style="color:${escapeHtml(theme.primaryHex)};">${formatInr(q.grandTotal)}</div>
        </div>
      </div>
    </div>
  `;

  const renderFeatureRows = (items: typeof q.items) =>
    items
      .map(
        (it, idx) => `
        <tr>
          <td class="center mono muted">${String(idx + 1).padStart(2, "0")}</td>
          <td>
            <div class="bold" style="font-size:9.3px;color:#0f172a;">${escapeHtml(it.description)}</div>
            ${it.details ? `<div class="muted" style="font-size:8.1px;margin-top:1.5px;">${escapeHtml(it.details)}</div>` : ""}
          </td>
          <td class="center mono">${it.durationCycles}</td>
          <td class="right mono">${formatInr(it.unitPrice + it.setupFee)}</td>
          ${isGst ? `<td class="center mono">${it.gstRate}%</td>` : ""}
          <td class="right mono bold" style="color:#0f172a;">${formatInr(it.lineTotal)}</td>
        </tr>
      `
      )
      .join("");

  const commercialTableHtml = `
    <div class="sec-wrap">
      <div class="sec-bar">
        <span>SECTION I: PROJECT ROADMAP &amp; COMMERCIAL SUMMARY</span>
        <span class="sec-sub">All prices in INR (${isGst ? "GST Applicable" : "Non-GST Commercial"})</span>
      </div>
      <table class="data-tbl">
        <thead>
          <tr>
            <th class="center" style="width:28px;">#</th>
            <th style="text-align:left;">FEATURE / DELIVERABLE &amp; FUNCTIONAL OVERVIEW</th>
            <th class="center" style="width:42px;">QTY</th>
            <th class="right" style="width:82px;">RATE + SETUP</th>
            ${isGst ? `<th class="center" style="width:42px;">GST</th>` : ""}
            <th class="right" style="width:84px;">VALUE (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${renderFeatureRows(q.items)}
        </tbody>
        <tfoot>
          <tr class="tfoot-row">
            <td colspan="${isGst ? 5 : 4}">TOTAL PROJECT INVESTMENT (${q.items.length} ITEM${q.items.length === 1 ? "" : "S"} — ${escapeHtml(amountInWordsInr(q.grandTotal).toUpperCase())})</td>
            <td class="right mono">${formatInr(q.grandTotal)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;

  const provideNeedHtml = `
    <div class="two-col-eq avoid-break">
      <div class="info-card card-neutral">
        <div class="info-head" style="color:#047857;">✓ THINGS WE WILL PROVIDE</div>
        ${provideList.length > 0 ? `<ul class="info-list">${provideList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<div class="muted-sm">Complete source code, deployment &amp; documentation as per scope.</div>`}
      </div>
      <div class="info-card card-neutral">
        <div class="info-head" style="color:#b45309;">⚡ THINGS WE NEED FROM CLIENT</div>
        ${needList.length > 0 ? `<ul class="info-list">${needList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<div class="muted-sm">Third-party APIs, domain/hosting credentials &amp; brand assets by client.</div>`}
      </div>
    </div>
  `;

  const modulesHtml = modulesList.length > 0
    ? `
      <div class="sec-bar avoid-break" style="border-radius:6px;margin-top:2px;">
        <span>SECTION II: DETAILED MODULE SPECIFICATIONS &amp; DELIVERABLES</span>
        <span class="sec-sub">${modulesList.length} Module${modulesList.length === 1 ? "" : "s"}</span>
      </div>
      <div class="mod-stack">
        ${modulesList
          .map((mod, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const lines = (mod.details || "")
              .split(/\r?\n|;\s*/)
              .map((s) => s.trim())
              .filter(Boolean);
            const bulletsHtml =
              lines.length > 1
                ? `<ul class="mod-bullets">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`
                : `<div class="mod-desc">${escapeHtml(mod.details || "Included in project scope.")}</div>`;
            return `
              <div class="mod-card avoid-break">
                <div class="mod-top">
                  <div class="mod-left">
                    <span class="mod-badge">MODULE #${num}</span>
                    <span class="mod-title">${escapeHtml(mod.title || `Module ${num}`)}</span>
                  </div>
                  <div class="mod-tags">
                    <span class="mod-tag">${escapeHtml(mod.sprint || "Included in Scope")}</span>
                    ${mod.sacCode ? `<span class="mod-tag">SAC: ${escapeHtml(mod.sacCode)}</span>` : ""}
                  </div>
                </div>
                <div class="mod-inner">${bulletsHtml}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    `
    : "";

  const commercialClosingHtml = `
    <div class="two-col-eq avoid-break">
      <div class="info-card card-neutral">
        <div class="info-head" style="color:${escapeHtml(theme.primaryHex)};">PAYMENT MILESTONE SCHEDULE</div>
        ${
          (q.meta.paymentMilestones ?? []).length > 0
            ? `<ul class="info-list">${(q.meta.paymentMilestones ?? []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
            : `<div class="kv-row"><span>Subtotal (Features &amp; Setup):</span><b class="mono">${formatInr(q.subtotal)}</b></div>
               ${q.discountAmount > 0 ? `<div class="kv-row" style="color:#047857;"><span>Commercial Discount:</span><b class="mono">-${formatInr(q.discountAmount)}</b></div>` : ""}
               ${isGst ? `<div class="kv-row"><span>CGST + SGST / IGST:</span><b class="mono">${formatInr(q.taxAmount)}</b></div>` : `<div class="kv-row"><span>Tax Mode:</span><b>Non-GST / Exempt (0%)</b></div>`}
               <div class="kv-row"><span>Expected Delivery:</span><b>${escapeHtml(q.meta.expectedDays || "15 Working Days")}</b></div>`
        }
      </div>
      <div class="info-card card-neutral">
        <div class="info-head" style="color:#4338ca;">WARRANTY, TRAINING &amp; POST-LAUNCH SUPPORT</div>
        ${
          (q.meta.warrantySupport ?? []).length > 0
            ? `<ul class="info-list">${(q.meta.warrantySupport ?? []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
            : `<ul class="info-list">
                <li><b>Post-Launch Hypercare:</b> Priority bug-fix &amp; stabilization support from go-live date.</li>
                <li><b>Staff Onboarding:</b> Live training session for Admin &amp; operations team.</li>
                <li><b>Data Ownership:</b> 100% client-owned database &amp; automated backup readiness.</li>
              </ul>`
        }
      </div>
    </div>

    <div class="grand-banner avoid-break">
      <div>
        <div class="gb-lbl">TOTAL QUOTATION VALUE IN WORDS</div>
        <div class="gb-words">${escapeHtml(amountInWordsInr(q.grandTotal))} (${isGst ? "Incl. GST" : "Non-GST Commercial"})</div>
      </div>
      <div style="text-align:right;">
        <div class="gb-lbl" style="text-align:right;">GRAND TOTAL</div>
        <div class="gb-val mono">${formatInr(q.grandTotal)}</div>
      </div>
    </div>

    <div class="bank-card avoid-break">
      <div class="bank-left">
        <div class="info-head" style="color:${escapeHtml(theme.primaryHex)};margin-bottom:5px;">BENEFICIARY REMITTANCE &amp; BANKING DETAILS (NEFT / RTGS / IMPS / UPI)</div>
        <div class="bank-grid">
          ${bankName ? `<span class="bk-lbl">Bank Name:</span><b>${escapeHtml(bankName)}</b>` : ""}
          ${accountHolder ? `<span class="bk-lbl">Account Name:</span><b>${escapeHtml(accountHolder)}</b>` : ""}
          ${accountNumber ? `<span class="bk-lbl">Account Number:</span><b class="mono">${escapeHtml(accountNumber)}</b>` : ""}
          ${ifscCode ? `<span class="bk-lbl">IFSC Code:</span><b class="mono">${escapeHtml(ifscCode)}</b>` : ""}
          ${upiId ? `<span class="bk-lbl">UPI ID:</span><b style="color:${escapeHtml(theme.primaryHex)};">${escapeHtml(upiId)}</b>` : ""}
        </div>
      </div>
      ${payQrSrc ? `<div class="qr-wrap"><img src="${escapeHtml(payQrSrc)}" /><div class="qr-cap">SCAN TO REMIT</div></div>` : ""}
      ${q.qrDataUrl ? `<div class="qr-wrap"><img src="${escapeHtml(q.qrDataUrl)}" /><div class="qr-cap">VERIFY QUOTE</div></div>` : ""}
    </div>

    <div class="terms-card avoid-break">
      <div class="terms-head">
        <span>OFFICIAL TERMS &amp; CONDITIONS OF ENGAGEMENT</span>
        <span class="muted-sm" style="font-weight:700;">STANDARD CORPORATE POLICY</span>
      </div>
      <div class="terms-body">
        ${(q.termsNotes || "1. E. & O.E. This quotation is valid until the validity date mentioned above.\n2. Deliverables and sprint execution commence upon mobilization advance clearance.\n3. Total payment due to be settled within due dates to avoid service suspension.\n4. Please include the Quotation Reference in all payment remarks.")
          .split(/\r?\n/)
          .filter(Boolean)
          .map((l) => `<div>${escapeHtml(l)}</div>`)
          .join("")}
      </div>
    </div>

    <div class="sig-grid avoid-break">
      <div class="sig-box">
        <div class="sig-top-row"><span>CLIENT ACCEPTANCE &amp; WORK ORDER</span><span>DATE: _______________</span></div>
        <div class="sig-space"></div>
        <div class="sig-line">
          <div class="sig-name">${escapeHtml(q.party.companyName || "Client Authorized Signatory")}</div>
          <div class="sig-sub">Authorized Signature &amp; Institution Seal</div>
        </div>
      </div>
      <div class="sig-box">
        <div class="sig-top-row" style="justify-content:center;"><span>FOR ${escapeHtml((bp?.billingEntityName || "SAAMPARK TECHNOLOGY & RESEARCH PRIVATE LIMITED").toUpperCase())}</span></div>
        <div class="sig-mid">
          ${bp?.digitalAuthNote ? `<span class="auth-pill">✓ ${escapeHtml(bp.digitalAuthNote)}</span>` : ""}
          ${sigSrc ? `<img src="${escapeHtml(sigSrc)}" class="sig-img" />` : ""}
          ${stampSrc ? `<img src="${escapeHtml(stampSrc)}" class="stamp-img" />` : ""}
        </div>
        <div class="sig-line">
          <div class="sig-name">${escapeHtml(bp?.authorizedSignatory || "Authorized Signatory")}</div>
          <div class="sig-sub">${escapeHtml(bp?.authorizedSignatoryTitle || `${mainTitle} • ${q.branch?.name || "HQ"}`)}</div>
        </div>
      </div>
    </div>

    <div class="decl-bar avoid-break">
      <b>Statutory Declaration:</b> We declare that this quotation reflects the true estimated scope and commercial value of the services described. ${fullProfileAddr ? `Corporate Office: ${escapeHtml(fullProfileAddr)}.` : ""}
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(q.docType)} - ${escapeHtml(q.quotationNo)}</title>
<style>
  @page { size: A4 portrait; margin: 9mm 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #fff; font-size: 10.5px; line-height: 1.42; }
  .mono { font-variant-numeric: tabular-nums; }
  .bold { font-weight: 700; }
  .right { text-align: right; }
  .center { text-align: center; }
  .muted { color: #64748b; }
  .muted-sm { color: #64748b; font-size: 8.8px; }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }

  /* Master layout table so Company Header & Footer repeat on EVERY page */
  .doc-shell { width: 100%; border-collapse: collapse; }
  .doc-shell > thead { display: table-header-group; }
  .doc-shell > tfoot { display: table-footer-group; }
  .doc-shell > thead > tr > td { padding-bottom: 8px; }
  .doc-shell > tfoot > tr > td { padding-top: 8px; }
  /* Block flow (NOT flex) inside table cell so Chromium paginates across A4 pages without empty bottom gaps */
  .flow-body { display: block; }
  .flow-body > * { margin-bottom: 9px; }
  .flow-body > *:last-child { margin-bottom: 0; }

  /* Executive Company Header (repeats on every page) */
  .hdr-wrap { border-bottom: 2px solid ${escapeHtml(theme.primaryHex)}; padding-bottom: 7px; }
  .hdr { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .logo-box { width: 68px; height: 68px; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; align-items: center; justify-content: center; padding: 5px; flex-shrink: 0; background: #fff; }
  .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .brand-mid { flex: 1; text-align: center; }
  .brand-title { font-size: 20px; font-weight: 900; letter-spacing: 0.1em; color: #0f172a; line-height: 1.08; display: inline-flex; align-items: flex-start; gap: 3px; }
  .tm { font-size: 8px; font-weight: 800; border: 1px solid #0f172a; border-radius: 99px; padding: 0 3px; letter-spacing: 0; }
  .brand-sub { font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; color: #334155; text-transform: uppercase; margin-top: 2px; }
  .cert-pill { display: inline-block; margin-top: 3px; padding: 1.5px 8px; border-radius: 99px; border: 1px solid ${escapeHtml(theme.badgeAccentHex)}; background: #fffbeb; color: #92400e; font-size: 8px; font-weight: 800; }
  .reg-line { font-size: 8.5px; color: #475569; margin-top: 2px; }

  .inv-pill { width: 206px; background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 8px; padding: 8px 11px; flex-shrink: 0; }
  .inv-pill-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px; }
  .inv-pill-title { font-size: 8.2px; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; }
  .status-badge { background: #fff; color: ${escapeHtml(theme.primaryHex)}; font-size: 7.5px; font-weight: 900; padding: 1.5px 6px; border-radius: 3px; }
  .inv-no { font-size: 11.5px; font-weight: 900; margin-bottom: 3px; }
  .inv-dates { border-top: 1px solid rgba(255,255,255,0.28); padding-top: 3px; font-size: 8.4px; display: grid; grid-template-columns: 56px 1fr; gap: 1.5px; }

  .contact-bar { margin-top: 5px; padding-top: 4px; border-top: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 8.5px; color: #475569; }
  .branch-strip { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid ${escapeHtml(theme.primaryHex)}; border-radius: 6px; padding: 5px 10px; display: flex; justify-content: space-between; align-items: center; font-size: 8.8px; }
  .branch-left { display: flex; align-items: center; gap: 7px; }
  .branch-mini-logo { width: 18px; height: 18px; object-fit: contain; background: #fff; border: 1px solid #cbd5e1; border-radius: 3px; padding: 1px; }
  .branch-code { background: #e2e8f0; color: #1e293b; padding: 1px 5px; border-radius: 3px; font-weight: 800; font-size: 8px; }
  .branch-loc { background: #fff; border: 1px solid #cbd5e1; color: #334155; padding: 1.5px 7px; border-radius: 99px; font-weight: 700; font-size: 8.2px; }

  /* Clean Executive Cards */
  .box-card { border: 1px solid #cbd5e1; border-radius: 7px; padding: 9px 12px; background: #fff; }
  .box-head { display: flex; justify-content: space-between; align-items: center; font-size: 8.6px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; letter-spacing: 0.04em; margin-bottom: 5px; padding-bottom: 4px; border-bottom: 1px solid #f1f5f9; }
  .pill-tag { background: ${escapeHtml(theme.softBgHex)}; border: 1px solid ${escapeHtml(theme.borderTintHex)}; color: ${escapeHtml(theme.primaryHex)}; font-size: 7.8px; font-weight: 800; padding: 1.5px 7px; border-radius: 99px; }
  .two-col-tight { display: grid; grid-template-columns: 1.25fr 1fr; gap: 12px; align-items: start; }
  .lbl-sm { font-size: 7.8px; font-weight: 800; color: #64748b; text-transform: uppercase; }
  .client-name { font-size: 13.5px; font-weight: 900; color: #0f172a; margin: 2px 0 3px; line-height: 1.18; }
  .meta-line { display: flex; flex-wrap: wrap; gap: 10px; font-size: 8.9px; color: #334155; }
  .proj-title { font-size: 12px; font-weight: 900; color: #0f172a; margin-bottom: 6px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .kpi-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px; text-align: center; }
  .kpi-highlight { background: ${escapeHtml(theme.softBgHex)}; border-color: ${escapeHtml(theme.borderTintHex)}; }
  .kpi-lbl { font-size: 7.5px; font-weight: 800; color: #64748b; text-transform: uppercase; }
  .kpi-val { font-size: 10.8px; font-weight: 900; color: #0f172a; margin-top: 2px; }

  /* Section I Table */
  .sec-wrap { border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; }
  .sec-bar { background: #0f172a; color: #fff; padding: 6px 11px; display: flex; justify-content: space-between; align-items: center; font-size: 9.2px; font-weight: 900; letter-spacing: 0.04em; }
  .sec-sub { font-size: 8.2px; font-weight: 600; opacity: 0.85; }
  .data-tbl { width: 100%; border-collapse: collapse; }
  .data-tbl thead th { background: #f1f5f9; color: #334155; font-size: 8.2px; text-transform: uppercase; padding: 6px 8px; font-weight: 800; border-bottom: 1px solid #cbd5e1; }
  .data-tbl tbody td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 9.8px; }
  .tfoot-row td { background: ${escapeHtml(theme.softBgHex)}; color: ${escapeHtml(theme.primaryHex)}; font-weight: 900; font-size: 9.4px; padding: 6.5px 9px; border-top: 1.5px solid ${escapeHtml(theme.borderTintHex)}; }

  /* Section II Modules */
  .mod-stack { display: block; }
  .mod-stack > .mod-card { margin-bottom: 7px; }
  .mod-stack > .mod-card:last-child { margin-bottom: 0; }
  .mod-card { border: 1px solid #cbd5e1; border-radius: 7px; padding: 8px 11px; background: #fff; }
  .mod-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4.5px; }
  .mod-left { display: flex; align-items: center; gap: 7px; }
  .mod-badge { background: #0f172a; color: #fff; font-size: 7.8px; font-weight: 900; padding: 2px 6.5px; border-radius: 4px; }
  .mod-title { font-size: 10.6px; font-weight: 900; color: #0f172a; }
  .mod-tags { display: flex; gap: 5px; flex-shrink: 0; }
  .mod-tag { background: #f1f5f9; border: 1px solid #cbd5e1; color: #334155; font-size: 7.6px; font-weight: 800; padding: 1.5px 6.5px; border-radius: 4px; }
  .mod-inner { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 6px 9px; }
  .mod-bullets { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 14px; margin-left: 14px; font-size: 8.9px; color: #334155; }
  .mod-desc { font-size: 9.1px; color: #334155; line-height: 1.42; }

  /* Clean Neutral Info Cards */
  .two-col-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
  .info-card { border-radius: 7px; padding: 8px 11px; border: 1px solid #cbd5e1; background: #f8fafc; }
  .card-neutral { background: #f8fafc; border-color: #cbd5e1; }
  .info-head { font-size: 8.6px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
  .info-list { margin-left: 14px; font-size: 8.9px; color: #1e293b; line-height: 1.45; }
  .kv-row { display: flex; justify-content: space-between; font-size: 9.2px; color: #1e293b; margin-bottom: 3px; }

  .grand-banner { background: ${escapeHtml(theme.softBgHex)}; border: 1.5px solid ${escapeHtml(theme.borderTintHex)}; border-radius: 7px; padding: 9px 13px; display: flex; justify-content: space-between; align-items: center; }
  .gb-lbl { font-size: 8px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; text-transform: uppercase; }
  .gb-words { font-size: 10.8px; font-weight: 900; color: #0f172a; margin-top: 2px; }
  .gb-val { font-size: 16.5px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; }

  .bank-card { border: 1px solid #cbd5e1; background: #fff; border-radius: 7px; padding: 9px 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .bank-left { flex: 1; }
  .bank-grid { display: grid; grid-template-columns: 112px 1fr; gap: 2.5px 9px; font-size: 9.2px; color: #0f172a; }
  .bk-lbl { color: #64748b; }
  .qr-wrap { background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 5px; text-align: center; flex-shrink: 0; }
  .qr-wrap img { width: 58px; height: 58px; display: block; object-fit: contain; }
  .qr-cap { font-size: 7.2px; font-weight: 900; color: #475569; margin-top: 2px; }

  .terms-card { border: 1px solid #cbd5e1; border-radius: 7px; padding: 9px 12px; background: #fff; }
  .terms-head { display: flex; justify-content: space-between; font-size: 8.8px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; margin-bottom: 4px; }
  .terms-body { font-size: 9px; color: #334155; line-height: 1.48; }

  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .sig-box { border: 1px solid #cbd5e1; border-radius: 7px; padding: 8px 12px; display: flex; flex-direction: column; justify-content: space-between; min-height: 90px; background: #fff; }
  .sig-top-row { display: flex; justify-content: space-between; font-size: 8px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
  .sig-space { height: 28px; }
  .sig-mid { display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 36px; }
  .auth-pill { font-size: 7.8px; font-weight: 900; color: #047857; }
  .sig-img { max-height: 28px; max-width: 112px; object-fit: contain; }
  .stamp-img { width: 42px; height: 42px; object-fit: contain; }
  .sig-line { border-top: 1px solid #334155; padding-top: 4px; text-align: center; }
  .sig-name { font-size: 9.2px; font-weight: 900; color: #0f172a; }
  .sig-sub { font-size: 7.8px; color: #64748b; }

  .decl-bar { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 5px 10px; font-size: 8.2px; color: #475569; }
  .footer-bar { background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 6px; padding: 5.5px 11px; display: flex; justify-content: space-between; align-items: center; font-size: 8.5px; font-weight: 700; }
</style>
</head>
<body>
<table class="doc-shell">
  <thead>
    <tr><td>${renderCompanyHeader()}</td></tr>
  </thead>
  <tfoot>
    <tr><td>${renderCompanyFooter()}</td></tr>
  </tfoot>
  <tbody>
    <tr>
      <td>
        <div class="flow-body">
          ${branchStripHtml}
          ${clientProfileHtml}
          ${commercialTableHtml}
          ${provideNeedHtml}
          ${modulesHtml}
          ${commercialClosingHtml}
        </div>
      </td>
    </tr>
  </tbody>
</table>
</body>
</html>`;
}

export function buildQuotationPrintHtmlFromRaw(q: {
  id: string;
  docType: "QUOTATION" | "ESTIMATE";
  billingType: "GST" | "NON_GST";
  quotationNo: string;
  validUntil: string;
  status: string;
  grandTotal: number | string;
  verifyUrl?: string;
  qrDataUrl?: string;
  createdAt?: string;
  subtotal?: number | string;
  discountAmount?: number | string;
  taxAmount?: number | string;
  taxTotal?: number | string;
  termsNotes?: string | null;
  branch?: InvoiceRecord["branch"];
  subBranch?: InvoiceRecord["subBranch"];
  billingProfile?: (Partial<BillingProfileFull> & {
    gstThemeConfigJson?: Partial<BillingModeThemeConfig> | null;
    nonGstThemeConfigJson?: Partial<BillingModeThemeConfig> | null;
  }) | null;
  proposalMetaJson?: QuotationProposalMeta | null;
  client?: { companyName: string; primaryContact?: string | null; designation?: string | null; phone?: string | null; email?: string | null; billingAddress?: string | null; city?: string | null; state?: string | null; pincode?: string | null; gstin?: string | null } | null;
  lead?: { businessName: string; primaryContact?: string | null; phone?: string | null; email?: string | null; address?: string | null; city?: string | null; state?: string | null; pincode?: string | null; gstin?: string | null } | null;
  items?: Array<{ id: string; description: string; durationCycles: number; unitPrice: number | string; setupFee?: number | string; gstRate?: number | string; lineTotal: number | string }>;
}): { model: QuotationPrintModel; theme: BillingModeThemeConfig; html: string } {
  const isGst = q.billingType === "GST";
  const baseTheme = resolveBillingThemeConfig(
    isGst,
    isGst ? q.billingProfile?.gstThemeConfigJson : q.billingProfile?.nonGstThemeConfigJson
  );
  const meta = q.proposalMetaJson || {};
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
    : q.client
      ? {
          companyName: q.client.companyName,
          primaryContact: q.client.primaryContact,
          designation: q.client.designation,
          phone: q.client.phone,
          email: q.client.email,
          address: [q.client.billingAddress, q.client.city, q.client.state, q.client.pincode].filter(Boolean).join(", "),
          gstin: q.client.gstin,
        }
      : q.lead
        ? {
            companyName: q.lead.businessName,
            primaryContact: q.lead.primaryContact,
            phone: q.lead.phone,
            email: q.lead.email,
            address: [q.lead.address, q.lead.city, q.lead.state, q.lead.pincode].filter(Boolean).join(", "),
            gstin: q.lead.gstin,
          }
        : { companyName: "Valued Client" };

  const model: QuotationPrintModel = {
    id: q.id,
    docType: q.docType,
    billingType: q.billingType,
    quotationNo: q.quotationNo,
    createdAt: q.createdAt || new Date().toISOString(),
    validUntil: q.validUntil,
    status: q.status,
    subtotal: Number(q.subtotal ?? q.grandTotal),
    discountAmount: Number(q.discountAmount ?? 0),
    taxAmount: Number(q.taxAmount ?? q.taxTotal ?? 0),
    grandTotal: Number(q.grandTotal),
    termsNotes: q.termsNotes || "",
    verifyUrl: q.verifyUrl,
    qrDataUrl: q.qrDataUrl,
    branch: q.branch ?? null,
    subBranch: q.subBranch ?? null,
    billingProfile: q.billingProfile ?? null,
    party,
    meta,
    items: (q.items ?? []).map((it, idx) => ({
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
            <Button variant="secondary" size="sm" onClick={() => downloadHtmlDocument(adapted.html, `${q.docType}-${q.quotationNo}`)}><Download size={13} /> Download</Button>
            <Button size="sm" onClick={() => printHtmlDocument(adapted.html, `${q.docType}-${q.quotationNo}`)}><Printer size={13} /> Print A4 / Save PDF</Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !adapted ? (
        <DocumentPreviewSkeleton />
      ) : (
        <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-md p-3 border border-border overflow-x-auto">
          <iframe
            title="Quotation Multi-Page Preview"
            srcDoc={adapted.html}
            className="w-full max-w-[820px] mx-auto block h-[72vh] rounded bg-white border border-slate-200 shadow-md"
          />
        </div>
      )}
    </AppPopup>
  );
}
