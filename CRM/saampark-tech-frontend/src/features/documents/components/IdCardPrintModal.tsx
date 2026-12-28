"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, Pencil, Printer } from "lucide-react";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { downloadHtmlDocument, escapeHtml, printHtmlDocument } from "@/common/utility/printHtml";
import { AppPopup } from "@/common/components/AppPopup";
import { DocumentPreviewSkeleton } from "@/common/components/Skeleton";
import { Button } from "@/common/components/ui/button";
import { IdCardBackVisual, IdCardFrontVisual, type IdCardRenderData } from "./IdCardVisual";

interface CustomField {
  label: string;
  value: string;
  side: "FRONT" | "BACK";
}

interface IdCardDetail {
  id: string;
  cardNumber: string;
  versionNo: number;
  designationLabel: string;
  departmentLabel: string | null;
  holderPhotoUrl: string | null;
  bloodGroup: string | null;
  emergencyPhone: string | null;
  issuedDate: string;
  validUntil: string | null;
  status: string;
  publicVerifyToken: string;
  employee: {
    employeeCode: string;
    employmentType: string;
    kycStatus?: string | null;
    user: { fullName: string; email: string; phone: string | null; avatarUrl: string | null };
    branch: { name: string; branchCode: string; city: string; state: string; phone: string | null };
  };
  issuerBrand: {
    companyName: string;
    accentColorHex: string;
    logoUrl: string | null;
    signatureImageUrl: string | null;
    authorizedSignatory: string;
    supportPhone: string | null;
    websiteUrl: string | null;
    addressLine: string | null;
  };
  designTemplate?: {
    id: string;
    cardOrientation: "VERTICAL" | "HORIZONTAL";
    accentColorHex: string;
    authorizedSignatory?: string | null;
    signatureImageUrl?: string | null;
    emergencyHelpline?: string | null;
    frontThemeJson?: Record<string, unknown> | null;
    backThemeJson?: Record<string, unknown> | null;
  } | null;
  verifyUrl: string;
  qrDataUrl: string;
}

function resolveCardTheme(card: IdCardDetail) {
  const ft = (card.designTemplate?.frontThemeJson ?? {}) as Record<string, unknown>;
  const bt = (card.designTemplate?.backThemeJson ?? {}) as Record<string, unknown>;
  const customFields = Array.isArray(bt.customFields) ? (bt.customFields as CustomField[]) : [];

  return {
    isHorizontal: card.designTemplate?.cardOrientation === "HORIZONTAL",
    accent: card.designTemplate?.accentColorHex || card.issuerBrand.accentColorHex || "#0B1B36",
    headerTitle:
      typeof ft.headerTitle === "string" && ft.headerTitle
        ? ft.headerTitle
        : card.issuerBrand.companyName || "Saampark Technology & Research Private Limited",
    headerSubtitle: typeof ft.headerSubtitle === "string" ? ft.headerSubtitle : "TECHNOLOGY & RESEARCH PRIVATE LIMITED",
    footerNote: typeof ft.footerNote === "string" ? ft.footerNote : "",
    logoUrl:
      typeof ft.customLogoUrl === "string" && ft.customLogoUrl
        ? ft.customLogoUrl
        : card.issuerBrand.logoUrl || "",
    signatureImageUrl:
      (typeof card.designTemplate?.signatureImageUrl === "string" && card.designTemplate.signatureImageUrl)
        ? card.designTemplate.signatureImageUrl
        : typeof ft.signatureImageUrl === "string" && ft.signatureImageUrl
          ? ft.signatureImageUrl
          : card.issuerBrand.signatureImageUrl || "",
    authorizedSignatory:
      (typeof card.designTemplate?.authorizedSignatory === "string" && card.designTemplate.authorizedSignatory)
        ? card.designTemplate.authorizedSignatory
        : typeof ft.authorizedSignatory === "string" && ft.authorizedSignatory
          ? ft.authorizedSignatory
          : card.issuerBrand.authorizedSignatory || "",
    showBloodGroup: typeof ft.showBloodGroup === "boolean" ? ft.showBloodGroup : true,
    showDepartment: typeof ft.showDepartment === "boolean" ? ft.showDepartment : true,
    showValidUntil: typeof ft.showValidUntil === "boolean" ? ft.showValidUntil : true,
    showQrCode: typeof bt.showQrCode === "boolean" ? bt.showQrCode : true,
    backInstructions: typeof bt.backInstructions === "string" ? bt.backInstructions : "",
    backAddress:
      typeof bt.backAddress === "string" && bt.backAddress
        ? bt.backAddress
        : card.issuerBrand.addressLine || `${card.employee.branch.name}, ${card.employee.branch.city}`,
    emergencyHelpline:
      (typeof card.designTemplate?.emergencyHelpline === "string" && card.designTemplate.emergencyHelpline)
        ? card.designTemplate.emergencyHelpline
        : typeof bt.emergencyHelpline === "string" && bt.emergencyHelpline
          ? bt.emergencyHelpline
          : card.issuerBrand.supportPhone || card.employee.branch.phone || "+91 78118 64966",
    frontCustom: customFields.filter((f) => f.side === "FRONT" && (f.label || f.value)),
    backCustom: customFields.filter((f) => f.side === "BACK" && (f.label || f.value)),
  };
}

