"use client";

import {
  BadgeCheck,
  Droplet,
  FileText,
  Globe,
  Lightbulb,
  Mail,
  MapPin,
  Phone,
  QrCode,
  Rocket,
  Users,
} from "lucide-react";
import { resolveUploadUrl } from "@/common/utility/apiClient";

export interface IdCardCustomField {
  label: string;
  value: string;
  side: "FRONT" | "BACK";
}

export interface IdCardRenderData {
  cardNumber: string;
  fullName: string;
  employeeCode: string;
  designationLabel: string;
  departmentLabel?: string | null;
  bloodGroup?: string | null;
  phone?: string | null;
  validUntil?: string | null;
  photoUrl?: string | null;
  qrDataUrl?: string | null;
  branchName?: string | null;
  websiteUrl?: string | null;
  email?: string | null;
  isKycVerified?: boolean;
  // Design options
  cardOrientation: "VERTICAL" | "HORIZONTAL";
  accentColorHex: string;
  headerTitle: string;
  headerSubtitle: string;
  footerNote: string;
  customLogoUrl: string;
  authorizedSignatory: string;
  signatureImageUrl: string;
  emergencyHelpline: string;
  backInstructions: string;
  backAddress: string;
  showBloodGroup: boolean;
  showDepartment: boolean;
  showValidUntil: boolean;
  showQrCode: boolean;
  customFields: IdCardCustomField[];
}

