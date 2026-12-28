"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, Printer } from "lucide-react";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { downloadHtmlDocument, escapeHtml, printHtmlDocument } from "@/common/utility/printHtml";
import { AppPopup } from "@/common/components/AppPopup";
import { DocumentPreviewSkeleton } from "@/common/components/Skeleton";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";

interface LetterDetail {
  id: string;
  letterNo: string;
  letterType: string;
  recipientName: string;
  subject: string;
  bodyHtml: string;
  issuedDate: string;
  status: string;
  publicVerifyToken: string;
  issuerBrand: {
    companyName: string;
    cin: string | null;
    gstin: string | null;
    addressLine: string | null;
    supportPhone: string | null;
    supportEmail: string | null;
    websiteUrl: string | null;
    logoUrl: string | null;
    signatureImageUrl: string | null;
    companyStampUrl: string | null;
    authorizedSignatory: string;
    authorizedSignatoryTitle: string;
  };
  verifyUrl: string;
  qrDataUrl: string;
}

function buildLetterPrintHtml(ltr: LetterDetail): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const logoSrc = ltr.issuerBrand.logoUrl ? resolveUploadUrl(ltr.issuerBrand.logoUrl) : `${origin}/saampark-logo.png`;
  const stampSrc = ltr.issuerBrand.companyStampUrl ? resolveUploadUrl(ltr.issuerBrand.companyStampUrl) : "";
  const sigSrc = ltr.issuerBrand.signatureImageUrl ? resolveUploadUrl(ltr.issuerBrand.signatureImageUrl) : "";
  const issuedStr = new Date(ltr.issuedDate).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "2-digit" });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ltr.letterNo)} - ${escapeHtml(ltr.subject)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; font-size: 10.5pt; line-height: 1.6; font-variant-numeric: tabular-nums; font-feature-settings: "zero" 0, "tnum" 1; background: #fff; }
  .sheet { min-height: 274mm; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; position: relative; background: #fff; }
  .top-bar { height: 6px; background: linear-gradient(90deg, #07172E 0%, #1d4ed8 55%, #10b981 100%); }
  .inner { padding: 18px 24px 16px; position: relative; z-index: 2; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f2347; padding-bottom: 12px; margin-bottom: 16px; gap: 14px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { height: 50px; max-width: 130px; object-fit: contain; }
  .co { font-size: 14pt; font-weight: 900; color: #0f2347; text-transform: uppercase; letter-spacing: 0.02em; }
  .tag { font-size: 7.5pt; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; margin-top: 2px; }
  .sub { font-size: 8pt; color: #475569; margin-top: 2px; }
  .ref-card { background: #0B1B36; color: #fff; border-radius: 8px; padding: 8px 14px; text-align: right; min-width: 155px; }
  .ref-type { font-size: 7.5pt; font-weight: 800; color: #6ee7b7; text-transform: uppercase; letter-spacing: 0.08em; }
  .ref-no { font-size: 10pt; font-weight: 900; margin-top: 2px; }
  .ref-date { font-size: 8pt; color: #cbd5e1; margin-top: 2px; }
  .to-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #1d4ed8; border-radius: 6px; padding: 10px 14px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; font-size: 9.5pt; }
  .subj { background: linear-gradient(90deg, #eef2ff 0%, #f8fafc 100%); border-left: 4px solid #0f2347; padding: 10px 14px; font-weight: 800; font-size: 10.5pt; color: #0f2347; border-radius: 0 6px 6px 0; margin-bottom: 16px; }
  .body { font-size: 10.5pt; color: #1e293b; min-height: 112mm; position: relative; }
  .body p { margin-bottom: 10px; }
  .sig-row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 20px; padding: 14px 24px 12px; border-top: 1px solid #e2e8f0; }
  .sig-box img.stamp { height: 58px; width: 58px; object-fit: contain; margin-right: 10px; }
  .sig-box img.sig { height: 42px; max-width: 140px; object-fit: contain; }
  .qr-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 5px; background: #fff; text-align: center; }
  .qr { width: 68px; height: 68px; display: block; }
  .foot { background: #07172E; color: #cbd5e1; padding: 10px 24px; text-align: center; font-size: 8pt; border-top: 3px solid #10b981; }
</style>
</head>
<body>
<div class="sheet">
  <div>
    <div class="top-bar"></div>
    <div class="inner">
      <div class="head">
        <div class="brand">
          <img src="${escapeHtml(logoSrc)}" alt="Logo" />
          <div>
            <div class="co">${escapeHtml(ltr.issuerBrand.companyName)}</div>
            <div class="tag"><span style="color:#f97316;">INNOVATE</span> • <span style="color:#0284c7;">DEVELOP</span> • <span style="color:#059669;">GROW</span></div>
            <div class="sub">${escapeHtml([ltr.issuerBrand.cin ? `CIN: ${ltr.issuerBrand.cin}` : null, ltr.issuerBrand.gstin ? `GSTIN: ${ltr.issuerBrand.gstin}` : null].filter(Boolean).join(" • "))}</div>
          </div>
        </div>
        <div class="ref-card">
          <div class="ref-type">${escapeHtml(ltr.letterType.replaceAll("_", " "))}</div>
          <div class="ref-no">${escapeHtml(ltr.letterNo)}</div>
          <div class="ref-date">Date: ${escapeHtml(issuedStr)}</div>
        </div>
      </div>

      <div class="to-box">
        <div><span style="font-size:8pt;font-weight:800;color:#475569;text-transform:uppercase;display:block;">Addressed To</span><strong style="font-size:11pt;color:#0f2347;">${escapeHtml(ltr.recipientName)}</strong></div>
        <div style="text-align:right;font-size:8.5pt;color:#475569;">Status: <b style="color:#059669;">${escapeHtml(ltr.status)}</b></div>
      </div>

      <div class="subj">Subject: ${escapeHtml(ltr.subject)}</div>

      <div class="body">${ltr.bodyHtml}</div>
    </div>
  </div>

  <div>
    <div class="sig-row">
      <div class="sig-box">
        <div style="display:flex;align-items:center;margin-bottom:6px;">
          ${stampSrc ? `<img src="${escapeHtml(stampSrc)}" class="stamp" />` : ""}
          ${sigSrc ? `<img src="${escapeHtml(sigSrc)}" class="sig" />` : ""}
        </div>
        <div style="font-size:7.5pt;font-weight:800;color:#059669;margin-bottom:2px;">✓ DIGITALLY AUTHORIZED</div>
        <div style="font-weight:800;font-size:10pt;color:#0f2347;">${escapeHtml(ltr.issuerBrand.authorizedSignatory)}</div>
        <div style="font-size:8.5pt;color:#64748b;">${escapeHtml(ltr.issuerBrand.authorizedSignatoryTitle)} • ${escapeHtml(ltr.issuerBrand.companyName)}</div>
      </div>
      <div class="qr-box">
        <img src="${ltr.qrDataUrl}" class="qr" />
        <div style="font-size:6.5pt;font-weight:800;color:#0f2347;margin-top:3px;">SCAN TO VERIFY</div>
      </div>
    </div>

    <div class="foot">
      ${escapeHtml([ltr.issuerBrand.addressLine, ltr.issuerBrand.supportPhone, ltr.issuerBrand.supportEmail, ltr.issuerBrand.websiteUrl].filter(Boolean).join(" • "))}
    </div>
  </div>
</div>
</body>
</html>`;
}

export function LetterPrintModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: ltr, isLoading } = useQuery({
    queryKey: ["doc-letter-detail", id],
    enabled: Boolean(id),
    queryFn: async () => (await apiClient.get<LetterDetail>(`/api/documents/letters/${id}`)).data,
  });

  return (
    <AppPopup
      visible={Boolean(id)}
      onClose={onClose}
      title={ltr ? `Official Letterhead — ${ltr.letterNo}` : "Official Letter Preview"}
      subtitle="Branded A4 Letterhead with Authorized Signatory, Seal & Cryptographic Verification QR."
      size="xl"
      footer={
        ltr ? (
          <>
            <Button variant="secondary" size="sm" onClick={() => window.open(`/public/verify?token=${encodeURIComponent(ltr.publicVerifyToken)}`, "_blank", "noopener,noreferrer")}>
              <ExternalLink size={13} /> Open Public Verify
            </Button>
            <Button variant="secondary" size="sm" onClick={() => downloadHtmlDocument(buildLetterPrintHtml(ltr), `Letter-${ltr.letterNo}`)}>
              <Download size={13} /> Download
            </Button>
            <Button size="sm" onClick={() => printHtmlDocument(buildLetterPrintHtml(ltr), `Letter-${ltr.letterNo}`)}>
              <Printer size={13} /> Print A4 Letterhead PDF
            </Button>
          </>
        ) : undefined
      }
    >
      {isLoading || !ltr ? (
        <DocumentPreviewSkeleton />
      ) : (
        <div className="bg-white text-slate-900 border border-slate-200 rounded-xl overflow-hidden shadow-xl text-xs">
          <div className="h-1.5 bg-gradient-to-r from-[#07172E] via-blue-600 to-emerald-500" />
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b-2 border-[#0f2347] pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={ltr.issuerBrand.logoUrl ? resolveUploadUrl(ltr.issuerBrand.logoUrl) : "/saampark-logo.png"}
                  alt="Logo"
                  className="h-12 object-contain"
                />
                <div>
                  <p className="text-base font-black uppercase text-[#0f2347]">{ltr.issuerBrand.companyName}</p>
                  <p className="text-[9.5px] font-extrabold tracking-widest uppercase">
                    <span className="text-orange-500">INNOVATE</span> • <span className="text-sky-600">DEVELOP</span> • <span className="text-emerald-600">GROW</span>
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{[ltr.issuerBrand.cin ? `CIN: ${ltr.issuerBrand.cin}` : null, ltr.issuerBrand.gstin ? `GSTIN: ${ltr.issuerBrand.gstin}` : null].filter(Boolean).join(" • ")}</p>
                </div>
              </div>
              <div className="bg-[#0B1B36] text-white rounded-lg px-3.5 py-2 text-right">
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">{ltr.letterType.replaceAll("_", " ")}</p>
                <p className="font-mono font-bold text-xs mt-0.5">{ltr.letterNo}</p>
                <p className="text-[10px] text-slate-300">{new Date(ltr.issuedDate).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 border-l-4 border-l-blue-600 rounded-md p-3 flex flex-wrap justify-between items-center gap-2">
              <div>
                <span className="block text-[9.5px] font-bold uppercase text-slate-500">Addressed To</span>
                <strong className="text-sm text-[#0f2347]">{ltr.recipientName}</strong>
              </div>
              <Badge tone="emerald">{ltr.status}</Badge>
            </div>

            <div className="p-3 bg-gradient-to-r from-indigo-50 to-slate-50 border-l-4 border-[#0f2347] rounded-r-md font-extrabold text-sm text-[#0f2347]">
              Subject: {ltr.subject}
            </div>

            <div className="prose prose-sm max-w-none text-slate-800 min-h-[160px]" dangerouslySetInnerHTML={{ __html: ltr.bodyHtml }} />

            <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-between items-end gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  {ltr.issuerBrand.companyStampUrl && <img src={resolveUploadUrl(ltr.issuerBrand.companyStampUrl)} alt="Stamp" className="h-14 w-14 object-contain" />}
                  {ltr.issuerBrand.signatureImageUrl && <img src={resolveUploadUrl(ltr.issuerBrand.signatureImageUrl)} alt="Signature" className="h-10 object-contain" />}
                </div>
                <p className="text-[9.5px] font-extrabold text-emerald-600">✓ DIGITALLY AUTHORIZED</p>
                <p className="font-extrabold text-[#0f2347]">{ltr.issuerBrand.authorizedSignatory}</p>
                <p className="text-[10.5px] text-slate-500">{ltr.issuerBrand.authorizedSignatoryTitle}</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-1.5 bg-white text-center">
                <img src={ltr.qrDataUrl} alt="Letter QR" className="w-20 h-20 object-contain" />
                <p className="text-[8.5px] font-bold text-[#0f2347] mt-1">SCAN TO VERIFY</p>
              </div>
            </div>
          </div>
          <div className="bg-[#07172E] text-slate-300 border-t-2 border-emerald-500 px-6 py-2.5 text-center text-[10px]">
            {[ltr.issuerBrand.addressLine, ltr.issuerBrand.supportPhone, ltr.issuerBrand.supportEmail, ltr.issuerBrand.websiteUrl].filter(Boolean).join(" • ")}
          </div>
        </div>
      )}
    </AppPopup>
  );
}