function toRenderData(card: IdCardDetail): IdCardRenderData {
  const t = resolveCardTheme(card);
  return {
    cardNumber: card.cardNumber,
    fullName: card.employee.user.fullName,
    employeeCode: card.employee.employeeCode,
    designationLabel: card.designationLabel,
    departmentLabel: card.departmentLabel,
    bloodGroup: card.bloodGroup,
    phone: card.emergencyPhone || card.employee.user.phone || card.issuerBrand.supportPhone || "—",
    validUntil: card.validUntil,
    photoUrl: card.holderPhotoUrl || card.employee.user.avatarUrl,
    qrDataUrl: card.qrDataUrl,
    branchName: card.employee.branch.name,
    websiteUrl: card.issuerBrand.websiteUrl,
    email: "info@saamparktechnology.com",
    isKycVerified: card.employee.kycStatus === "VERIFIED",
    cardOrientation: t.isHorizontal ? "HORIZONTAL" : "VERTICAL",
    accentColorHex: t.accent,
    headerTitle: t.headerTitle,
    headerSubtitle: t.headerSubtitle,
    footerNote: t.footerNote,
    customLogoUrl: t.logoUrl,
    authorizedSignatory: t.authorizedSignatory,
    signatureImageUrl: t.signatureImageUrl,
    emergencyHelpline: t.emergencyHelpline,
    backInstructions: t.backInstructions,
    backAddress: t.backAddress,
    showBloodGroup: t.showBloodGroup,
    showDepartment: t.showDepartment,
    showValidUntil: t.showValidUntil,
    showQrCode: t.showQrCode,
    customFields: [...t.frontCustom, ...t.backCustom],
  };
}