function formatShortDate(val?: string | null): string {
  if (!val) return "";
  const s = String(val).slice(0, 10);
  const parts = s.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}`;
  return s;
}

export function IdCardFrontVisual({
  data,
  compact = false,
}: {
  data: IdCardRenderData;
  compact?: boolean;
}) {
  const isHorizontal = data.cardOrientation === "HORIZONTAL";
  const accent = data.accentColorHex || "#0B1B36";
  const isDefaultNavy = accent.toLowerCase() === "#0f2347" || accent.toLowerCase() === "#0b1b36";
  const pillBg = isDefaultNavy ? "#059669" : accent;
  const frontCustom = data.customFields.filter((f) => f.side === "FRONT" && (f.label.trim() || f.value.trim()));
  const dept = data.showDepartment && data.departmentLabel?.trim() ? data.departmentLabel.trim() : "";
  const blood = data.showBloodGroup && data.bloodGroup?.trim() ? data.bloodGroup.trim() : "";
  const valid = data.showValidUntil && data.validUntil ? formatShortDate(data.validUntil) : "";
  const logoSrc = data.customLogoUrl ? resolveUploadUrl(data.customLogoUrl) : "/saampark-logo.png";
  const photoSrc = data.photoUrl ? resolveUploadUrl(data.photoUrl) : "";
  const initials = (data.fullName || "SA").slice(0, 2).toUpperCase();

  if (isHorizontal) {
    const wClass = compact ? "w-[356px] h-[224px]" : "w-[420px] h-[265px]";
    return (
      <div
        className={`${wClass} rounded-[18px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between`}
      >
        {/* Top-left & Bottom-right CRM2 Navy-Emerald Diagonal Accents */}
        <div className="pointer-events-none absolute -top-8 -left-8 w-24 h-24 rotate-45 bg-gradient-to-br from-[#07172E] via-[#0B1B36] to-emerald-500 opacity-90" />
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#07172E] via-sky-500 to-emerald-500" />

        {/* Top Header: Transparent Saampark Logo + INNOVATE • DEVELOP • GROW */}
        <div className="relative z-10 px-5 pt-2.5 pb-1 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0 pl-3">
            <img src={logoSrc} alt="Logo" className="w-7 h-7 object-contain shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1">
                <span className="font-black text-[#0B1B36] text-[10.5px] tracking-tight truncate">
                  {data.headerTitle || "SAAMPARK"}
                </span>
                <span className="text-[5.5px] font-bold text-[#0B1B36] -mt-1">TM</span>
              </div>
              <div className="text-[5.5px] font-bold text-zinc-600 uppercase tracking-wider truncate">
                {data.headerSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED"}
              </div>
              <div className="text-[4.8px] font-black uppercase tracking-wider">
                <span className="text-orange-500">— INNOVATE</span>{" "}
                <span className="text-sky-500">• DEVELOP</span>{" "}
                <span className="text-emerald-600">• GROW —</span>
              </div>
            </div>
          </div>
          <span className="text-[6.5px] font-mono font-bold text-[#0B1B36] bg-slate-100 border border-zinc-200 px-2 py-0.5 rounded-full shrink-0">
            {data.cardNumber}
          </span>
        </div>

        {/* Middle Body: Left Photo+Name+Dept | Right Icon-Badged Rows + QR */}
        <div className="relative z-10 flex-1 px-4 py-1 flex items-center gap-3 min-h-0">
          {/* Left Photo + Name + Dept Pill */}
          <div className="flex flex-col items-center justify-center w-[31%] shrink-0">
            <div className="w-[72px] h-[72px] rounded-full overflow-hidden border-[2.5px] border-white shadow-md bg-white flex items-center justify-center ring-2 ring-[#0B1B36]/15">
              {photoSrc ? (
                <img src={photoSrc} alt={data.fullName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-sky-600 to-emerald-600 text-white font-black text-lg flex items-center justify-center">
                  {initials}
                </div>
              )}
            </div>
            <p className="mt-1 text-[9px] font-black text-[#0B1B36] uppercase text-center leading-tight inline-flex items-center justify-center gap-0.5 max-w-full">
              <span className="truncate">{data.fullName}</span>
              {data.isKycVerified && (
                <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 shrink-0" aria-label="KYC Verified">
                  <path fill="#10b981" d="M12 1.5l2.6 1.9 3.2-.3 1.1 3 2.8 1.6-.6 3.1 1.6 2.8-2.3 2.2.4 3.2-3.1.9-1.9 2.6-3.1-.7-2.7 1.8-2.7-1.8-3.1.7-1.9-2.6-3.1-.9.4-3.2L1.3 13.6l1.6-2.8-.6-3.1 2.8-1.6 1.1-3 3.2.3L12 1.5z" />
                  <path fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.2l2.3 2.3 4.9-5" />
                </svg>
              )}
            </p>
            <span
              className="mt-0.5 px-2.5 py-0.5 rounded-full text-white font-extrabold text-[6.5px] uppercase tracking-wider truncate max-w-full shadow-xs"
              style={{ backgroundColor: pillBg }}
            >
              {dept || data.designationLabel || "DEPARTMENT"}
            </span>
          </div>

          {/* Center Clean Standard Info Rows */}
          <div className="flex-1 min-w-0 flex flex-col justify-center gap-[3.5px]">
            <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
              <BadgeCheck size={9} className="text-slate-600 shrink-0" />
              <span className="w-[46px] font-bold text-[#0B1B36] shrink-0">ID No</span>
              <span className="font-bold text-[#0B1B36]">:</span>
              <span className="font-extrabold text-[#0B1B36] truncate">{data.employeeCode}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
              <Phone size={9} className="text-slate-600 shrink-0" />
              <span className="w-[46px] font-bold text-[#0B1B36] shrink-0">Phone</span>
              <span className="font-bold text-[#0B1B36]">:</span>
              <span className="font-bold text-[#0B1B36] truncate">{data.phone || "—"}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
              <Users size={9} className="text-slate-600 shrink-0" />
              <span className="w-[46px] font-bold text-[#0B1B36] shrink-0">Designation</span>
              <span className="font-bold text-[#0B1B36]">:</span>
              <span className="font-extrabold text-[#0B1B36] uppercase truncate">{data.designationLabel || "DESIGNATION"}</span>
            </div>
            {blood && (
              <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
                <Droplet size={9} className="text-slate-600 shrink-0" />
                <span className="w-[46px] font-bold text-[#0B1B36] shrink-0">Blood Grp</span>
                <span className="font-bold text-[#0B1B36]">:</span>
                <span className="font-extrabold text-rose-600 truncate">{blood}</span>
              </div>
            )}
            {frontCustom.slice(0, 2).map((cf, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[7px] leading-none">
                <span className="w-[9px] text-center text-slate-500 font-bold shrink-0">•</span>
                <span className="w-[46px] font-bold text-zinc-500 shrink-0 truncate">{cf.label}</span>
                <span className="font-bold text-[#0B1B36]">:</span>
                <span className="font-bold text-[#0B1B36] truncate">{cf.value}</span>
              </div>
            ))}
          </div>

          {/* Right QR */}
          {data.showQrCode && (
            <div className="flex flex-col items-center justify-center shrink-0">
              <div className="w-14 h-14 bg-white border border-zinc-200 rounded p-0.5 flex items-center justify-center shadow-2xs">
                {data.qrDataUrl ? (
                  <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
                ) : (
                  <QrCode size={32} className="text-[#0B1B36]" />
                )}
              </div>
              <span className="text-[4.8px] font-black uppercase tracking-wider text-[#0B1B36] mt-0.5">
                SCAN FOR CONTACT
              </span>
            </div>
          )}
        </div>

        {/* Bottom CRM2 Navy-Emerald Wave Footer */}
        <div
          className="relative z-10 px-4 py-1.5 text-white text-[6px] font-bold tracking-wider uppercase flex items-center justify-between shrink-0"
          style={{ background: "linear-gradient(90deg, #07172E 0%, #0B1B36 65%, #059669 100%)" }}
        >
          <span className="truncate">{data.footerNote || "VERIFIED STAFF • AUTHORIZED PERSONNEL"}</span>
          <span className="shrink-0 italic font-extrabold text-emerald-300">Together We Grow</span>
        </div>
      </div>
    );
  }

  // PORTRAIT (Clean CRM2 Graphic Canvas — no top overlay box, no bottom QR overlap)
  const wClass = compact ? "w-[290px] h-[435px]" : "w-[310px] h-[465px]";
  return (
    <div
      className={`${wClass} rounded-[22px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0`}
      style={{
        backgroundImage: "url('/idcard/front_template_web.png')",
        backgroundSize: "112% 106%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Circular Photo */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full overflow-hidden border-[3px] border-white shadow-md bg-white"
        style={{ top: "20.2%", width: "31.5%", height: "21%" }}
      >
        {photoSrc ? (
          <img src={photoSrc} alt={data.fullName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-sky-600 to-emerald-600 text-white font-black text-2xl flex items-center justify-center">
            {initials}
          </div>
        )}
      </div>

      {/* Employee Name + Green Verified Tick when KYC Verified */}
      <div
        className="absolute left-0 right-0 text-center px-4 flex items-center justify-center"
        style={{ top: "46.5%", height: "4%" }}
      >
        <h3 className="text-[11.5px] font-black text-[#0B1B36] tracking-tight uppercase inline-flex items-center justify-center gap-1 max-w-full">
          <span className="truncate">{data.fullName}</span>
          {data.isKycVerified && (
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-label="KYC Verified">
              <path fill="#10b981" d="M12 1.5l2.6 1.9 3.2-.3 1.1 3 2.8 1.6-.6 3.1 1.6 2.8-2.3 2.2.4 3.2-3.1.9-1.9 2.6-3.1-.7-2.7 1.8-2.7-1.8-3.1.7-1.9-2.6-3.1-.9.4-3.2L1.3 13.6l1.6-2.8-.6-3.1 2.8-1.6 1.1-3 3.2.3L12 1.5z" />
              <path fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.2l2.3 2.3 4.9-5" />
            </svg>
          )}
        </h3>
      </div>

      {/* Department Pill (rendered in crisp HTML/CSS so it aligns with Name & Info Rows) */}
      <div
        className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none rounded-full shadow-xs"
        style={{
          top: "50.8%",
          width: "54%",
          height: "4.0%",
          backgroundColor: pillBg,
        }}
      >
        <span className="text-white font-extrabold text-[7.5px] uppercase tracking-wider truncate px-2">
          {dept || data.designationLabel || "DEPARTMENT"}
        </span>
      </div>

      {/* Crisp HTML/CSS Info Rows (ID No, Phone, Designation, optional Blood Group) */}
      <div
        className="absolute pointer-events-none flex flex-col justify-center gap-[3px]"
        style={{ left: "11%", right: "8%", top: "56.4%", height: "12.6%" }}
      >
        <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
          <BadgeCheck size={9} className="text-slate-600 shrink-0" />
          <span className="w-[48px] font-bold text-[#0B1B36] shrink-0">ID No</span>
          <span className="font-bold text-[#0B1B36]">:</span>
          <span className="font-extrabold text-[#0B1B36] truncate">{data.employeeCode}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
          <Phone size={9} className="text-slate-600 shrink-0" />
          <span className="w-[48px] font-bold text-[#0B1B36] shrink-0">Phone</span>
          <span className="font-bold text-[#0B1B36]">:</span>
          <span className="font-bold text-[#0B1B36] truncate">{data.phone || "—"}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
          <Users size={9} className="text-slate-600 shrink-0" />
          <span className="w-[48px] font-bold text-[#0B1B36] shrink-0">Designation</span>
          <span className="font-bold text-[#0B1B36]">:</span>
          <span className="font-extrabold text-[#0B1B36] uppercase truncate">{data.designationLabel || "DESIGNATION"}</span>
        </div>
        {blood && (
          <div className="flex items-center gap-1.5 text-[7.5px] leading-none">
            <Droplet size={9} className="text-slate-600 shrink-0" />
            <span className="w-[48px] font-bold text-[#0B1B36] shrink-0">Blood Grp</span>
            <span className="font-bold text-[#0B1B36]">:</span>
            <span className="font-extrabold text-rose-600 truncate">{blood}</span>
          </div>
        )}
      </div>

      {/* QR Code */}
      {data.showQrCode && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center bg-white p-0.5 rounded-sm"
          style={{ top: "71.4%", width: "21.5%", height: "14.3%" }}
        >
          {data.qrDataUrl ? (
            <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
          ) : (
            <QrCode size={32} className="text-[#0B1B36]" />
          )}
        </div>
      )}
    </div>
  );
}

export function IdCardBackVisual({
  data,
  compact = false,
}: {
  data: IdCardRenderData;
  compact?: boolean;
}) {
  const isHorizontal = data.cardOrientation === "HORIZONTAL";
  const accent = data.accentColorHex || "#0B1B36";
  const logoSrc = data.customLogoUrl ? resolveUploadUrl(data.customLogoUrl) : "/saampark-logo.png";
  const sigSrc = data.signatureImageUrl ? resolveUploadUrl(data.signatureImageUrl) : "";
  const backCustom = data.customFields.filter((f) => f.side === "BACK" && (f.label.trim() || f.value.trim()));
  const dept = data.showDepartment && data.departmentLabel?.trim() ? data.departmentLabel.trim() : "";
  const blood = data.showBloodGroup && data.bloodGroup?.trim() ? data.bloodGroup.trim() : "";
  const valid = data.showValidUntil && data.validUntil ? formatShortDate(data.validUntil) : "";

  if (isHorizontal) {
    const wClass = compact ? "w-[356px] h-[224px]" : "w-[420px] h-[265px]";
    return (
      <div
        className={`${wClass} rounded-[18px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between`}
      >
        {/* Top Row: Brand + Valid Until */}
        <div className="px-4 pt-2 pb-1 flex items-center justify-between gap-2 border-b border-zinc-100 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img src={logoSrc} alt="Logo" className="w-6 h-6 object-contain shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="font-black text-[#0B1B36] text-[9.5px] uppercase truncate">
                {data.headerTitle || "SAAMPARK TECHNOLOGY & RESEARCH PVT. LTD."}
              </div>
              <div className="text-[5px] font-black uppercase tracking-wider">
                <span className="text-orange-500">— INNOVATE</span> • <span className="text-sky-500">DEVELOP</span> •{" "}
                <span className="text-emerald-600">GROW —</span>
              </div>
            </div>
          </div>
          {valid && (
            <span className="text-[6px] font-extrabold text-[#0B1B36] bg-slate-100 border border-zinc-200 px-2 py-0.5 rounded shrink-0">
              Valid Until: {valid}
            </span>
          )}
        </div>

        {/* Compact Vision / Mission / Values Strip */}
        <div className="px-4 pt-1 grid grid-cols-3 gap-2 text-[5.5px] shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <span className="w-3.5 h-3.5 rounded border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0"><Lightbulb size={7.5} /></span>
            <span className="truncate"><b className="text-[#0B1B36]">Vision:</b> Tech empowerment</span>
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="w-3.5 h-3.5 rounded border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0"><Rocket size={7.5} /></span>
            <span className="truncate"><b className="text-[#0B1B36]">Mission:</b> Innovate solutions</span>
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="w-3.5 h-3.5 rounded border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0"><Users size={7.5} /></span>
            <span className="truncate"><b className="text-[#0B1B36]">Values:</b> Integrity &amp; Growth</span>
          </div>
        </div>

        {/* Middle 2-Column Content */}
        <div className="flex-1 px-4 py-1 grid grid-cols-12 gap-3 min-h-0">
          <div className="col-span-8 flex flex-col justify-center min-h-0">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md text-white text-[5.8px] font-black uppercase w-fit" style={{ backgroundColor: accent }}>
              <FileText size={7} /> Employee Guidelines
            </div>
            <div className="bg-[#F3F7FA] border border-zinc-200 rounded-b-lg rounded-tr-lg p-1.5 text-[5.8px] text-zinc-700 space-y-0.5">
              {data.backInstructions ? (
                <p className="leading-snug line-clamp-3">{data.backInstructions}</p>
              ) : (
                <>
                  <div>✓ Carry this ID card at all times within office premises.</div>
                  <div>✓ Non-transferable; report loss immediately to HR.</div>
                </>
              )}
              {backCustom.slice(0, 2).map((cf, i) => (
                <div key={i} className="flex justify-between pt-0.5 border-t border-zinc-200/70">
                  <span className="text-zinc-500">{cf.label}</span>
                  <strong className="text-[#0B1B36]">{cf.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-4 flex flex-col items-center justify-end py-0.5">
            <div className="text-center w-full">
              {sigSrc && <img src={sigSrc} alt="Signature" className="h-6 mx-auto object-contain mb-0.5" />}
              <div className="border-t border-zinc-300 pt-0.5 text-[6px] font-bold text-[#0B1B36] truncate">
                {data.authorizedSignatory || "Authorized Signatory"}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dark Contact Footer + QR */}
        <div
          className="relative text-white px-4 py-1.5 text-[5.8px] text-zinc-200 flex items-center justify-between gap-2 shrink-0"
          style={{ backgroundColor: "#07172E" }}
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-sky-500 to-blue-600" />
          <div className="flex-1 min-w-0 truncate">
            {data.backAddress || data.branchName || "Head Office"} • {data.websiteUrl || "www.saamparktechnology.com"} • {data.emergencyHelpline || "+91 78118 64966"}
          </div>
          {data.showQrCode && (
            <div className="w-7 h-7 bg-white p-0.5 rounded shrink-0 flex items-center justify-center">
              {data.qrDataUrl ? (
                <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
              ) : (
                <QrCode size={16} className="text-[#0B1B36]" />
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // PORTRAIT BACK (CRM2 Layout + Signature + Custom Back Instructions)
  const wClass = compact ? "w-[290px] h-[435px]" : "w-[310px] h-[465px]";
  return (
    <div
      className={`${wClass} rounded-[22px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between`}
    >
      <div className="px-4 pt-3 pb-1 flex items-center gap-2.5 shrink-0">
        <img src={logoSrc} alt="Logo" className="w-8 h-8 object-contain" />
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-black text-[11.5px] tracking-tight truncate" style={{ color: accent }}>
              {data.headerTitle || "SAAMPARK"}
            </span>
            <span className="text-[6px] font-bold text-[#0B1B36] -mt-1">TM</span>
          </div>
          <span className="block font-bold text-[5.8px] tracking-wider text-[#0B1B36] uppercase truncate">
            {data.headerSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED"}
          </span>
          <div className="flex items-center gap-1 pt-0.5 text-[4.8px] font-black uppercase tracking-wider">
            <span className="text-orange-500">— INNOVATE</span>
            <span className="text-sky-500">• DEVELOP</span>
            <span className="text-emerald-600">• GROW —</span>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-1.5 shrink-0">
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-md border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0">
            <Lightbulb size={11} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Vision</span>
            <p className="text-[6.5px] text-zinc-600">Empowering people and businesses through technology.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-md border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0">
            <Rocket size={11} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Mission</span>
            <p className="text-[6.5px] text-zinc-600">Innovate solutions, create opportunities, build a better tomorrow.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-md border border-slate-200 bg-slate-50 text-[#0B1B36] flex items-center justify-center shrink-0">
            <Users size={11} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Values</span>
            <p className="text-[6.5px] text-zinc-600">Integrity | Innovation | Growth | Customer Success</p>
          </div>
        </div>
      </div>

      <div className="px-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md text-white text-[6.5px] font-black uppercase tracking-wider"
            style={{ backgroundColor: accent }}
          >
            <FileText size={8} />
            <span>Employee Guidelines</span>
          </div>
          {valid && (
            <span className="text-[6px] font-extrabold text-[#0B1B36] bg-slate-100 border border-zinc-200 px-1.5 py-0.5 rounded">
              Valid Until: {valid}
            </span>
          )}
        </div>
        <div className="bg-[#F3F7FA] border border-zinc-200 rounded-b-xl rounded-tr-xl p-2 space-y-0.5 text-[6px] text-zinc-700 font-medium">
          {[
            "Carry this ID card at all times within office premises.",
            "This ID card is non-transferable.",
            "Report loss or damage immediately to HR.",
          ].map((rule) => (
            <div key={rule} className="flex items-center gap-1.5">
              <span className="text-slate-600 font-bold text-[6.5px] shrink-0">
                ✓
              </span>
              <span>{rule}</span>
            </div>
          ))}
          {data.backInstructions && (
            <p className="text-[5.8px] text-zinc-600 pt-0.5 border-t border-zinc-200/70 line-clamp-2">
              {data.backInstructions}
            </p>
          )}
          {backCustom.map((cf, i) => (
            <div key={i} className="flex justify-between pt-0.5 border-t border-zinc-200/70">
              <span className="text-zinc-500">{cf.label}</span>
              <strong className="text-[#0B1B36]">{cf.value}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Authorized Signature */}
      <div className="px-4 flex items-center justify-end shrink-0">
        <div className="text-right">
          {sigSrc && <img src={sigSrc} alt="Signature" className="h-5 ml-auto object-contain mb-0.5" />}
          <div className="border-t border-zinc-300 pt-0.5 text-[6.5px] font-bold text-[#0B1B36] min-w-[90px]">
            {data.authorizedSignatory || "Authorized Signatory"}
          </div>
        </div>
      </div>

      <div className="relative bg-[#07172E] text-white px-4 pt-2.5 pb-2 rounded-b-[22px] shrink-0">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-sky-500 to-blue-600" />
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5 text-[6px] text-zinc-200 flex-1 min-w-0">
            <div className="flex items-start gap-1">
              <MapPin size={8} className="text-zinc-300 shrink-0 mt-0.5" />
              <span className="line-clamp-2 leading-tight">{data.backAddress || data.branchName || "Head Office"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Globe size={8} className="text-zinc-300 shrink-0" />
              <span className="truncate">{data.websiteUrl || "www.saamparktechnology.com"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Mail size={8} className="text-zinc-300 shrink-0" />
              <span className="truncate">{data.email || "info@saamparktechnology.com"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone size={8} className="text-zinc-300 shrink-0" />
              <span className="truncate">{data.emergencyHelpline || "+91 78118 64966"}</span>
            </div>
          </div>
          {data.showQrCode && (
            <div className="w-11 h-11 bg-white p-0.5 rounded shrink-0 flex items-center justify-center">
              {data.qrDataUrl ? (
                <img src={data.qrDataUrl} alt="Verify QR" className="w-full h-full object-contain" />
              ) : (
                <QrCode size={24} className="text-[#0B1B36]" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
