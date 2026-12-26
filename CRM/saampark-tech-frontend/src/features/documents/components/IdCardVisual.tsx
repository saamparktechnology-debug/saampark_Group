"use client";

import {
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
  if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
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
  const defaultOrgNames = [
    "SAAMPARK GROUP",
    "SAAMPARK",
    "SAAMPARK TECHNOLOGY & RESEARCH PRIVATE LIMITED",
    "SAAMPARK TECHNOLOGY & RESEARCH PVT LTD",
    "SAAMPARK TECHNOLOGY & RESEARCH PVT. LTD.",
  ];
  const isCustomOrg = Boolean(data.headerTitle.trim() && !defaultOrgNames.includes(data.headerTitle.trim().toUpperCase()));
  const isCustomSub = Boolean(
    data.headerSubtitle.trim() &&
      !["OFFICIAL IDENTITY CARD", "TECHNOLOGY & RESEARCH PRIVATE LIMITED"].includes(data.headerSubtitle.trim().toUpperCase())
  );
  const isCustomLogo = Boolean(data.customLogoUrl && !data.customLogoUrl.includes("saampark-logo.png"));
  const hasCustomHeader = isCustomOrg || isCustomSub || isCustomLogo;
  const logoSrc = data.customLogoUrl ? resolveUploadUrl(data.customLogoUrl) : "/saampark-logo.png";
  const photoSrc = data.photoUrl ? resolveUploadUrl(data.photoUrl) : "";
  const initials = (data.fullName || "SA").slice(0, 2).toUpperCase();

  if (isHorizontal) {
    const wClass = compact ? "w-[356px] h-[224px]" : "w-[420px] h-[265px]";
    return (
      <div
        className={`${wClass} rounded-[16px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between`}
      >
        {/* Top Accent Header */}
        <div
          className="px-4 py-2 text-white flex items-center justify-between gap-2 shrink-0 relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, #07172E 0%, ${accent} 100%)` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
              <img src={logoSrc} alt="Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[11px] font-black tracking-wide uppercase truncate">
                {data.headerTitle || "SAAMPARK TECHNOLOGY & RESEARCH PVT. LTD."}
              </div>
              <div className="text-[7px] font-bold tracking-widest text-emerald-300 uppercase truncate">
                {data.headerSubtitle || "OFFICIAL IDENTITY CARD"}
              </div>
            </div>
          </div>
          <span className="text-[7px] font-mono bg-white/15 px-2 py-0.5 rounded-full shrink-0">
            {data.cardNumber}
          </span>
        </div>

        {/* Middle Body */}
        <div className="flex-1 px-4 py-2.5 flex items-center gap-3.5 min-h-0">
          {/* Left Photo + Name */}
          <div className="flex flex-col items-center justify-center w-[34%] shrink-0">
            <div
              className="w-[74px] h-[74px] rounded-full overflow-hidden border-[2.5px] shadow-md bg-white flex items-center justify-center"
              style={{ borderColor: accent }}
            >
              {photoSrc ? (
                <img src={photoSrc} alt={data.fullName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-sky-600 to-emerald-600 text-white font-black text-lg flex items-center justify-center">
                  {initials}
                </div>
              )}
            </div>
            <p className="mt-1.5 text-[10px] font-black text-[#0B1B36] uppercase text-center leading-tight line-clamp-1">
              {data.fullName}
            </p>
            <span
              className="mt-1 px-2.5 py-0.5 rounded-full text-white font-extrabold text-[7px] uppercase tracking-wider truncate max-w-full"
              style={{ backgroundColor: pillBg }}
            >
              {data.designationLabel || "DESIGNATION"}
            </span>
          </div>

          {/* Right Info Grid */}
          <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 text-[8px]">
              <div>
                <span className="block text-[6.5px] uppercase text-zinc-400 font-bold">Employee ID</span>
                <strong className="text-[#0B1B36] font-extrabold truncate block">{data.employeeCode}</strong>
              </div>
              <div>
                <span className="block text-[6.5px] uppercase text-zinc-400 font-bold">Phone</span>
                <strong className="text-[#0B1B36] font-bold truncate block">{data.phone || "—"}</strong>
              </div>
              {dept && (
                <div>
                  <span className="block text-[6.5px] uppercase text-zinc-400 font-bold">Department</span>
                  <strong className="text-[#0B1B36] font-bold truncate block">{dept}</strong>
                </div>
              )}
              {blood && (
                <div>
                  <span className="block text-[6.5px] uppercase text-zinc-400 font-bold">Blood Group</span>
                  <strong className="text-rose-600 font-extrabold truncate block">{blood}</strong>
                </div>
              )}
              {valid && (
                <div>
                  <span className="block text-[6.5px] uppercase text-zinc-400 font-bold">Valid Until</span>
                  <strong className="text-[#0B1B36] font-bold truncate block">{valid}</strong>
                </div>
              )}
              {frontCustom.slice(0, 3).map((cf, i) => (
                <div key={i}>
                  <span className="block text-[6.5px] uppercase text-zinc-400 font-bold truncate">{cf.label}</span>
                  <strong className="text-[#0B1B36] font-bold truncate block">{cf.value}</strong>
                </div>
              ))}
            </div>

            {data.showQrCode && (
              <div className="flex items-center justify-end gap-2 mt-1">
                <span className="text-[6.5px] uppercase tracking-wider text-zinc-400 font-bold">Scan to Verify</span>
                <div className="w-10 h-10 bg-white border border-zinc-200 rounded p-0.5 flex items-center justify-center shrink-0">
                  {data.qrDataUrl ? (
                    <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
                  ) : (
                    <QrCode size={24} className="text-[#0B1B36]" />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Footer Strip */}
        <div
          className="px-4 py-1 text-white text-[6.5px] font-bold tracking-widest uppercase flex items-center justify-between shrink-0"
          style={{ backgroundColor: accent }}
        >
          <span className="truncate">{data.footerNote || "VERIFIED STAFF • AUTHORIZED PERSONNEL"}</span>
          <span className="shrink-0 opacity-80">{data.branchName || "HQ"}</span>
        </div>
      </div>
    );
  }

  // PORTRAIT (CRM2 Graphic Canvas + Full Studio Customizations)
  const wClass = compact ? "w-[290px] h-[435px]" : "w-[310px] h-[465px]";
  return (
    <div
      className={`${wClass} rounded-[22px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0`}
      style={{
        backgroundImage: "url('/idcard/front_template_web.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Custom Logo / Header Overlay only when customized, fully opaque white so template header never peeks through */}
      {hasCustomHeader && (
        <div className="absolute top-0 left-0 right-0 h-[18.2%] bg-white px-4 pt-2 pb-1 flex items-center gap-2.5 border-b border-zinc-100">
          <img src={logoSrc} alt="Logo" className="w-8 h-8 object-contain shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[9.5px] font-black uppercase truncate" style={{ color: accent }}>
              {data.headerTitle || "SAAMPARK"}
            </div>
            <div className="text-[6.5px] font-bold text-zinc-500 uppercase tracking-wider truncate">
              {data.headerSubtitle || "OFFICIAL IDENTITY CARD"}
            </div>
          </div>
        </div>
      )}

      {/* Circular Photo */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full overflow-hidden border-[3px] border-white shadow-md bg-white"
        style={{ top: "21.2%", width: "28.5%", height: "19%" }}
      >
        {photoSrc ? (
          <img src={photoSrc} alt={data.fullName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-sky-600 to-emerald-600 text-white font-black text-2xl flex items-center justify-center">
            {initials}
          </div>
        )}
      </div>

      {/* Employee Name */}
      <div
        className="absolute left-0 right-0 text-center px-4 flex items-center justify-center"
        style={{ top: "51.2%", height: "4%" }}
      >
        <h3 className="text-[12.5px] font-black text-[#0B1B36] tracking-tight uppercase truncate">
          {data.fullName}
        </h3>
      </div>

      {/* Designation Pill (respects Theme Accent Color when changed) */}
      <div
        className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none rounded-full"
        style={{
          top: "55.2%",
          width: "51.8%",
          height: "3.9%",
          backgroundColor: isDefaultNavy ? "transparent" : accent,
        }}
      >
        <span className="text-white font-extrabold text-[8px] uppercase tracking-wider truncate px-2">
          {data.designationLabel || "EMPLOYEE DESIGNATION"}
        </span>
      </div>

      {/* Primary 3-Row Info Grid */}
      <div
        className="absolute pointer-events-none flex flex-col justify-between"
        style={{ left: "44.5%", top: "61.0%", width: "50%", height: "10.0%" }}
      >
        <div className="text-[9px] font-bold text-[#0B1B36] truncate leading-none">{data.employeeCode}</div>
        <div className="text-[9px] font-bold text-[#0B1B36] truncate leading-none">{data.phone || "—"}</div>
        <div className="text-[8.5px] font-extrabold text-[#0B1B36] uppercase truncate leading-none">
          {data.designationLabel || "DESIGNATION"}
        </div>
      </div>

      {/* Optional Metadata Chips (opaque white pill over SCAN FOR CONTACT area so no text collides) */}
      {(dept || blood || valid || frontCustom.length > 0) && (
        <div
          className="absolute left-[14%] right-[14%] bg-white rounded-md py-0.5 px-1 flex flex-wrap items-center justify-center gap-1 shadow-2xs"
          style={{ top: data.showQrCode ? "84.6%" : "74.5%" }}
        >
          {dept && (
            <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[6px] font-extrabold uppercase truncate max-w-[110px]">
              {dept}
            </span>
          )}
          {blood && (
            <span className="px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[6px] font-extrabold">
              Blood: {blood}
            </span>
          )}
          {valid && (
            <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[#0B1B36] text-[6px] font-bold">
              Valid: {valid}
            </span>
          )}
          {frontCustom.slice(0, 2).map((cf, i) => (
            <span
              key={i}
              className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#0B1B36] text-[6px] font-bold truncate max-w-[110px]"
            >
              {cf.label}: {cf.value}
            </span>
          ))}
        </div>
      )}

      {/* QR Code */}
      {data.showQrCode && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center bg-white p-0.5 rounded-sm"
          style={{ top: "72.6%", width: "18.5%", height: "12.3%" }}
        >
          {data.qrDataUrl ? (
            <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
          ) : (
            <QrCode size={32} className="text-[#0B1B36]" />
          )}
        </div>
      )}

      {/* Footer Strip Note if customized */}
      {data.footerNote &&
        data.footerNote.trim().toUpperCase() !== "VERIFIED STAFF • AUTHORIZED PERSONNEL" && (
          <div className="absolute bottom-[1.5%] left-[6%] right-[6%] text-center">
            <span className="inline-block px-2 py-0.5 rounded-full bg-black/55 text-white text-[6px] font-bold tracking-wider uppercase truncate max-w-full">
              {data.footerNote}
            </span>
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

  if (isHorizontal) {
    const wClass = compact ? "w-[356px] h-[224px]" : "w-[420px] h-[265px]";
    return (
      <div
        className={`${wClass} rounded-[16px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between`}
      >
        {/* Top Row: Brand + Values */}
        <div className="px-4 pt-2.5 pb-1 flex items-center justify-between gap-2 border-b border-zinc-100 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img src={logoSrc} alt="Logo" className="w-6 h-6 object-contain shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="font-black text-[#0B1B36] text-[9.5px] uppercase truncate">
                {data.headerTitle || "SAAMPARK TECHNOLOGY & RESEARCH PVT. LTD."}
              </div>
              <div className="text-[5.5px] font-black uppercase tracking-wider">
                <span className="text-orange-500">INNOVATE</span> • <span className="text-sky-500">DEVELOP</span> •{" "}
                <span className="text-emerald-600">GROW</span>
              </div>
            </div>
          </div>
          <span
            className="px-2 py-0.5 rounded text-white text-[6.5px] font-black uppercase shrink-0"
            style={{ backgroundColor: accent }}
          >
            Guidelines &amp; Verify
          </span>
        </div>

        {/* Middle 2-Column Content */}
        <div className="flex-1 px-4 py-1.5 grid grid-cols-12 gap-3 min-h-0">
          {/* Left: Guidelines + Custom Back Fields */}
          <div className="col-span-8 flex flex-col justify-between min-h-0">
            <div className="bg-[#F3F7FA] border border-zinc-200 rounded-lg p-2 text-[6.3px] text-zinc-700 space-y-0.5">
              <div className="font-extrabold text-[#0B1B36] uppercase text-[6.5px] mb-0.5">
                Employee Guidelines
              </div>
              {data.backInstructions ? (
                <p className="leading-snug line-clamp-3">{data.backInstructions}</p>
              ) : (
                <>
                  <div>✓ Carry this ID card at all times within office premises.</div>
                  <div>✓ Non-transferable; report loss immediately to HR.</div>
                </>
              )}
              {backCustom.slice(0, 3).map((cf, i) => (
                <div key={i} className="flex justify-between pt-0.5 border-t border-zinc-200/70">
                  <span className="text-zinc-500">{cf.label}</span>
                  <strong className="text-[#0B1B36]">{cf.value}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Signature + QR */}
          <div className="col-span-4 flex flex-col items-center justify-between py-0.5">
            {data.showQrCode ? (
              <div className="w-12 h-12 bg-white border border-zinc-200 rounded p-0.5 flex items-center justify-center">
                {data.qrDataUrl ? (
                  <img src={data.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
                ) : (
                  <QrCode size={28} className="text-[#0B1B36]" />
                )}
              </div>
            ) : (
              <div />
            )}
            <div className="text-center w-full">
              {sigSrc && <img src={sigSrc} alt="Signature" className="h-5 mx-auto object-contain mb-0.5" />}
              <div className="border-t border-zinc-300 pt-0.5 text-[6px] font-bold text-[#0B1B36] truncate">
                {data.authorizedSignatory || "Authorized Signatory"}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dark Contact Footer */}
        <div
          className="relative text-white px-4 py-1.5 text-[6px] text-zinc-200 flex items-center justify-between gap-2 shrink-0"
          style={{ backgroundColor: "#07172E" }}
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-sky-500 to-blue-600" />
          <span className="truncate flex-1">{data.backAddress || data.branchName || "Head Office"}</span>
          <span className="shrink-0">{data.websiteUrl || "www.saamparktechnology.com"}</span>
          <span className="shrink-0 font-bold text-emerald-300">{data.emergencyHelpline || "+91 78118 64966"}</span>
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
      <div className="w-12 h-1.5 rounded-full bg-zinc-200 border border-zinc-300 mx-auto mt-2 shrink-0" />

      <div className="px-4 pt-1 pb-1 flex items-center gap-2.5 shrink-0">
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

      <div className="px-4 space-y-1 shrink-0">
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
            <Lightbulb size={10} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Vision</span>
            <p className="text-[6.5px] text-zinc-600">Empowering people and businesses through technology.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Rocket size={10} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Mission</span>
            <p className="text-[6.5px] text-zinc-600">Innovate solutions, create opportunities, build a better tomorrow.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Users size={10} />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-[8.5px] text-[#0B1B36]">Our Values</span>
            <p className="text-[6.5px] text-zinc-600">Integrity | Innovation | Growth | Customer Success</p>
          </div>
        </div>
      </div>

      <div className="px-4 shrink-0">
        <div
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md text-white text-[6.5px] font-black uppercase tracking-wider"
          style={{ backgroundColor: accent }}
        >
          <FileText size={8} />
          <span>Employee Guidelines</span>
        </div>
        <div className="bg-[#F3F7FA] border border-zinc-200 rounded-b-xl rounded-tr-xl p-2 space-y-0.5 text-[6px] text-zinc-700 font-medium">
          {[
            "Carry this ID card at all times within office premises.",
            "This ID card is non-transferable.",
            "Report loss or damage immediately to HR.",
          ].map((rule) => (
            <div key={rule} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0B1B36] text-white flex items-center justify-center text-[5.5px] font-black shrink-0">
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
              <MapPin size={8} className="text-sky-400 shrink-0 mt-0.5" />
              <span className="line-clamp-2 leading-tight">{data.backAddress || data.branchName || "Head Office"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Globe size={8} className="text-sky-400 shrink-0" />
              <span className="truncate">{data.websiteUrl || "www.saamparktechnology.com"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Mail size={8} className="text-sky-400 shrink-0" />
              <span className="truncate">{data.email || "info@saamparktechnology.com"}</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone size={8} className="text-sky-400 shrink-0" />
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