function formatPrintDate(val?: string | null): string {
  if (!val) return "";
  const s = String(val).slice(0, 10);
  const p = s.split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0].slice(-2)}` : s;
}

export function buildIdCardPrintHtml(card: IdCardDetail): string {
  const t = resolveCardTheme(card);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const frontBgUrl = `${origin}/idcard/front_template_web.png`;
  const logoSrc = t.logoUrl ? resolveUploadUrl(t.logoUrl) : `${origin}/saampark-logo.png`;
  const sigSrc = t.signatureImageUrl ? resolveUploadUrl(t.signatureImageUrl) : "";
  const photoSrc =
    card.holderPhotoUrl || card.employee.user.avatarUrl
      ? resolveUploadUrl(card.holderPhotoUrl || card.employee.user.avatarUrl!)
      : "";
  const initials = card.employee.user.fullName.slice(0, 2).toUpperCase();
  const phone = card.emergencyPhone || card.employee.user.phone || card.issuerBrand.supportPhone || "—";
  const website = card.issuerBrand.websiteUrl || "www.saamparktechnology.com";
  const email = "info@saamparktechnology.com";
  const dept = t.showDepartment && card.departmentLabel ? card.departmentLabel : "";
  const blood = t.showBloodGroup && card.bloodGroup ? card.bloodGroup : "";
  const valid = t.showValidUntil && card.validUntil ? formatPrintDate(card.validUntil) : "";
  const isDefaultNavy = t.accent.toLowerCase() === "#0f2347" || t.accent.toLowerCase() === "#0b1b36";
  const pillBg = isDefaultNavy ? "#059669" : t.accent;
  const kycTickSvg = card.employee.kycStatus === "VERIFIED"
    ? `<svg viewBox="0 0 24 24" style="width:2.8mm;height:2.8mm;vertical-align:middle;margin-left:0.8mm;flex-shrink:0;"><path fill="#10b981" stroke="#10b981" stroke-width="1.5" stroke-linejoin="round" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="m9 12 2 2 4-4"/></svg>`
    : "";

  if (t.isHorizontal) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Employee ID Card - ${escapeHtml(card.cardNumber)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; color: #0B1B36; }
  .wrap { display: flex; flex-direction: column; gap: 10mm; align-items: center; padding-top: 8mm; }
  .card { width: 92mm; height: 58mm; border-radius: 4mm; overflow: hidden; border: 1px solid #d4d4d8; background: #fff; box-shadow: 0 4px 16px rgba(11,27,54,0.12); display: flex; flex-direction: column; justify-content: space-between; position: relative; }
  .h-bar { height: 1.2mm; background: linear-gradient(90deg, #07172E, #0ea5e9, #10b981); }
  .h-top { padding: 1.6mm 3.5mm 1mm; display: flex; align-items: center; justify-content: space-between; }
  .h-body { flex: 1; padding: 1mm 3.5mm; display: flex; align-items: center; gap: 3mm; }
  .h-left { width: 30%; display: flex; flex-direction: column; align-items: center; text-align: center; }
  .h-photo { width: 17mm; height: 17mm; border-radius: 999px; border: 1.5px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.2); overflow: hidden; background: #fff; }
  .h-photo img { width: 100%; height: 100%; object-fit: cover; }
  .h-pill { margin-top: 0.8mm; padding: 0.5mm 2mm; border-radius: 999px; background: ${escapeHtml(pillBg)}; color: #fff; font-size: 4.5pt; font-weight: 800; text-transform: uppercase; }
  .h-rows { flex: 1; display: flex; flex-direction: column; gap: 0.9mm; font-size: 5pt; }
  .h-row { display: flex; align-items: center; gap: 1.2mm; }
  .h-ico { width: 2.6mm; height: 2.6mm; color: #475569; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .h-lbl { width: 12mm; font-weight: 700; flex-shrink: 0; }
  .h-foot { background: linear-gradient(90deg, #07172E 0%, #0B1B36 65%, #059669 100%); color: #fff; padding: 1.1mm 3.5mm; font-size: 4.6pt; font-weight: 700; text-transform: uppercase; display: flex; justify-content: space-between; }
  .b-mid { flex: 1; padding: 1.2mm 3.5mm; display: flex; gap: 3mm; }
  .b-guide { flex: 1; background: #F3F7FA; border: 0.5px solid #e4e4e7; border-radius: 0 1.8mm 1.8mm 1.8mm; padding: 1.5mm; font-size: 4.8pt; line-height: 1.32; }
  .b-side { width: 22mm; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; text-align: center; }
  .b-foot { background: #07172E; color: #e4e4e7; padding: 1.2mm 3.5mm; font-size: 4.5pt; display: flex; align-items: center; justify-content: space-between; border-top: 1.5px solid #10b981; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="h-bar"></div>
      <div class="h-top">
        <div style="display:flex;align-items:center;gap:2mm;">
          <img src="${escapeHtml(logoSrc)}" style="width:6.5mm;height:6.5mm;object-fit:contain;" />
          <div>
            <div style="font-size:7pt;font-weight:900;color:#0B1B36;text-transform:uppercase;">${escapeHtml(t.headerTitle || "SAAMPARK")} <sup style="font-size:4pt;">TM</sup></div>
            <div style="font-size:4.2pt;font-weight:700;color:#52525b;text-transform:uppercase;">${escapeHtml(t.headerSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED")}</div>
            <div style="font-size:3.8pt;font-weight:900;"><span style="color:#f97316;">— INNOVATE</span> <span style="color:#0ea5e9;">• DEVELOP</span> <span style="color:#059669;">• GROW —</span></div>
          </div>
        </div>
        <div style="font-size:4.8pt;font-family:monospace;background:#f1f5f9;border:0.4px solid #d4d4d8;padding:0.4mm 1.6mm;border-radius:999px;">${escapeHtml(card.cardNumber)}</div>
      </div>
      <div class="h-body">
        <div class="h-left">
          <div class="h-photo">${photoSrc ? `<img src="${escapeHtml(photoSrc)}" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:900;background:#1d4ed8;color:#fff;">${escapeHtml(initials)}</div>`}</div>
          <div style="margin-top:1mm;font-size:6.5pt;font-weight:900;text-transform:uppercase;display:inline-flex;align-items:center;justify-content:center;gap:0.6mm;">${escapeHtml(card.employee.user.fullName)}${kycTickSvg}</div>
          <div class="h-pill">${escapeHtml(dept || card.designationLabel)}</div>
        </div>
        <div class="h-rows">
          <div class="h-row"><span class="h-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l3 3h4v4l3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4z"/><path d="m9 12 2 2 4-4"/></svg></span><span class="h-lbl">ID No</span><span>:</span><b>${escapeHtml(card.employee.employeeCode)}</b></div>
          <div class="h-row"><span class="h-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span><span class="h-lbl">Phone</span><span>:</span><span>${escapeHtml(phone)}</span></div>
          <div class="h-row"><span class="h-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span><span class="h-lbl">Designation</span><span>:</span><b style="text-transform:uppercase;">${escapeHtml(card.designationLabel)}</b></div>
          ${blood ? `<div class="h-row"><span class="h-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg></span><span class="h-lbl">Blood Grp</span><span>:</span><b style="color:#dc2626;">${escapeHtml(blood)}</b></div>` : ""}
          ${t.frontCustom.slice(0, 2).map((cf) => `<div class="h-row"><span class="h-ico">•</span><span class="h-lbl">${escapeHtml(cf.label)}</span><span>:</span><b>${escapeHtml(cf.value)}</b></div>`).join("")}
        </div>
        ${t.showQrCode ? `<div style="text-align:center;"><div style="width:12.5mm;height:12.5mm;border:0.5px solid #e4e4e7;padding:0.4mm;border-radius:1mm;"><img src="${card.qrDataUrl}" style="width:100%;height:100%;object-fit:contain;" /></div><div style="font-size:3.6pt;font-weight:900;margin-top:0.4mm;">SCAN FOR CONTACT</div></div>` : ""}
      </div>
      <div class="h-foot">
        <span>${escapeHtml(t.footerNote || "VERIFIED STAFF • AUTHORIZED PERSONNEL")}</span>
        <span style="color:#6ee7b7;font-style:italic;">Together We Grow</span>
      </div>
    </div>

    <div class="card">
      <div style="padding:1.6mm 3.5mm 1mm;border-bottom:0.5px solid #e4e4e7;display:flex;justify-content:space-between;align-items:center;">
        <div style="display:flex;align-items:center;gap:1.5mm;">
          <img src="${escapeHtml(logoSrc)}" style="width:5.5mm;height:5.5mm;object-fit:contain;" />
          <div>
            <div style="font-size:6.5pt;font-weight:900;text-transform:uppercase;">${escapeHtml(t.headerTitle)}</div>
            <div style="font-size:3.8pt;font-weight:900;"><span style="color:#f97316;">— INNOVATE</span> <span style="color:#0ea5e9;">• DEVELOP</span> <span style="color:#059669;">• GROW —</span></div>
          </div>
        </div>
        ${valid ? `<div style="font-size:4.4pt;font-weight:800;background:#f1f5f9;border:0.4px solid #d4d4d8;padding:0.4mm 1.5mm;border-radius:1mm;">Valid Until: ${escapeHtml(valid)}</div>` : ""}
      </div>
      <div class="b-mid">
        <div style="flex:1;display:flex;flex-direction:column;">
          <div style="display:inline-block;background:${escapeHtml(t.accent)};color:#fff;font-size:4.4pt;font-weight:900;padding:0.4mm 1.8mm;border-radius:1mm 1mm 0 0;width:fit-content;">EMPLOYEE GUIDELINES</div>
          <div class="b-guide">
            ${t.backInstructions ? `<div>${escapeHtml(t.backInstructions)}</div>` : `<div>✓ Carry this ID card within office premises.</div><div>✓ Non-transferable; report loss to HR.</div>`}
            ${t.backCustom.map((cf) => `<div>• <b>${escapeHtml(cf.label)}:</b> ${escapeHtml(cf.value)}</div>`).join("")}
          </div>
        </div>
        <div class="b-side">
          <div style="width:100%;">
            ${sigSrc ? `<img src="${escapeHtml(sigSrc)}" style="height:5mm;object-fit:contain;margin:0 auto 0.5mm;display:block;" />` : ""}
            <div style="border-top:0.5px solid #a1a1aa;padding-top:0.5mm;font-size:4.6pt;font-weight:700;">${escapeHtml(t.authorizedSignatory || "Authorized Signatory")}</div>
          </div>
        </div>
      </div>
      <div class="b-foot">
        <span>${escapeHtml(t.backAddress)} • ${escapeHtml(website)} • ${escapeHtml(t.emergencyHelpline)}</span>
        ${t.showQrCode ? `<img src="${card.qrDataUrl}" style="width:6.5mm;height:6.5mm;background:#fff;padding:0.3mm;border-radius:0.6mm;" />` : ""}
      </div>
    </div>
  </div>
