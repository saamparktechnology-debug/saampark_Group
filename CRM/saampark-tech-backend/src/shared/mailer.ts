import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { EmailPurpose, PrismaClient, SmtpScopeLevel } from "@prisma/client";
import { decryptSecret } from "./crypto";

function resolveTenantLogoAttachment(): {
  imgSrc: string;
  attachments: Array<{ filename: string; path: string; cid: string }>;
} {
  const candidates = [
    path.resolve(process.cwd(), "../saampark-tech-frontend/public/saampark-logo.png"),
    "/var/www/Saampark-Group/CRM/saampark-tech-frontend/public/saampark-logo.png",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return {
        imgSrc: "cid:saampark-logo",
        attachments: [{ filename: "saampark-logo.png", path: p, cid: "saampark-logo" }],
      };
    }
  }
  return { imgSrc: "https://crm.saamparktechnology.com/saampark-logo.png", attachments: [] };
}

/**
 * Deterministic SMTP resolution hierarchy:
 * 1. Sub-Branch (exact purpose) -> Sub-Branch (DEFAULT)
 * 2. Branch (exact purpose)     -> Branch (DEFAULT)
 * 3. Company (exact purpose)    -> Company (DEFAULT)
 */
export async function resolveBranchSmtp(
  db: PrismaClient,
  params: { branchId?: string | null; subBranchId?: string | null; purpose?: EmailPurpose }
) {
  const purpose = params.purpose ?? EmailPurpose.DEFAULT;
  const candidates: Array<{ scopeKey: string; scopeLevel: SmtpScopeLevel; purpose: EmailPurpose }> = [];

  if (params.subBranchId) {
    candidates.push({ scopeKey: `SUB_BRANCH:${params.subBranchId}`, scopeLevel: SmtpScopeLevel.SUB_BRANCH, purpose });
    if (purpose !== EmailPurpose.DEFAULT) {
      candidates.push({ scopeKey: `SUB_BRANCH:${params.subBranchId}`, scopeLevel: SmtpScopeLevel.SUB_BRANCH, purpose: EmailPurpose.DEFAULT });
    }
  }
  if (params.branchId) {
    candidates.push({ scopeKey: `BRANCH:${params.branchId}`, scopeLevel: SmtpScopeLevel.BRANCH, purpose });
    if (purpose !== EmailPurpose.DEFAULT) {
      candidates.push({ scopeKey: `BRANCH:${params.branchId}`, scopeLevel: SmtpScopeLevel.BRANCH, purpose: EmailPurpose.DEFAULT });
    }
  }
  candidates.push({ scopeKey: "COMPANY", scopeLevel: SmtpScopeLevel.COMPANY, purpose });
  if (purpose !== EmailPurpose.DEFAULT) {
    candidates.push({ scopeKey: "COMPANY", scopeLevel: SmtpScopeLevel.COMPANY, purpose: EmailPurpose.DEFAULT });
  }

  for (const c of candidates) {
    const cfg = await db.smtpConfig.findFirst({
      where: { scopeKey: c.scopeKey, purpose: c.purpose, isActive: true },
    });
    if (cfg) return cfg;
  }
  return null;
}

