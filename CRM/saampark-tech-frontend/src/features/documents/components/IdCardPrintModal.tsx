"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ExternalLink,
  FileText,
  Globe,
  Lightbulb,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Printer,
  Rocket,
  Users,
} from "lucide-react";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { escapeHtml, printHtmlDocument } from "@/common/utility/printHtml";
import { AppPopup } from "@/common/components/AppPopup";
import { DocumentPreviewSkeleton } from "@/common/components/Skeleton";
import { Button } from "@/common/components/ui/button";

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
      typeof ft.signatureImageUrl === "string" && ft.signatureImageUrl
        ? ft.signatureImageUrl
        : card.issuerBrand.signatureImageUrl || "",
    authorizedSignatory:
      typeof ft.authorizedSignatory === "string" && ft.authorizedSignatory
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
      typeof bt.emergencyHelpline === "string" && bt.emergencyHelpline
        ? bt.emergencyHelpline
        : card.issuerBrand.supportPhone || card.employee.branch.phone || "+91 78118 64966",
    frontCustom: customFields.filter((f) => f.side === "FRONT" && (f.label || f.value)),
    backCustom: customFields.filter((f) => f.side === "BACK" && (f.label || f.value)),
  };
}

function buildIdCardPrintHtml(card: IdCardDetail): string {
  const t = resolveCardTheme(card);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const frontBgUrl = `${origin}/idcard/front_template_web.png`;
  const logoSrc = t.logoUrl ? resolveUploadUrl(t.logoUrl) : `${origin}/saampark-logo.png`;
  const photoSrc =
    card.holderPhotoUrl || card.employee.user.avatarUrl
      ? resolveUploadUrl(card.holderPhotoUrl || card.employee.user.avatarUrl!)
      : "";
  const initials = card.employee.user.fullName.slice(0, 2).toUpperCase();
  const phone = card.emergencyPhone || card.employee.user.phone || card.issuerBrand.supportPhone || "—";
  const website = card.issuerBrand.websiteUrl || "www.saamparktechnology.com";
  const email = "info@saamparktechnology.com";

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
  .front { background-image: url('${escapeHtml(frontBgUrl)}'); background-size: cover; background-position: center; }
  .photo-wrap { position: absolute; left: 50%; transform: translateX(-50%); top: 21.2%; width: 28.5%; height: 19%; border-radius: 999px; overflow: hidden; border: 2px solid #fff; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,0.18); display: flex; align-items: center; justify-content: center; }
  .photo-wrap img { width: 100%; height: 100%; object-fit: cover; }
  .photo-fb { width: 100%; height: 100%; background: linear-gradient(135deg,#4338ca,#0284c7,#059669); color: #fff; font-weight: 900; font-size: 13pt; display: flex; align-items: center; justify-content: center; }
  .f-name { position: absolute; left: 4%; right: 4%; top: 51.2%; height: 4%; text-align: center; font-size: 8pt; font-weight: 900; color: #0B1B36; text-transform: uppercase; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .f-pill { position: absolute; left: 50%; transform: translateX(-50%); top: 55.2%; width: 51.8%; height: 3.9%; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 5.3pt; text-transform: uppercase; letter-spacing: 0.05em; }
  .f-grid { position: absolute; left: 44.5%; top: 61.2%; width: 50%; height: 10.4%; display: flex; flex-direction: column; justify-content: space-between; font-size: 5.8pt; font-weight: 700; color: #0B1B36; }
  .f-qr { position: absolute; left: 50%; transform: translateX(-50%); top: 72.6%; width: 18.5%; height: 12.3%; background: #fff; padding: 0.5mm; border-radius: 1mm; }
  .f-qr img { width: 100%; height: 100%; object-fit: contain; }
  .back { display: flex; flex-direction: column; justify-content: space-between; }
  .slot { width: 10mm; height: 1.6mm; border-radius: 999px; background: #e4e4e7; border: 1px solid #d4d4d8; margin: 1.6mm auto 0; }
  .b-head { padding: 1mm 3.5mm; display: flex; align-items: center; gap: 2mm; }
  .b-head img { width: 7mm; height: 7mm; object-fit: contain; }
  .b-vals { padding: 0 3.5mm; display: flex; flex-direction: column; gap: 1.3mm; font-size: 5pt; }
  .b-val-row { display: flex; align-items: flex-start; gap: 1.8mm; }
  .b-dot { width: 4.5mm; height: 4.5mm; border-radius: 999px; color: #fff; font-weight: 900; font-size: 5.5pt; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .b-guide { padding: 0 3.5mm; }
  .b-tab { display: inline-block; background: #0B1B36; color: #fff; font-size: 4.8pt; font-weight: 900; text-transform: uppercase; padding: 0.5mm 2mm; border-radius: 1.2mm 1.2mm 0 0; }
  .b-box { background: #F3F7FA; border: 0.5px solid #e4e4e7; border-radius: 0 2mm 2mm 2mm; padding: 1.6mm 2mm; font-size: 4.6pt; color: #3f3f46; line-height: 1.35; }
  .b-foot { position: relative; background: #07172E; color: #e4e4e7; padding: 2.4mm 3.5mm 2mm; display: flex; align-items: center; justify-content: space-between; gap: 2mm; font-size: 4.6pt; }
  .b-bar { position: absolute; top: 0; left: 0; right: 0; height: 0.8mm; background: linear-gradient(90deg, #10b981, #0ea5e9, #2563eb); }
  .b-qr { width: 11.5mm; height: 11.5mm; background: #fff; padding: 0.6mm; border-radius: 1mm; flex-shrink: 0; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card front">
      <div class="photo-wrap">
        ${photoSrc ? `<img src="${escapeHtml(photoSrc)}" />` : `<div class="photo-fb">${escapeHtml(initials)}</div>`}
      </div>
      <div class="f-name">${escapeHtml(card.employee.user.fullName)}</div>
      <div class="f-pill">${escapeHtml(card.designationLabel)}</div>
      <div class="f-grid">
        <div>${escapeHtml(card.employee.employeeCode)}</div>
        <div>${escapeHtml(phone)}</div>
        <div style="text-transform:uppercase;font-weight:800;">${escapeHtml(card.designationLabel)}</div>
      </div>
      ${t.showQrCode ? `<div class="f-qr"><img src="${card.qrDataUrl}" /></div>` : ""}
    </div>

    <div class="card back">
      <div class="slot"></div>
      <div class="b-head">
        <img src="${escapeHtml(logoSrc)}" alt="Logo" />
        <div>
          <div style="font-weight:900;font-size:8pt;color:#0B1B36;">SAAMPARK <sup style="font-size:4.5pt;">TM</sup></div>
          <div style="font-weight:700;font-size:4.2pt;color:#0B1B36;letter-spacing:0.06em;">${escapeHtml(t.headerSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED")}</div>
          <div style="font-weight:900;font-size:3.8pt;margin-top:0.3mm;"><span style="color:#f97316;">— INNOVATE</span> <span style="color:#0ea5e9;">• DEVELOP</span> <span style="color:#059669;">• GROW —</span></div>
        </div>
      </div>
      <div class="b-vals">
        <div class="b-val-row"><div class="b-dot" style="background:#f97316;">V</div><div><b>Our Vision —</b><br/>Empowering people and businesses through technology.</div></div>
        <div class="b-val-row"><div class="b-dot" style="background:#2563eb;">M</div><div><b>Our Mission —</b><br/>Innovate solutions, create opportunities, build a better tomorrow.</div></div>
        <div class="b-val-row"><div class="b-dot" style="background:#059669;">★</div><div><b>Our Values —</b><br/>Integrity | Innovation | Growth | Customer Success</div></div>
      </div>
      <div class="b-guide">
        <div class="b-tab">Employee Guidelines</div>
        <div class="b-box">
          <div>✓ Carry this ID card at all times within office premises.</div>
          <div>✓ This ID card is non-transferable.</div>
          <div>✓ Report loss or damage immediately to HR.</div>
          <div>✓ Use of this card is subject to company policies.</div>
          <div>✓ On leaving the organization, this card must be returned.</div>
          ${t.backCustom.map((cf) => `<div>• <b>${escapeHtml(cf.label)}:</b> ${escapeHtml(cf.value)}</div>`).join("")}
        </div>
      </div>
      <div class="b-foot">
        <div class="b-bar"></div>
        <div style="flex:1;min-width:0;line-height:1.45;">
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

  const theme = card ? resolveCardTheme(card) : null;
  const phone = card?.emergencyPhone || card?.employee.user.phone || card?.issuerBrand.supportPhone || "—";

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
            <Button size="sm" onClick={() => printHtmlDocument(buildIdCardPrintHtml(card), `IDCard-${card.cardNumber}`)}>
              <Printer size={13} /> Print Front &amp; Back PDF
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !card || !theme ? (
        <DocumentPreviewSkeleton />
      ) : (
        <div className="flex flex-col md:flex-row items-center justify-center gap-7 py-2">
          {/* FRONT SIDE (CRM2 Graphic Canvas) */}
          <div
            className="w-[310px] h-[465px] rounded-[22px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0"
            style={{
              backgroundImage: "url('/idcard/front_template_web.png')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }}
          >
            <div
              className="absolute left-1/2 -translate-x-1/2 rounded-full overflow-hidden border-[3px] border-white shadow-md bg-white"
              style={{ top: "21.2%", width: "28.5%", height: "19%" }}
            >
              {card.holderPhotoUrl || card.employee.user.avatarUrl ? (
                <img
                  src={resolveUploadUrl(card.holderPhotoUrl || card.employee.user.avatarUrl!)}
                  alt={card.employee.user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-700 via-sky-600 to-emerald-600 text-white font-black text-2xl flex items-center justify-center">
                  {card.employee.user.fullName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className="absolute left-0 right-0 text-center px-4 flex items-center justify-center" style={{ top: "51.2%", height: "4%" }}>
              <h3 className="text-[13px] font-black text-[#0B1B36] tracking-tight uppercase truncate">
                {card.employee.user.fullName}
              </h3>
            </div>

            <div
              className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
              style={{ top: "55.2%", width: "51.8%", height: "3.9%" }}
            >
              <span className="text-white font-extrabold text-[8.5px] uppercase tracking-wider truncate px-2">
                {card.designationLabel}
              </span>
            </div>

            <div
              className="absolute pointer-events-none flex flex-col justify-between"
              style={{ left: "44.5%", top: "61.2%", width: "50%", height: "10.4%" }}
            >
              <div className="flex items-center text-[9.5px] font-bold text-[#0B1B36] truncate leading-tight">
                <span>{card.employee.employeeCode}</span>
              </div>
              <div className="flex items-center text-[9.5px] font-bold text-[#0B1B36] truncate leading-tight">
                <span>{phone}</span>
              </div>
              <div className="flex items-center text-[9px] font-extrabold text-[#0B1B36] uppercase truncate leading-tight">
                <span>{card.designationLabel}</span>
              </div>
            </div>

            {theme.showQrCode && (
              <div
                className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center bg-white p-0.5 rounded-sm"
                style={{ top: "72.6%", width: "18.5%", height: "12.3%" }}
              >
                <img src={card.qrDataUrl} alt="QR" className="w-full h-full object-contain" />
              </div>
            )}
          </div>

          {/* BACK SIDE (CRM2 Exact Layout) */}
          <div className="w-[310px] h-[465px] rounded-[22px] overflow-hidden bg-white text-zinc-900 shadow-2xl border border-zinc-200 relative select-none shrink-0 flex flex-col justify-between">
            <div className="w-12 h-1.5 rounded-full bg-zinc-200 border border-zinc-300 mx-auto mt-2 shrink-0" />

            <div className="px-4 pt-1 pb-1.5 flex items-center gap-2.5 shrink-0">
              <img
                src={theme.logoUrl ? resolveUploadUrl(theme.logoUrl) : "/saampark-logo.png"}
                alt="Saampark Logo"
                className="w-8 h-8 object-contain"
              />
              <div className="leading-tight min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-black text-[#0B1B36] text-[12px] tracking-tight">SAAMPARK</span>
                  <span className="text-[6.5px] font-bold text-[#0B1B36] -mt-1">TM</span>
                </div>
                <span className="block font-bold text-[6px] tracking-wider text-[#0B1B36] uppercase truncate">
                  {theme.headerSubtitle || "TECHNOLOGY & RESEARCH PRIVATE LIMITED"}
                </span>
                <div className="flex items-center gap-1 pt-0.5 text-[5px] font-black uppercase tracking-wider">
                  <span className="text-orange-500">— INNOVATE</span>
                  <span className="text-sky-500">• DEVELOP</span>
                  <span className="text-emerald-600">• GROW —</span>
                </div>
              </div>
            </div>

            <div className="px-4 space-y-1.5 shrink-0">
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center shrink-0">
                  <Lightbulb size={11} />
                </div>
                <div className="leading-tight">
                  <span className="font-extrabold text-[9px] text-[#0B1B36]">Our Vision</span>
                  <p className="text-[7px] text-zinc-600">Empowering people and businesses through technology.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Rocket size={11} />
                </div>
                <div className="leading-tight">
                  <span className="font-extrabold text-[9px] text-[#0B1B36]">Our Mission</span>
                  <p className="text-[7px] text-zinc-600">Innovate solutions, create opportunities, build a better tomorrow.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Users size={11} />
                </div>
                <div className="leading-tight">
                  <span className="font-extrabold text-[9px] text-[#0B1B36]">Our Values</span>
                  <p className="text-[7px] text-zinc-600">Integrity | Innovation | Growth | Customer Success</p>
                </div>
              </div>
            </div>

            <div className="px-4 shrink-0">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-t-md bg-[#0B1B36] text-white text-[7px] font-black uppercase tracking-wider">
                <FileText size={8} />
                <span>Employee Guidelines</span>
              </div>
              <div className="bg-[#F3F7FA] border border-zinc-200 rounded-b-xl rounded-tr-xl p-2 space-y-0.5 text-[6.5px] text-zinc-700 font-medium">
                {[
                  "Carry this ID card at all times within office premises.",
                  "This ID card is non-transferable.",
                  "Report loss or damage immediately to HR.",
                  "Use of this card is subject to company policies.",
                  "On leaving the organization, this card must be returned.",
                ].map((rule) => (
                  <div key={rule} className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0B1B36] text-white flex items-center justify-center text-[6px] font-black shrink-0">
                      ✓
                    </span>
                    <span>{rule}</span>
                  </div>
                ))}
                {theme.backCustom.map((cf, i) => (
                  <div key={i} className="flex justify-between pt-0.5 border-t border-zinc-200/70">
                    <span className="text-zinc-500">{cf.label}</span>
                    <strong className="text-[#0B1B36]">{cf.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative bg-[#07172E] text-white px-4 pt-3 pb-2 rounded-b-[22px] shrink-0">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-sky-500 to-blue-600" />
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5 text-[6.5px] text-zinc-200 flex-1 min-w-0">
                  <div className="flex items-start gap-1">
                    <MapPin size={8} className="text-sky-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2 leading-tight">{theme.backAddress}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Globe size={8} className="text-sky-400 shrink-0" />
                    <span className="truncate">{card.issuerBrand.websiteUrl || "www.saamparktechnology.com"}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Mail size={8} className="text-sky-400 shrink-0" />
                    <span className="truncate">info@saamparktechnology.com</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Phone size={8} className="text-sky-400 shrink-0" />
                    <span className="truncate">{theme.emergencyHelpline}</span>
                  </div>
                </div>
                {theme.showQrCode && (
                  <div className="w-12 h-12 bg-white p-0.5 rounded shrink-0">
                    <img src={card.qrDataUrl} alt="Verify QR" className="w-full h-full object-contain" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppPopup>
  );
}
