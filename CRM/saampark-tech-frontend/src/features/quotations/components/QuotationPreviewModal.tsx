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
          <span class="inv-pill-title">COMMERCIAL<br/>${escapeHtml(q.docType)}</span>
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
    ${
      q.branch
        ? `<div class="branch-strip">
            <div class="branch-left">
              ${logoSrc ? `<img src="${escapeHtml(logoSrc)}" class="branch-mini-logo" />` : ""}
              <div>
                <b style="color:#1d4ed8;">BRANCH:</b> <b>${escapeHtml(q.branch.name)}</b> <span class="branch-code mono">[${escapeHtml(q.branch.branchCode)}]</span>${q.subBranch ? ` <span class="branch-code mono">${escapeHtml(q.subBranch.name)} [${escapeHtml(q.subBranch.subBranchCode)}]</span>` : ""}
                ${q.branch.phone || q.branch.email ? `<span class="muted-sm"> &nbsp;• ${q.branch.phone ? `Tel: ${escapeHtml(q.branch.phone)}` : ""}${q.branch.email ? ` • ${escapeHtml(q.branch.email)}` : ""}</span>` : ""}
              </div>
            </div>
            ${branchLoc ? `<div class="branch-loc">${escapeHtml(branchLoc)}</div>` : ""}
          </div>`
        : ""
    }
  `;

  const renderRunningHeader = (pillText: string) => `
    <div class="run-hdr">
      <div class="run-brand">${escapeHtml(mainTitle)} ${escapeHtml(subTitle)}</div>
      <div class="run-ref mono">REF: ${escapeHtml(q.quotationNo)}</div>
      <div class="run-pill">${escapeHtml(pillText)}</div>
    </div>
  `;

  const renderFooter = (leftLabel: string, pageNo: number, totalPages: number) => `
    <div class="footer-bar">
      <span>${escapeHtml(leftLabel)}</span>
      <span>${bp?.supportPhone ? `Help-Line: ${escapeHtml(bp.supportPhone)} &nbsp;&nbsp;` : ""}<span class="page-tag">Page ${pageNo} of ${totalPages}</span></span>
    </div>
  `;

  // Page 1 holds up to 10 features cleanly in Section I; if <= 7 features, also pack Provide/Need on Page 1 to eliminate gaps
  const PAGE1_FEATURES = 10;
  const EXTRA_FEATURES_PER_PAGE = 14;
  const page1Items = q.items.slice(0, PAGE1_FEATURES);
  const extraFeaturePages: Array<typeof q.items> = [];
  for (let i = PAGE1_FEATURES; i < q.items.length; i += EXTRA_FEATURES_PER_PAGE) {
    extraFeaturePages.push(q.items.slice(i, i + EXTRA_FEATURES_PER_PAGE));
  }
  const showProvideNeedOnPage1 = q.items.length <= 7;

  // Section II packs up to 7 modules per page cleanly and balances chunks so no orphan 1-2 module page occurs
  const modulesList = (q.meta.modules ?? []).filter((m) => m.title.trim() || m.details.trim());
  const MAX_MODULES_PER_PAGE = 7;
  const modulePageCount = modulesList.length > 0 ? Math.ceil(modulesList.length / MAX_MODULES_PER_PAGE) : 0;
  const balancedPerPage = modulePageCount > 0 ? Math.ceil(modulesList.length / modulePageCount) : MAX_MODULES_PER_PAGE;
  const modulePages: Array<typeof modulesList> = [];
  for (let i = 0; i < modulesList.length; i += balancedPerPage) {
    modulePages.push(modulesList.slice(i, i + balancedPerPage));
  }

  const totalPages = 1 + extraFeaturePages.length + modulePages.length + 1;
  let currentPage = 0;

  const provideList = q.meta.thingsWeProvide ?? [];
  const needList = q.meta.thingsWeNeed ?? [];

  const provideNeedHtml = `
    <div class="two-col-eq">
      <div class="info-card card-green">
        <div class="info-head" style="color:#047857;">✓ THINGS WE WILL PROVIDE</div>
        ${provideList.length > 0 ? `<ul class="info-list">${provideList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<div class="muted-sm">Complete source code, deployment &amp; documentation as per scope.</div>`}
      </div>
      <div class="info-card card-amber">
        <div class="info-head" style="color:#b45309;">⚡ THINGS WE NEED FROM CLIENT</div>
        ${needList.length > 0 ? `<ul class="info-list">${needList.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` : `<div class="muted-sm">Third-party APIs, domain/hosting credentials &amp; brand assets by client.</div>`}
      </div>
    </div>
  `;

  const renderFeatureRows = (items: typeof q.items, startIndex: number) =>
    items
      .map(
        (it, idx) => `
        <tr>
          <td class="center mono muted">${String(startIndex + idx + 1).padStart(2, "0")}</td>
          <td>
            <div class="bold" style="font-size:9.3px;color:#0f172a;">${escapeHtml(it.description)}</div>
            ${it.details ? `<div class="muted" style="font-size:8px;margin-top:1px;">${escapeHtml(it.details)}</div>` : ""}
          </td>
          <td class="center mono">${it.durationCycles}</td>
          <td class="right mono">${formatInr(it.unitPrice + it.setupFee)}</td>
          ${isGst ? `<td class="center mono">${it.gstRate}%</td>` : ""}
          <td class="right mono bold" style="color:#0f172a;">${formatInr(it.lineTotal)}</td>
        </tr>
      `
      )
      .join("");

  // PAGE 1: Executive Header, Client Box, Project Profile + KPI Strip, Section I Roadmap & Commercial Summary (+ Provide/Need if <=7 items)
  currentPage++;
  const page1Html = `
    <div class="page page-break">
      <div class="content">
        ${renderHeader()}

        <div class="box-card">
          <div class="box-head">
            <span>PREPARED EXCLUSIVELY FOR CLIENT &amp; INSTITUTION</span>
            <span class="pill-green">${isGst ? "GST COMMERCIAL ENTITY" : "VERIFIED COMMERCIAL ENTITY"}</span>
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
              <div style="font-size:9.2px;font-weight:700;color:#0f172a;">${escapeHtml(q.party.address || "India")}</div>
              <div class="muted-sm">${isGst ? `GSTIN: <b class="mono">${escapeHtml(q.party.gstin || "Unregistered")}</b>` : "B2C / Non-GST Commercial Entity"}</div>
              ${q.meta.deadlineDate ? `<div class="muted-sm">Target Delivery: <b class="mono">${escapeHtml(formatDateIn(q.meta.deadlineDate))}</b></div>` : ""}
            </div>
          </div>
        </div>

        <div class="box-card">
          <div class="box-head">
            <span>PROJECT PROFILE &amp; EXECUTIVE SCOPE</span>
            <span class="pill-outline">CATEGORY: ${escapeHtml((q.meta.projectCategory || "SOFTWARE DEVELOPMENT").toUpperCase())}</span>
          </div>
          <div class="proj-title">${escapeHtml(q.meta.projectTitle || q.items[0]?.description || "Custom Software & Digital Transformation Suite")}</div>
          ${q.meta.executiveScope ? `<div class="muted-sm" style="margin-bottom:5px;line-height:1.35;">${escapeHtml(q.meta.executiveScope)}</div>` : ""}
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
              <div class="kpi-val">${q.items.length} Features${modulesList.length > 0 ? ` / ${modulesList.length} Mod` : ""}</div>
            </div>
            <div class="kpi-box kpi-highlight">
              <div class="kpi-lbl">TOTAL INVESTMENT</div>
              <div class="kpi-val mono" style="color:#047857;">${formatInr(q.grandTotal)}</div>
            </div>
          </div>
        </div>

        <div class="sec-wrap">
          <div class="sec-dark-bar">
            <span>SECTION I: PROJECT ROADMAP &amp; COMMERCIAL SUMMARY</span>
            <span class="sec-sub">All prices in INR (${isGst ? "GST Applicable" : "Non-GST Commercial"})</span>
          </div>
          <table>
            <thead>
              <tr>
                <th class="center" style="width:26px;">#</th>
                <th style="text-align:left;">FEATURE / DELIVERABLE &amp; FUNCTIONAL OVERVIEW</th>
                <th class="center" style="width:38px;">QTY</th>
                <th class="right" style="width:74px;">RATE + SETUP</th>
                ${isGst ? `<th class="center" style="width:38px;">GST</th>` : ""}
                <th class="right" style="width:78px;">VALUE (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${renderFeatureRows(page1Items, 0)}
            </tbody>
            ${
              extraFeaturePages.length === 0
                ? `<tfoot>
                    <tr class="tfoot-row">
                      <td colspan="${isGst ? 5 : 4}">TOTAL PROJECT INVESTMENT (${q.items.length} ITEM${q.items.length === 1 ? "" : "S"} — ${escapeHtml(amountInWordsInr(q.grandTotal).toUpperCase())})</td>
                      <td class="right mono">${formatInr(q.grandTotal)}</td>
                    </tr>
                  </tfoot>`
                : ""
            }
          </table>
        </div>

        ${showProvideNeedOnPage1 ? provideNeedHtml : ""}
      </div>
      ${renderFooter(`${mainTitle} • Commercial Quotation & Scope Proposal`, currentPage, totalPages)}
    </div>
  `;

  // Optional overflow feature pages (if >10 features)
  const extraFeaturePagesHtml = extraFeaturePages
    .map((chunk, idx) => {
      currentPage++;
      const startIdx = PAGE1_FEATURES + idx * EXTRA_FEATURES_PER_PAGE;
      const isLastFeaturePage = idx === extraFeaturePages.length - 1;
      return `
        <div class="page page-break">
          <div class="content">
            ${renderRunningHeader("SECTION I: COMMERCIAL SUMMARY (CONT.)")}
            <div class="sec-wrap">
              <div class="sec-dark-bar">
                <span>SECTION I: PROJECT ROADMAP &amp; COMMERCIAL SUMMARY (CONTINUED)</span>
                <span class="sec-sub">Items ${startIdx + 1} – ${startIdx + chunk.length}</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th class="center" style="width:26px;">#</th>
                    <th style="text-align:left;">FEATURE / DELIVERABLE &amp; FUNCTIONAL OVERVIEW</th>
                    <th class="center" style="width:38px;">QTY</th>
                    <th class="right" style="width:74px;">RATE + SETUP</th>
                    ${isGst ? `<th class="center" style="width:38px;">GST</th>` : ""}
                    <th class="right" style="width:78px;">VALUE (₹)</th>
                  </tr>
                </thead>
                <tbody>${renderFeatureRows(chunk, startIdx)}</tbody>
                ${
                  isLastFeaturePage
                    ? `<tfoot>
                        <tr class="tfoot-row">
                          <td colspan="${isGst ? 5 : 4}">TOTAL PROJECT INVESTMENT (${q.items.length} ITEMS — ${escapeHtml(amountInWordsInr(q.grandTotal).toUpperCase())})</td>
                          <td class="right mono">${formatInr(q.grandTotal)}</td>
                        </tr>
                      </tfoot>`
                    : ""
                }
              </table>
            </div>
          </div>
          ${renderFooter(`${mainTitle} • Commercial Quotation & Scope Proposal`, currentPage, totalPages)}
        </div>
      `;
    })
    .join("");

  // SECTION II: Detailed Module Specifications & Deliverables (balanced up to 7 per page)
  const modulePagesHtml = modulePages
    .map((chunk, mIdx) => {
      currentPage++;
      const startIdx = mIdx * balancedPerPage;
      const rangeLabel = `${String(startIdx + 1).padStart(2, "0")}–${String(startIdx + chunk.length).padStart(2, "0")}`;
      const cardsHtml = chunk
        .map((mod, idx) => {
          const num = String(startIdx + idx + 1).padStart(2, "0");
          const lines = (mod.details || "")
            .split(/\r?\n|;\s*/)
            .map((s) => s.trim())
            .filter(Boolean);
          const bulletsHtml =
            lines.length > 1
              ? `<ul class="mod-bullets">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`
              : `<div class="mod-desc">${escapeHtml(mod.details || "Included in project scope.")}</div>`;
          return `
            <div class="mod-card">
              <div class="mod-top">
                <div class="mod-left">
                  <span class="mod-badge">MODULE #${num}</span>
                  <span class="mod-title">${escapeHtml(mod.title || `Module ${num}`)}</span>
                </div>
                <div class="mod-tags">
                  ${mod.sprint ? `<span class="mod-tag-green">${escapeHtml(mod.sprint)}</span>` : `<span class="mod-tag-green">Included in Scope</span>`}
                  ${mod.sacCode ? `<span class="mod-tag-green" style="background:#f8fafc;border-color:#cbd5e1;color:#334155;">SAC: ${escapeHtml(mod.sacCode)}</span>` : ""}
                </div>
              </div>
              <div class="mod-inner">${bulletsHtml}</div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="page page-break">
          <div class="content">
            ${renderRunningHeader(`SECTION II: FUNCTIONAL SCOPE & DELIVERABLES (${rangeLabel})`)}
            <div class="sec-teal-bar">
              <span>SECTION II: DETAILED MODULE SPECIFICATIONS &amp; DELIVERABLES</span>
              <span class="sec-sub">Modules #${rangeLabel}</span>
            </div>
            <div class="mod-stack">${cardsHtml}</div>
          </div>
          ${renderFooter(`Technical Deliverable Architecture & Module Specifications (Part ${mIdx + 1} of ${modulePages.length})`, currentPage, totalPages)}
        </div>
      `;
    })
    .join("");

  // FINAL PAGE: Section III — Commercial Breakdown, Warranty, Banking, Terms & Sign-Off
  currentPage++;
  const finalPageHtml = `
    <div class="page">
      <div class="content">
        ${renderRunningHeader("SECTION III: DELIVERY, MILESTONES, BANKING & SIGN-OFF")}

        ${!showProvideNeedOnPage1 ? provideNeedHtml : ""}

        <div class="two-col-eq">
          <div class="info-card card-blue">
            <div class="info-head" style="color:#1d4ed8;">PAYMENT MILESTONE SCHEDULE</div>
            ${
              (q.meta.paymentMilestones ?? []).length > 0
                ? `<ul class="info-list">${(q.meta.paymentMilestones ?? []).map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
                : `<div class="kv-row"><span>Subtotal (Features &amp; Setup):</span><b class="mono">${formatInr(q.subtotal)}</b></div>
                   ${q.discountAmount > 0 ? `<div class="kv-row" style="color:#047857;"><span>Commercial Discount:</span><b class="mono">-${formatInr(q.discountAmount)}</b></div>` : ""}
                   ${isGst ? `<div class="kv-row"><span>CGST + SGST / IGST:</span><b class="mono">${formatInr(q.taxAmount)}</b></div>` : `<div class="kv-row"><span>Tax Mode:</span><b>Non-GST / Exempt (0%)</b></div>`}
                   <div class="kv-row"><span>Expected Delivery:</span><b>${escapeHtml(q.meta.expectedDays || "15 Working Days")}</b></div>`
            }
          </div>
          <div class="info-card card-purple">
            <div class="info-head" style="color:#6d28d9;">WARRANTY, TRAINING &amp; POST-LAUNCH SUPPORT</div>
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

        <div class="grand-banner">
          <div>
            <div class="gb-lbl">TOTAL QUOTATION VALUE IN WORDS</div>
            <div class="gb-words">${escapeHtml(amountInWordsInr(q.grandTotal))} (${isGst ? "Incl. GST" : "Non-GST Commercial"})</div>
          </div>
          <div style="text-align:right;">
            <div class="gb-lbl" style="text-align:right;">GRAND TOTAL</div>
            <div class="gb-val mono">${formatInr(q.grandTotal)}</div>
          </div>
        </div>

        <div class="bank-card">
          <div class="bank-left">
            <div class="info-head" style="color:#0369a1;margin-bottom:5px;">BENEFICIARY REMITTANCE &amp; BANKING DETAILS (NEFT / RTGS / IMPS / UPI)</div>
            <div class="bank-grid">
              ${bankName ? `<span class="bk-lbl">Bank Name:</span><b>${escapeHtml(bankName)}</b>` : ""}
              ${accountHolder ? `<span class="bk-lbl">Account Name:</span><b>${escapeHtml(accountHolder)}</b>` : ""}
              ${accountNumber ? `<span class="bk-lbl">Account Number:</span><b class="mono">${escapeHtml(accountNumber)}</b>` : ""}
              ${ifscCode ? `<span class="bk-lbl">IFSC Code:</span><b class="mono">${escapeHtml(ifscCode)}</b>` : ""}
              ${upiId ? `<span class="bk-lbl">UPI ID:</span><b style="color:#0369a1;">${escapeHtml(upiId)}</b>` : ""}
            </div>
          </div>
          ${payQrSrc ? `<div class="qr-wrap"><img src="${escapeHtml(payQrSrc)}" /><div class="qr-cap">SCAN TO REMIT</div></div>` : ""}
          ${q.qrDataUrl ? `<div class="qr-wrap"><img src="${escapeHtml(q.qrDataUrl)}" /><div class="qr-cap">VERIFY QUOTE</div></div>` : ""}
        </div>

        <div class="terms-card">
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
      </div>

      <div class="bottom-anchor">
        <div class="sig-grid">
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

        <div class="decl-bar">
          <b>Statutory Declaration:</b> We declare that this quotation reflects the true estimated scope and commercial value of the services described. ${fullProfileAddr ? `Corporate Office: ${escapeHtml(fullProfileAddr)}.` : ""}
        </div>
        ${renderFooter("Binding Commercial Quotation & Remittance Dossier", currentPage, totalPages)}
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
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #fff; font-size: 9.4px; line-height: 1.33; }
  .page { width: 100%; display: flex; flex-direction: column; height: 281mm; max-height: 281mm; overflow: hidden; justify-content: space-between; }
  .page-break { page-break-after: always; break-after: page; }
  .content { display: flex; flex-direction: column; gap: 6px; }
  .mono { font-variant-numeric: tabular-nums; }
  .bold { font-weight: 700; }
  .right { text-align: right; }
  .center { text-align: center; }
  .muted { color: #64748b; }
  .muted-sm { color: #64748b; font-size: 8.2px; }

  /* Header Page 1 (Signature Saampark Design) */
  .hdr { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .logo-box { width: 78px; height: 78px; margin-left: 8px; border: 1px solid #e2e8f0; border-radius: 10px; display: flex; align-items: center; justify-content: center; padding: 5px; flex-shrink: 0; }
  .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .brand-mid { flex: 1; text-align: center; }
  .brand-title { font-size: 20px; font-weight: 900; letter-spacing: 0.14em; color: #0f172a; line-height: 1.05; display: inline-flex; align-items: flex-start; gap: 3px; }
  .tm { font-size: 8px; font-weight: 800; border: 1px solid #0f172a; border-radius: 99px; padding: 0 3px; letter-spacing: 0; }
  .brand-sub { font-size: 9.8px; font-weight: 800; letter-spacing: 0.08em; color: #1e293b; text-transform: uppercase; margin-top: 2px; }
  .cert-pill { display: inline-block; margin-top: 2px; padding: 1.5px 8px; border-radius: 99px; border: 1.2px solid ${escapeHtml(theme.badgeAccentHex)}; background: #fffbeb; color: #92400e; font-size: 8px; font-weight: 800; }
  .reg-line { font-size: 8.2px; color: #475569; margin-top: 2px; }

  .inv-pill { width: 192px; background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 9px; padding: 7px 10px; flex-shrink: 0; }
  .inv-pill-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 3px; }
  .inv-pill-title { font-size: 8.5px; font-weight: 900; letter-spacing: 0.05em; line-height: 1.15; text-transform: uppercase; }
  .status-badge { background: #fff; color: ${escapeHtml(theme.primaryHex)}; font-size: 7.5px; font-weight: 900; padding: 1.5px 6px; border-radius: 4px; }
  .inv-no { font-size: 11px; font-weight: 900; margin-bottom: 3px; }
  .inv-dates { border-top: 1px solid rgba(255,255,255,0.25); padding-top: 3px; font-size: 8px; display: grid; grid-template-columns: 52px 1fr; gap: 1px; }

  .contact-bar { border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 3.5px 6px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font-size: 8.1px; color: #334155; }
  .branch-strip { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 4px 8px; display: flex; justify-content: space-between; align-items: center; font-size: 8.3px; }
  .branch-left { display: flex; align-items: center; gap: 6px; }
  .branch-mini-logo { width: 18px; height: 18px; object-fit: contain; background: #fff; border: 1px solid #bfdbfe; border-radius: 4px; padding: 1px; }
  .branch-code { background: #dbeafe; color: #1e40af; padding: 0.5px 4px; border-radius: 4px; font-weight: 800; font-size: 7.6px; }
  .branch-loc { background: #fff; border: 1px solid #bfdbfe; color: #1e40af; padding: 1px 6px; border-radius: 99px; font-weight: 700; font-size: 7.8px; }

  /* Running Header Pages 2+ */
  .run-hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; }
  .run-brand { font-size: 8.8px; font-weight: 900; color: #0f172a; letter-spacing: 0.03em; }
  .run-ref { font-size: 8.5px; color: #64748b; font-weight: 700; }
  .run-pill { border: 1px solid ${escapeHtml(theme.primaryHex)}; background: ${escapeHtml(theme.softBgHex)}; color: ${escapeHtml(theme.primaryHex)}; font-size: 7.8px; font-weight: 900; padding: 2px 8px; border-radius: 99px; }

  /* Page 1 Cards */
  .box-card { border: 1px solid #cbd5e1; border-radius: 7px; padding: 6.5px 10px; background: #fff; }
  .box-head { display: flex; justify-content: space-between; align-items: center; font-size: 8.2px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; letter-spacing: 0.04em; margin-bottom: 3.5px; }
  .pill-green { background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 7.3px; font-weight: 800; padding: 1px 6px; border-radius: 99px; }
  .pill-outline { background: #ecfdf5; border: 1px solid #6ee7b7; color: #047857; font-size: 7.3px; font-weight: 800; padding: 1px 6px; border-radius: 99px; }
  .two-col-tight { display: grid; grid-template-columns: 1.25fr 1fr; gap: 10px; align-items: start; }
  .lbl-sm { font-size: 7.4px; font-weight: 800; color: #64748b; text-transform: uppercase; }
  .client-name { font-size: 12px; font-weight: 900; color: #0f172a; margin: 1px 0 2px; line-height: 1.15; }
  .meta-line { display: flex; flex-wrap: wrap; gap: 9px; font-size: 8.3px; color: #334155; }
  .proj-title { font-size: 11px; font-weight: 900; color: #0f172a; margin-bottom: 5px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .kpi-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 4px 7px; text-align: center; }
  .kpi-highlight { background: #ecfdf5; border-color: #a7f3d0; }
  .kpi-lbl { font-size: 7px; font-weight: 800; color: #64748b; text-transform: uppercase; }
  .kpi-val { font-size: 10px; font-weight: 900; color: #0f172a; margin-top: 1px; }

  /* Section I Table */
  .sec-wrap { border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; }
  .sec-dark-bar { background: #0f172a; color: #fff; padding: 5px 9px; display: flex; justify-content: space-between; align-items: center; font-size: 8.8px; font-weight: 900; letter-spacing: 0.04em; }
  .sec-teal-bar { background: ${escapeHtml(theme.primaryHex)}; color: #fff; padding: 5.5px 10px; border-radius: 7px; display: flex; justify-content: space-between; align-items: center; font-size: 8.8px; font-weight: 900; letter-spacing: 0.04em; }
  .sec-sub { font-size: 7.8px; font-weight: 600; opacity: 0.85; }
  table { width: 100%; border-collapse: collapse; }
  .sec-wrap thead th { background: #f1f5f9; color: #334155; font-size: 7.6px; text-transform: uppercase; padding: 4.5px 7px; font-weight: 800; border-bottom: 1px solid #cbd5e1; }
  .sec-wrap tbody td { padding: 3.8px 7px; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 8.8px; }
  .tfoot-row td { background: #ecfdf5; color: #047857; font-weight: 900; font-size: 8.8px; padding: 5px 8px; border-top: 1.5px solid #a7f3d0; }

  /* Section II Modules (up to 7 per page) */
  .mod-stack { display: flex; flex-direction: column; gap: 5.5px; }
  .mod-card { border: 1px solid #cbd5e1; border-radius: 7px; padding: 6px 9px; background: #fff; }
  .mod-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 3.5px; }
  .mod-left { display: flex; align-items: center; gap: 7px; }
  .mod-badge { background: #0f172a; color: #fff; font-size: 7.5px; font-weight: 900; padding: 1.5px 6px; border-radius: 4px; }
  .mod-title { font-size: 10px; font-weight: 900; color: #0f172a; }
  .mod-tags { display: flex; gap: 5px; flex-shrink: 0; }
  .mod-tag-green { background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 7.2px; font-weight: 800; padding: 1px 6px; border-radius: 4px; }
  .mod-inner { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 5px 8px; }
  .mod-bullets { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5px 12px; margin-left: 12px; font-size: 8.3px; color: #334155; }
  .mod-desc { font-size: 8.5px; color: #334155; line-height: 1.38; }

  /* Section III & Provide/Need Cards */
  .two-col-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .info-card { border-radius: 7px; padding: 7px 9px; border: 1px solid #cbd5e1; }
  .card-green { background: #ecfdf5; border-color: #a7f3d0; }
  .card-amber { background: #fffbeb; border-color: #fde68a; }
  .card-blue { background: #eff6ff; border-color: #bfdbfe; }
  .card-purple { background: #f5f3ff; border-color: #ddd6fe; }
  .info-head { font-size: 8px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 3.5px; }
  .info-list { margin-left: 13px; font-size: 8.2px; color: #1e293b; line-height: 1.36; }
  .kv-row { display: flex; justify-content: space-between; font-size: 8.6px; color: #1e293b; margin-bottom: 2.5px; }

  .grand-banner { background: #ecfdf5; border: 1.5px solid #6ee7b7; border-radius: 8px; padding: 9px 12px; display: flex; justify-content: space-between; align-items: center; }
  .gb-lbl { font-size: 7.8px; font-weight: 900; color: #047857; text-transform: uppercase; }
  .gb-words { font-size: 10.5px; font-weight: 900; color: #0f172a; margin-top: 1px; }
  .gb-val { font-size: 16px; font-weight: 900; color: #047857; }

  .bank-card { border: 1px solid #bae6fd; background: #f8fafc; border-radius: 8px; padding: 9px 11px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .bank-left { flex: 1; }
  .bank-grid { display: grid; grid-template-columns: 110px 1fr; gap: 2.5px 8px; font-size: 8.8px; color: #0f172a; }
  .bk-lbl { color: #64748b; }
  .qr-wrap { background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; text-align: center; flex-shrink: 0; }
  .qr-wrap img { width: 58px; height: 58px; display: block; object-fit: contain; }
  .qr-cap { font-size: 7px; font-weight: 900; color: #475569; margin-top: 2px; }

  .terms-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 11px; background: #fff; }
  .terms-head { display: flex; justify-content: space-between; font-size: 8.5px; font-weight: 900; color: ${escapeHtml(theme.primaryHex)}; margin-bottom: 4px; }
  .terms-body { font-size: 8.7px; color: #334155; line-height: 1.45; }

  .bottom-anchor { display: flex; flex-direction: column; gap: 7px; margin-top: auto; }
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .sig-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; justify-content: space-between; min-height: 88px; }
  .sig-top-row { display: flex; justify-content: space-between; font-size: 7.8px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
  .sig-space { height: 30px; }
  .sig-mid { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 38px; }
  .auth-pill { font-size: 7.5px; font-weight: 900; color: #047857; }
  .sig-img { max-height: 28px; max-width: 110px; object-fit: contain; }
  .stamp-img { width: 44px; height: 44px; object-fit: contain; }
  .sig-line { border-top: 1px solid #334155; padding-top: 3px; text-align: center; }
  .sig-name { font-size: 8.8px; font-weight: 900; color: #0f172a; }
  .sig-sub { font-size: 7.6px; color: #64748b; }

  .decl-bar { background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 4.5px 9px; font-size: 7.8px; color: #78350f; }
  .footer-bar { background: ${escapeHtml(theme.primaryHex)}; color: #fff; border-radius: 6px; padding: 4.5px 10px; display: flex; justify-content: space-between; align-items: center; font-size: 8.2px; font-weight: 700; }
  .page-tag { background: rgba(255,255,255,0.18); padding: 1px 6px; border-radius: 4px; }
</style>
</head>
<body>
${page1Html}
${extraFeaturePagesHtml}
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