function wrapSaamparkTenantEmailHtml(params: {
  companyName: string;
  branchLabel?: string | null;
  subject: string;
  bodyHtml: string;
  supportEmail: string;
  websiteUrl?: string | null;
  templateCode?: string;
  logoSrc?: string;
}) {
  const site = params.websiteUrl || "https://crm.saamparktechnology.com";
  const logoSrc = params.logoSrc || "https://crm.saamparktechnology.com/saampark-logo.png";
  const code = (params.templateCode || "").toUpperCase();
  const subLower = params.subject.toLowerCase();

  const isBirthday = code.includes("BIRTHDAY") || subLower.includes("birthday");
  const isReceipt = code.includes("RECEIPT") || subLower.includes("payment receipt") || subLower.includes("payment received");
  const isRenewal = !code.includes("STOPPED") && (code.includes("RENEWAL") || code.includes("DOMAIN") || code.includes("HOSTING") || code.includes("SSL") || code.includes("AMC") || subLower.includes("renewal") || subLower.includes("expir"));
  const isReminder = !isRenewal && (code.includes("REMINDER") || code.includes("STOPPED") || subLower.includes("due reminder") || subLower.includes("overdue") || subLower.includes("service stopped"));
  const isInvoice = !isReceipt && (code.includes("INVOICE") || subLower.includes("invoice"));
  const isProposal = code.includes("PROPOSAL") || code.includes("QUOTATION") || subLower.includes("proposal") || subLower.includes("quotation");
  const isDigitalMarketing = code.includes("DIGITAL_MARKETING") || code.includes("CAMPAIGN") || code.includes("SEO") || code.includes("SMM") || code.includes("DELIVERABLE") || code.includes("ENGAGEMENT") || code.includes("MARKETING") || subLower.includes("digital marketing") || subLower.includes("campaign") || subLower.includes("performance report");
  const isProject = code.includes("PROJECT") || code.includes("MILESTONE") || code.includes("CERTIFICATE") || code.includes("TASK") || subLower.includes("milestone") || subLower.includes("certificate");
  const isTicket = code.includes("TICKET") || code.includes("SUPPORT") || subLower.includes("ticket");
  const isHrPayroll = code.includes("PAYSLIP") || code.includes("SALARY") || code.includes("PAYROLL") || code.includes("LEAVE") || code.includes("KYC") || subLower.includes("payslip") || subLower.includes("kyc");
  const isOrder = code.includes("ORDER") || code.includes("ENQUIRY") || code.includes("STOREFRONT") || subLower.includes("order") || subLower.includes("enquiry");
  const isOtp = code.includes("OTP") || subLower.includes("otp");
  const isWelcome = code.includes("WELCOME") || subLower.includes("welcome");

  const branchLineTeal = params.branchLabel
    ? `<div style="margin-top:3px;font-size:11px;font-weight:700;color:#0f766e;">Branch: ${params.branchLabel}</div>`
    : "";
  const branchLineRose = params.branchLabel
    ? `<div style="margin-top:3px;font-size:11px;font-weight:700;color:#be123c;">Branch: ${params.branchLabel}</div>`
    : "";
  const branchPillDark = params.branchLabel
    ? `<div style="margin-top:6px;display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.3);color:#f0f9ff;font-size:10.5px;font-weight:700;">Branch: ${params.branchLabel}</div>`
    : "";

  if (isDigitalMarketing) {
    // Layout F: Digital Marketing & Growth Analytics Card (Dark Cyan-Violet Command Header)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:630px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #0f766e;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#090d16 0%,#111c33 52%,#0f766e 100%);padding:26px 30px;border-bottom:3px solid #2dd4bf;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;"><img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#67e8f9;">Digital Marketing • Growth Desk</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:rgba(255,255,255,0.14);border:1px solid rgba(103,232,249,0.45);color:#ecfeff;padding:6px 12px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Campaign Report</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:18px;font-weight:800;color:#0e7490;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f0fdfa;border-top:1px solid #cffafe;padding:15px 28px;text-align:center;font-size:11.5px;color:#0e7490;">
              <div style="font-weight:700;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Growth &amp; Campaign Desk: <a href="mailto:${params.supportEmail}" style="color:#0891b2;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#0891b2;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isRenewal) {
    // Layout G: Domain, Hosting, SSL & AMC Renewal Shield Card (Amber-Charcoal)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #b45309;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#18181b 0%,#451a03 58%,#b45309 100%);padding:24px 28px;border-bottom:3px solid #f59e0b;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:50px;"><img src="${logoSrc}" alt="Saampark" style="height:42px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#fcd34d;">Infrastructure &amp; Renewal Alert</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:#fef3c7;color:#92400e;padding:6px 12px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;">Renewal Due</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17.5px;font-weight:800;color:#92400e;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#fffbeb;border-top:1px solid #fde68a;padding:15px 28px;text-align:center;font-size:11.5px;color:#92400e;">
              <div style="font-weight:700;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${params.supportEmail}" style="color:#b45309;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#b45309;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isProject) {
    // Layout H: Project Milestone, Handover & Completion Certificate Card (Royal Slate & Gold)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #0369a1;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#090d16 0%,#0f2347 55%,#0369a1 100%);padding:25px 28px;border-bottom:3px solid #38bdf8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;"><img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#7dd3fc;">Project Delivery &amp; Milestones</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#d97706);color:#ffffff;padding:6px 12px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;">Delivery Desk</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:15px 28px;text-align:center;font-size:11.5px;color:#475569;">
              <div style="font-weight:700;color:#0f172a;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${params.supportEmail}" style="color:#0284c7;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#0284c7;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isTicket) {
    // Layout I: Helpdesk & Support Ticket Update Card (Sky-Blue Left Stripe)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;border-left:7px solid #0284c7;border-bottom:5px solid #0369a1;box-shadow:0 24px 48px rgba(15,23,42,0.15),0 8px 18px rgba(15,23,42,0.07);">
          <tr>
            <td style="padding:20px 26px;border-bottom:1px solid #e0f2fe;background:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:48px;"><img src="${logoSrc}" alt="Saampark" style="height:40px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:10px;">
                    <div style="font-size:13px;font-weight:800;color:#0c4a6e;text-transform:uppercase;">${params.companyName}</div>
                    ${params.branchLabel ? `<div style="margin-top:3px;font-size:11px;font-weight:700;color:#0284c7;">Branch: ${params.branchLabel}</div>` : ""}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:#e0f2fe;color:#0369a1;border:1px solid #7dd3fc;padding:5px 11px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Support Ticket</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0c4a6e;margin-bottom:12px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f0f9ff;border-top:1px solid #e0f2fe;padding:14px 26px;text-align:center;font-size:11.5px;color:#0369a1;">
              ${params.companyName} • <a href="mailto:${params.supportEmail}" style="color:#0284c7;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#0284c7;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isHrPayroll) {
    // Layout J: HR, Payroll, Payslip & KYC Verification Card (Corporate Navy-Emerald)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #1e3a8a;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0a1628 0%,#172554 55%,#1e40af 100%);padding:22px 28px;border-bottom:3px solid #60a5fa;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:48px;"><img src="${logoSrc}" alt="Saampark" style="height:42px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:13.5px;font-weight:800;color:#ffffff;text-transform:uppercase;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:rgba(255,255,255,0.15);border:1px solid rgba(147,197,253,0.45);color:#eff6ff;padding:5px 12px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">HR &amp; Compliance</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#1e3a8a;margin-bottom:12px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f1f5f9;border-top:1px solid #e2e8f0;padding:14px 26px;text-align:center;font-size:11.5px;color:#475569;">
              ${params.companyName} • <a href="mailto:${params.supportEmail}" style="color:#1e3a8a;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#1e3a8a;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isOrder) {
    // Layout K: Storefront Order & Enquiry Confirmation Card (Teal-Emerald)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #0f766e;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#042f2e 0%,#115e59 55%,#0d9488 100%);padding:24px 28px;border-bottom:3px solid #5eead4;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:50px;"><img src="${logoSrc}" alt="Saampark" style="height:42px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#99f6e4;">Order &amp; Enquiry Desk</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:#ffffff;color:#0f766e;padding:6px 12px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;">Confirmed</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17.5px;font-weight:800;color:#134e4a;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f0fdfa;border-top:1px solid #ccfbf1;padding:15px 28px;text-align:center;font-size:11.5px;color:#0f766e;">
              <div style="font-weight:700;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${params.supportEmail}" style="color:#0f766e;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#0f766e;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isReceipt) {
    // Layout R: Confirmed Payment Receipt (Emerald-Green 3D Verified Receipt Card)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #047857;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#022c22 0%,#064e3b 55%,#059669 100%);padding:25px 28px;border-bottom:3px solid #34d399;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;"><img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#a7f3d0;">✓ Payment Confirmed</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:#ffffff;color:#047857;padding:6px 12px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;box-shadow:0 4px 10px rgba(0,0,0,0.18);">Receipt</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:18px;font-weight:800;color:#064e3b;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f0fdf4;border-top:1px solid #d1fae5;padding:15px 28px;text-align:center;font-size:11.5px;color:#047857;">
              <div style="font-weight:700;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Accounts Support: <a href="mailto:${params.supportEmail}" style="color:#047857;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#047857;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isInvoice) {
    // Layout A: Accounting Statement (White top bar, transparent logo left, 3D Teal Stamp right)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:630px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-top:7px solid #0f2347;border-bottom:5px solid #0f766e;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="padding:22px 28px 18px;border-bottom:1px solid #ccfbf1;background:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;">
                    <img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" />
                  </td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:13.5px;font-weight:800;color:#0f2347;text-transform:uppercase;letter-spacing:0.02em;">${params.companyName}</div>
                    ${branchLineTeal}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:linear-gradient(135deg,#0f766e,#0d9488);color:#ffffff;padding:7px 14px;border-radius:10px;font-size:10.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;box-shadow:0 4px 10px rgba(15,118,110,0.28);">Tax Invoice</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0f2347;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f0fdfa;border-top:1px solid #ccfbf1;padding:15px 28px;text-align:center;font-size:11.5px;color:#475569;">
              <div style="font-weight:700;color:#0f766e;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Billing Support: <a href="mailto:${params.supportEmail}" style="color:#0f766e;text-decoration:none;font-weight:700;">${params.supportEmail}</a> • <a href="${site}" style="color:#0f766e;text-decoration:none;font-weight:700;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isProposal) {
    // Layout B: Editorial Pitch-Deck Cover (Transparent logo on Indigo-Violet gradient)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #4338ca;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 55%,#312e81 100%);padding:26px 28px;border-bottom:3px solid #f59e0b;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;">
                    <img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" />
                  </td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#c4b5fd;">Executive Proposal</div>
                    <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 24px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:18px;font-weight:800;color:#1e1b4b;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f5f3ff;border-top:1px solid #ddd6fe;padding:15px 28px;text-align:center;font-size:11.5px;color:#5b21b6;">
              ${params.companyName} • <a href="mailto:${params.supportEmail}" style="color:#4338ca;text-decoration:none;font-weight:700;">${params.supportEmail}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isReminder) {
    // Layout C: Left-Stripe High-Visibility Payment Notice Card
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;border-left:7px solid #be123c;border-bottom:5px solid #9f1239;box-shadow:0 24px 48px rgba(15,23,42,0.15),0 8px 18px rgba(15,23,42,0.07);">
          <tr>
            <td style="padding:20px 26px;border-bottom:1px solid #ffe4e6;background:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:48px;">
                    <img src="${logoSrc}" alt="Saampark" style="height:40px;width:auto;display:block;" />
                  </td>
                  <td valign="middle" style="padding-left:10px;">
                    <div style="font-size:13px;font-weight:800;color:#881337;text-transform:uppercase;">${params.companyName}</div>
                    ${branchLineRose}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;background:#ffe4e6;color:#be123c;border:1px solid #fda4af;padding:5px 11px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Action Required</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#9f1239;margin-bottom:12px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#fff5f5;border-top:1px solid #ffe4e6;padding:14px 26px;text-align:center;font-size:11.5px;color:#9f1239;">
              ${params.companyName} • <a href="mailto:${params.supportEmail}" style="color:#be123c;text-decoration:none;font-weight:700;">${params.supportEmail}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isBirthday) {
    // Layout D: Warm Champagne & Gold-Rose 3D Celebration Card (Transparent logo centered)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbe4ee 0%,#eef2f6 65%,#e2e8f0 100%);padding:34px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:6px solid #9d174d;box-shadow:0 26px 54px rgba(15,23,42,0.16),0 8px 20px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#2e1065 0%,#701a75 52%,#be185d 100%);padding:28px 28px 24px;text-align:center;border-bottom:3px solid #f59e0b;">
              <img src="${logoSrc}" alt="Saampark" style="height:46px;width:auto;display:block;margin:0 auto 10px;" />
              <div style="color:#fef3c7;font-size:11px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;">Special Celebration</div>
              <div style="color:#ffffff;font-size:15px;font-weight:800;margin-top:4px;text-transform:uppercase;">${params.companyName}</div>
              ${branchPillDark}
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 26px;font-size:14.5px;line-height:1.7;color:#1e293b;background:linear-gradient(180deg,#ffffff 0%,#fffbeb 100%);">
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#fdf2f8;border-top:1px solid #fbcfe8;padding:14px 28px;text-align:center;font-size:11.5px;color:#9d174d;">
              With warm wishes from <strong>${params.companyName}</strong>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isOtp) {
    // Layout E: Centered Security Vault (Transparent logo above card)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#eef2f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#e2e8f0 0%,#f8fafc 100%);padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;">
          <tr>
            <td align="center" style="padding-bottom:18px;">
              <img src="${logoSrc}" alt="Saampark" style="height:46px;width:auto;display:block;margin:0 auto 6px;" />
              <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#334155;">${params.companyName}</div>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:5px solid #d97706;box-shadow:0 20px 45px rgba(15,23,42,0.12);">
                <tr>
                  <td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);padding:20px 28px;text-align:center;">
                    <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(245,158,11,0.2);border:1px solid rgba(245,158,11,0.45);color:#fcd34d;font-size:10.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Verification Code</span>
                    <div style="margin-top:8px;color:#ffffff;font-size:17px;font-weight:800;">${params.subject}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b;">
                    ${params.bodyHtml}
                  </td>
                </tr>
                <tr>
                  <td style="background:#fffbeb;border-top:1px solid #fde68a;padding:14px 28px;text-align:center;font-size:11px;color:#92400e;">
                    Never share this OTP with anyone. Support: <a href="mailto:${params.supportEmail}" style="color:#b45309;font-weight:700;text-decoration:none;">${params.supportEmail}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // Default / Welcome Tenant Layout
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:5px solid #1d4ed8;box-shadow:0 18px 40px rgba(15,23,42,0.12);">
          <tr>
            <td style="background:linear-gradient(135deg,#060f24 0%,#0f2347 52%,#1d4ed8 100%);padding:22px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;"><img src="${logoSrc}" alt="Saampark" style="height:44px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#60a5fa;">${isWelcome ? "Welcome Aboard" : "Official Notification"}</div>
                    <div style="color:#ffffff;font-size:14.5px;font-weight:800;text-transform:uppercase;margin-top:2px;">${params.companyName}</div>
                    ${branchPillDark}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0f2347;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:15px 28px;text-align:center;font-size:11.5px;color:#64748b;">
              <div style="font-weight:700;color:#334155;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${params.supportEmail}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${params.supportEmail}</a> • <a href="${site}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${site.replace(/^https?:\/\//i, "")}</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function dispatchTenantEmail(
  db: PrismaClient,
  input: {
    branchId?: string | null;
    subBranchId?: string | null;
    purpose?: EmailPurpose;
    to: string;
    recipientName?: string | null;
    subject: string;
    html: string;
    text?: string;
    templateCode: string;
    entityType?: string;
    entityId?: string;
    sentByUserId?: string | null;
    attachments?: Array<{ filename: string; content: Buffer; contentType?: string }>;
  }
) {
  const cleanTo = String(input.to || "").trim();
  // Temporary pause toggle — set to false when re-enabling outbound email
  const OUTBOUND_EMAIL_PAUSED = true;
  if (OUTBOUND_EMAIL_PAUSED) {
    console.info("[Mailer] Temporarily paused — skipping email to", cleanTo || "(empty)", "| subject:", input.subject);
    return { sent: false, logId: null as string | null, error: "Outbound email & WhatsApp temporarily paused" };
  }
  if (!cleanTo || !cleanTo.includes("@")) {
    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        senderEmail: "invalid-recipient@local",
        recipientEmail: cleanTo || "(empty)",
        recipientName: input.recipientName ?? null,
        subject: input.subject,
        templateCode: input.templateCode,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: "FAILED",
        errorMessage: "Invalid or empty recipient email address",
        sentByUserId: input.sentByUserId ?? null,
      },
    });
    return { sent: false, logId: log.id, error: log.errorMessage };
  }

  const cfg = await resolveBranchSmtp(db, {
    branchId: input.branchId,
    subBranchId: input.subBranchId,
    purpose: input.purpose,
  });

  if (!cfg) {
    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        senderEmail: "unconfigured@local",
        recipientEmail: cleanTo,
        recipientName: input.recipientName ?? null,
        subject: input.subject,
        templateCode: input.templateCode,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: "FAILED",
        errorMessage: "No active SMTP configuration found for company/branch/sub-branch",
        sentByUserId: input.sentByUserId ?? null,
      },
    });
    return { sent: false, logId: log.id, error: log.errorMessage };
  }

  try {
    const [settings, branch] = await Promise.all([
      db.companyGeneralSetting.findFirst().catch(() => null),
      input.branchId
        ? db.branch.findUnique({ where: { id: input.branchId }, select: { name: true, branchCode: true } }).catch(() => null)
        : Promise.resolve(null),
    ]);
    const fullCompanyName = settings?.companyName || cfg.fromName || "Saampark Technology & Research Private Limited";
    const branchLabel = branch ? `${branch.name}${branch.branchCode ? ` [${branch.branchCode}]` : ""}` : null;
    const isRawDoc = input.html.trim().toLowerCase().startsWith("<!doctype");
    const { imgSrc, attachments: logoAttachments } = isRawDoc
      ? { imgSrc: "", attachments: [] }
      : resolveTenantLogoAttachment();
    const finalHtml = isRawDoc
      ? input.html
      : wrapSaamparkTenantEmailHtml({
          companyName: fullCompanyName,
          branchLabel,
          subject: input.subject,
          bodyHtml: input.html,
          supportEmail: "support@saamparktechnology.com",
          websiteUrl: "https://saamparktechnology.com",
          templateCode: input.templateCode,
          logoSrc: imgSrc,
        });
    const plainFallback =
      input.text ||
      input.html
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const sendWithCfg = async (smtpCfg: typeof cfg) => {
      const transporter = nodemailer.createTransport({
        host: smtpCfg.host,
        port: smtpCfg.port,
        secure: smtpCfg.secure,
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
        auth: { user: smtpCfg.username, pass: decryptSecret(smtpCfg.passwordEncrypted) },
      });
      await transporter.sendMail({
        from: `"${fullCompanyName}" <${smtpCfg.fromEmail}>`,
        to: cleanTo,
        replyTo: smtpCfg.replyToEmail ?? undefined,
        subject: input.subject,
        html: finalHtml,
        text: plainFallback,
        attachments: [...logoAttachments, ...(input.attachments ?? [])],
      });
    };

    let activeCfg = cfg;
    try {
      await sendWithCfg(cfg);
    } catch (firstErr) {
      // Retry once, or fallback to COMPANY DEFAULT SMTP if branch SMTP failed
      const fallbackCfg =
        cfg.scopeKey !== "COMPANY"
          ? await db.smtpConfig.findFirst({
              where: { scopeKey: "COMPANY", purpose: EmailPurpose.DEFAULT, isActive: true },
            })
          : null;
      if (fallbackCfg && fallbackCfg.id !== cfg.id) {
        activeCfg = fallbackCfg;
        await sendWithCfg(fallbackCfg);
      } else {
        await sendWithCfg(cfg);
      }
      void firstErr;
    }

    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        smtpConfigId: activeCfg.id,
        senderEmail: activeCfg.fromEmail,
        recipientEmail: cleanTo,
        recipientName: input.recipientName ?? null,
        subject: input.subject,
        templateCode: input.templateCode,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: "SENT",
        sentByUserId: input.sentByUserId ?? null,
      },
    });
    return { sent: true, logId: log.id, senderEmail: activeCfg.fromEmail };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        smtpConfigId: cfg.id,
        senderEmail: cfg.fromEmail,
        recipientEmail: cleanTo,
        recipientName: input.recipientName ?? null,
        subject: input.subject,
        templateCode: input.templateCode,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: "FAILED",
        errorMessage: msg.slice(0, 1000),
        sentByUserId: input.sentByUserId ?? null,
      },
    });
    return { sent: false, logId: log.id, error: msg };
  }
}