</body>
</html>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Employee ID Card - ${escapeHtml(card.cardNumber)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; color: #0B1B36; }
  .wrap { display: flex; gap: 12mm; justify-content: center; flex-wrap: wrap; padding-top: 8mm; }
  .card { width: 64mm; height: 96mm; border-radius: 4.5mm; overflow: hidden; border: 1px solid #d4d4d8; position: relative; background: #fff; box-shadow: 0 4px 16px rgba(11,27,54,0.12); }
  .front { background-image: url('${escapeHtml(frontBgUrl)}'); background-size: 112% 106%; background-position: center; background-repeat: no-repeat; }
  .photo-wrap { position: absolute; left: 50%; transform: translateX(-50%); top: 20.2%; width: 31.5%; height: 21%; border-radius: 999px; overflow: hidden; border: 2px solid #fff; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.18); display: flex; align-items: center; justify-content: center; }
  .photo-wrap img { width: 100%; height: 100%; object-fit: cover; }
  .photo-fb { width: 100%; height: 100%; background: linear-gradient(135deg,#4338ca,#0284c7,#059669); color: #fff; font-weight: 900; font-size: 13pt; display: flex; align-items: center; justify-content: center; }
  .f-name { position: absolute; left: 4%; right: 4%; top: 46.5%; height: 4%; text-align: center; font-size: 7.5pt; font-weight: 900; color: #0B1B36; text-transform: uppercase; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; display: flex; align-items: center; justify-content: center; gap: 0.8mm; }
  .f-pill { position: absolute; left: 50%; transform: translateX(-50%); top: 50.8%; width: 54%; height: 4.0%; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 5pt; text-transform: uppercase; letter-spacing: 0.05em; border-radius: 999px; background: ${escapeHtml(pillBg)}; }
  .f-grid { position: absolute; left: 11%; right: 8%; top: 56.4%; height: 12.6%; display: flex; flex-direction: column; justify-content: center; gap: 0.7mm; font-size: 5pt; font-weight: 700; color: #0B1B36; }
  .f-row { display: flex; align-items: center; gap: 1.5mm; line-height: 1; }
  .f-ico { width: 2.6mm; height: 2.6mm; color: #475569; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .f-lbl { width: 12.5mm; flex-shrink: 0; }
  .f-meta { position: absolute; left: 14%; right: 14%; top: ${t.showQrCode ? "84.6%" : "74.5%"}; background: #fff; border-radius: 1.5mm; padding: 0.4mm 1mm; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.8mm; font-size: 4.3pt; font-weight: 800; }
  .f-chip { background: #f1f5f9; border: 0.4px solid #cbd5e1; padding: 0.3mm 1.2mm; border-radius: 0.8mm; }
  .f-qr { position: absolute; left: 50%; transform: translateX(-50%); top: 71.4%; width: 21.5%; height: 14.3%; background: #fff; padding: 0.5mm; border-radius: 1mm; }
  .f-qr img { width: 100%; height: 100%; object-fit: contain; }
  .back { display: flex; flex-direction: column; justify-content: space-between; }
  .b-head { padding: 2.5mm 3.5mm 1.5mm; display: flex; align-items: center; gap: 2.2mm; border-bottom: 0.4px solid #f1f5f9; }
  .b-head img { width: 8.5mm; height: 8.5mm; object-fit: contain; }
  .b-vals { padding: 0 3.5mm; display: flex; flex-direction: column; gap: 1.5mm; font-size: 5.8pt; }
  .b-val-row { display: flex; align-items: flex-start; gap: 2mm; }
  .b-dot { width: 4.8mm; height: 4.8mm; border-radius: 1.1mm; border: 0.4px solid #cbd5e1; background: #f8fafc; color: #0B1B36; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .b-guide { padding: 0 3.5mm; }
  .b-tab { display: inline-block; background: ${escapeHtml(t.accent)}; color: #fff; font-size: 5.2pt; font-weight: 900; text-transform: uppercase; padding: 0.6mm 2.2mm; border-radius: 1.2mm 1.2mm 0 0; }
  .b-box { background: #F3F7FA; border: 0.5px solid #e4e4e7; border-radius: 0 2mm 2mm 2mm; padding: 1.8mm 2.2mm; font-size: 5.2pt; color: #3f3f46; line-height: 1.38; }
  .b-sig { padding: 0 3.5mm; text-align: right; font-size: 5.2pt; font-weight: 700; }
  .b-foot { position: relative; background: #07172E; color: #e4e4e7; padding: 2.4mm 3.5mm 2.2mm; display: flex; align-items: center; justify-content: space-between; gap: 2mm; font-size: 5.2pt; }
  .b-bar { position: absolute; top: 0; left: 0; right: 0; height: 0.8mm; background: linear-gradient(90deg, #10b981, #0ea5e9, #2563eb); }
  .b-qr { width: 11mm; height: 11mm; background: #fff; padding: 0.6mm; border-radius: 1mm; flex-shrink: 0; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card front">
      <div class="photo-wrap">
        ${photoSrc ? `<img src="${escapeHtml(photoSrc)}" />` : `<div class="photo-fb">${escapeHtml(initials)}</div>`}
      </div>
      <div class="f-name">${escapeHtml(card.employee.user.fullName)}${kycTickSvg}</div>
      <div class="f-pill">${escapeHtml(dept || card.designationLabel)}</div>
      <div class="f-grid">
        <div class="f-row"><span class="f-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l3 3h4v4l3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4z"/><path d="m9 12 2 2 4-4"/></svg></span><span class="f-lbl">ID No</span><span>:</span><b style="margin-left:1mm;">${escapeHtml(card.employee.employeeCode)}</b></div>
        <div class="f-row"><span class="f-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span><span class="f-lbl">Phone</span><span>:</span><span style="margin-left:1mm;">${escapeHtml(phone)}</span></div>
        <div class="f-row"><span class="f-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span><span class="f-lbl">Designation</span><span>:</span><b style="margin-left:1mm;text-transform:uppercase;">${escapeHtml(card.designationLabel)}</b></div>
        ${blood ? `<div class="f-row"><span class="f-ico"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg></span><span class="f-lbl">Blood Grp</span><span>:</span><b style="margin-left:1mm;color:#dc2626;">${escapeHtml(blood)}</b></div>` : ""}
      </div>
      ${t.showQrCode ? `<div class="f-qr"><img src="${card.qrDataUrl}" /></div>` : ""}
    </div>

    <div class="card back">
      <div class="b-head">
        <img src="${escapeHtml(logoSrc)}" alt="Logo" />
        <div>
          <div style="font-weight:900;font-size:10pt;line-height:1;color:${escapeHtml(t.accent)};">${escapeHtml(t.headerTitle && t.headerTitle.length <= 20 ? t.headerTitle : "SAAMPARK")} <sup style="font-size:4.8pt;color:#0B1B36;">TM</sup></div>
          <div style="font-weight:800;font-size:4.8pt;color:#334155;letter-spacing:0.06em;margin-top:0.5mm;">${escapeHtml(t.headerSubtitle && t.headerSubtitle !== "OFFICIAL IDENTITY CARD" ? t.headerSubtitle : "TECHNOLOGY & RESEARCH PVT. LTD.")}</div>
          <div style="font-weight:900;font-size:4.2pt;margin-top:0.4mm;"><span style="color:#f97316;">— INNOVATE</span> <span style="color:#0ea5e9;">• DEVELOP</span> <span style="color:#059669;">• GROW —</span></div>
        </div>
      </div>
      <div class="b-vals">
        <div class="b-val-row"><div class="b-dot"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg></div><div><b>Our Vision —</b><br/>Empowering people and businesses through technology.</div></div>
        <div class="b-val-row"><div class="b-dot"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg></div><div><b>Our Mission —</b><br/>Innovate solutions, create opportunities, build a better tomorrow.</div></div>
        <div class="b-val-row"><div class="b-dot"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div><div><b>Our Values —</b><br/>Integrity | Innovation | Growth | Customer Success</div></div>
      </div>
      <div class="b-guide">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:2mm;">
          <div class="b-tab">Employee Guidelines</div>
          ${valid ? `<span style="font-size:4.4pt;font-weight:800;color:#0B1B36;background:#f1f5f9;border:0.4px solid #d4d4d8;padding:0.3mm 1.5mm;border-radius:1mm;">Valid Until: ${escapeHtml(valid)}</span>` : ""}
        </div>
        <div class="b-box">
          <div>✓ Carry this ID card at all times within office premises.</div>
          <div>✓ This ID card is non-transferable.</div>
          <div>✓ Report loss or damage immediately to HR.</div>
          ${t.backInstructions ? `<div>${escapeHtml(t.backInstructions)}</div>` : ""}
          ${t.backCustom.map((cf) => `<div>• <b>${escapeHtml(cf.label)}:</b> ${escapeHtml(cf.value)}</div>`).join("")}
        </div>
      </div>
      <div class="b-sig">
        ${sigSrc ? `<img src="${escapeHtml(sigSrc)}" style="height:4.5mm;object-fit:contain;margin-left:auto;display:block;margin-bottom:0.4mm;" />` : ""}
        <span style="border-top:0.4px solid #a1a1aa;padding-top:0.4mm;display:inline-block;min-width:18mm;">${escapeHtml(t.authorizedSignatory || "Authorized Signatory")}</span>
      </div>
      <div class="b-foot">
        <div class="b-bar"></div>
        <div style="flex:1;min-width:0;line-height:1.4;">
          <div>${escapeHtml(t.backAddress)}</div>
          <div>${escapeHtml(website)}</div>
          <div>${escapeHtml(email)}</div>
          <div>${escapeHtml(t.emergencyHelpline)}</div>
        </div>
        ${t.showQrCode ? `<img src="${card.qrDataUrl}" class="b-qr" />` : ""}
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function IdCardPrintModal({
  id,
  onClose,
  onEdit,
}: {
  id: string | null;
  onClose: () => void;
  onEdit?: (id: string) => void;
}) {
  const { data: card, isLoading } = useQuery({
    queryKey: ["doc-idcard-detail", id],
    enabled: Boolean(id),
    queryFn: async () => (await apiClient.get<IdCardDetail>(`/api/documents/id-cards/${id}`)).data,
  });

  const renderData = card ? toRenderData(card) : null;

  return (
    <AppPopup
      visible={Boolean(id)}
      onClose={onClose}
      title={card ? `Employee ID Card — ${card.cardNumber}` : "ID Card Preview"}
      subtitle="Saampark Executive CR80 Front & Back Identity Card with live verification QR."
      size="lg"
      footer={
        card ? (
          <>
            {onEdit && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const cid = card.id;
                  onClose();
                  onEdit(cid);
                }}
              >
                <Pencil size={13} /> Edit Design &amp; Details
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                window.open(`/public/verify?token=${encodeURIComponent(card.publicVerifyToken)}`, "_blank", "noopener,noreferrer")
              }
            >
              <ExternalLink size={13} /> Open Public Verify
            </Button>
            <Button variant="secondary" size="sm" onClick={() => downloadHtmlDocument(buildIdCardPrintHtml(card), `IDCard-${card.cardNumber}`)}>
              <Download size={13} /> Download
            </Button>
            <Button size="sm" onClick={() => printHtmlDocument(buildIdCardPrintHtml(card), `IDCard-${card.cardNumber}`)}>
              <Printer size={13} /> Print Front &amp; Back PDF
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !card || !renderData ? (
        <DocumentPreviewSkeleton />
      ) : (
        <div
          className={`flex items-center justify-center gap-6 py-2 w-full overflow-x-auto ${
            renderData.cardOrientation === "HORIZONTAL" ? "flex-col" : "flex-col md:flex-row"
          }`}
        >
          <IdCardFrontVisual data={renderData} />
          <IdCardBackVisual data={renderData} />
        </div>
      )}
    </AppPopup>
  );
}
