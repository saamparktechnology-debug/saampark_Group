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
  const isReminder = code.includes("REMINDER") || subLower.includes("due reminder") || subLower.includes("overdue");
  const isInvoice = code.includes("INVOICE") || code.includes("RECEIPT") || subLower.includes("invoice");
  const isProposal = code.includes("PROPOSAL") || code.includes("QUOTATION") || subLower.includes("proposal");
  const isOtp = code.includes("OTP") || subLower.includes("otp");
  const isWelcome = code.includes("WELCOME") || subLower.includes("welcome");

  const branchLine = params.branchLabel
    ? `<div style="margin-top:4px;font-size:11px;font-weight:700;color:#0f766e;">Branch: ${params.branchLabel}</div>`
    : "";
  const branchHeroPill = params.branchLabel
    ? `<div style="margin-top:8px;display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);color:#f0f9ff;font-size:11px;font-weight:700;">Branch: ${params.branchLabel}</div>`
    : "";

  let outerBg = "#f1f5f9";
  let cardBorder = "#e2e8f0";
  let headerBlock = "";

  if (isInvoice) {
    outerBg = "#f0fdfa";
    cardBorder = "#99f6e4";
    headerBlock = `
      <tr>
        <td style="border-top:6px solid #0f766e;background:#ffffff;padding:22px 28px 18px;border-bottom:1px solid #ccfbf1;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <img src="${logoSrc}" alt="Saampark" style="height:42px;max-width:130px;object-fit:contain;vertical-align:middle;" />
                <div style="margin-top:6px;font-size:13px;font-weight:800;color:#0f2347;text-transform:uppercase;">${params.companyName}</div>
                ${branchLine}
              </td>
              <td align="right" valign="top">
                <div style="display:inline-block;background:#0f766e;color:#ffffff;padding:6px 14px;border-radius:8px;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Tax Invoice / Billing</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isProposal) {
    outerBg = "#eef2ff";
    cardBorder = "#c7d2fe";
    headerBlock = `
      <tr>
        <td style="background:linear-gradient(135deg,#1e1b4b 0%,#4338ca 55%,#7c3aed 100%);padding:24px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <div style="display:inline-block;background:#ffffff;padding:5px 10px;border-radius:8px;margin-bottom:8px;">
                  <img src="${logoSrc}" alt="Saampark" style="height:34px;max-width:120px;object-fit:contain;display:block;" />
                </div>
                <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;">${params.companyName}</div>
                ${branchHeroPill}
              </td>
              <td align="right" valign="top">
                <span style="display:inline-block;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);color:#ffffff;padding:5px 12px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Business Proposal</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isReminder) {
    outerBg = "#fff1f2";
    cardBorder = "#fecdd3";
    headerBlock = `
      <tr>
        <td style="background:linear-gradient(135deg,#881337 0%,#be123c 55%,#e11d48 100%);padding:22px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <div style="display:inline-block;background:#ffffff;padding:5px 10px;border-radius:8px;margin-bottom:8px;">
                  <img src="${logoSrc}" alt="Saampark" style="height:34px;max-width:120px;object-fit:contain;display:block;" />
                </div>
                <div style="color:#ffffff;font-size:14px;font-weight:800;text-transform:uppercase;">${params.companyName}</div>
                ${branchHeroPill}
              </td>
              <td align="right" valign="top">
                <span style="display:inline-block;background:#fef2f2;color:#be123c;padding:5px 12px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">Payment Reminder</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isBirthday) {
    outerBg = "#fdf2f8";
    cardBorder = "#fbcfe8";
    headerBlock = `
      <tr>
        <td style="background:linear-gradient(135deg,#831843 0%,#db2777 55%,#f59e0b 100%);padding:28px 28px;text-align:center;">
          <div style="display:inline-block;background:#ffffff;padding:6px 14px;border-radius:12px;margin-bottom:10px;">
            <img src="${logoSrc}" alt="Saampark" style="height:38px;max-width:130px;object-fit:contain;display:block;" />
          </div>
          <div style="color:#fef3c7;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;">Warm Celebration Wishes</div>
          <div style="color:#ffffff;font-size:16px;font-weight:800;margin-top:4px;text-transform:uppercase;">${params.companyName}</div>
          ${branchHeroPill}
        </td>
      </tr>`;
  } else if (isOtp) {
    outerBg = "#fffbeb";
    cardBorder = "#fde68a";
    headerBlock = `
      <tr>
        <td style="border-top:5px solid #d97706;background:#ffffff;padding:20px 28px 16px;border-bottom:1px solid #fef3c7;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:130px;object-fit:contain;vertical-align:middle;" />
                <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:13px;font-weight:800;color:#0f2347;text-transform:uppercase;">${params.companyName}</span>
              </td>
              <td align="right" valign="middle">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#b45309;font-size:10.5px;font-weight:800;text-transform:uppercase;">Verification OTP</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isWelcome) {
    headerBlock = `
      <tr>
        <td style="background:linear-gradient(135deg,#07172E 0%,#132B63 55%,#1D4ED8 100%);padding:24px 28px;text-align:center;">
          <div style="display:inline-block;background:#ffffff;padding:6px 14px;border-radius:12px;margin-bottom:10px;">
            <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:140px;object-fit:contain;display:block;" />
          </div>
          <div style="color:#93c5fd;font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;">Welcome Aboard</div>
          <div style="color:#ffffff;font-size:16px;font-weight:800;text-transform:uppercase;">${params.companyName}</div>
          ${branchHeroPill}
        </td>
      </tr>`;
  } else {
    headerBlock = `
      <tr>
        <td style="border-top:5px solid #0f2347;background:#f8fafc;padding:20px 28px;border-bottom:1px solid #e2e8f0;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:130px;object-fit:contain;vertical-align:middle;" />
              </td>
              <td align="right" valign="middle">
                <div style="font-size:13px;font-weight:800;color:#0f2347;text-transform:uppercase;">${params.companyName}</div>
                ${branchLine}
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:${outerBg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${outerBg};padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${cardBorder};box-shadow:0 12px 32px rgba(15,23,42,0.08);">
          ${headerBlock}
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;font-size:11.5px;color:#64748b;">
              <div style="font-weight:700;color:#334155;">${params.companyName}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${params.supportEmail}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${params.supportEmail}</a> • <a href="${site}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${site.replace(/^https?:\/\//i, "")}</a></div>
              <div style="margin-top:6px;font-size:10.5px;color:#94a3b8;">This is an automated communication from ${params.companyName}.</div>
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
  }
) {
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
        recipientEmail: input.to,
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
    const { imgSrc, attachments } = resolveTenantLogoAttachment();
    const finalHtml = input.html.trim().toLowerCase().startsWith("<!doctype")
      ? input.html
      : wrapSaamparkTenantEmailHtml({
          companyName: fullCompanyName,
          branchLabel,
          subject: input.subject,
          bodyHtml: input.html,
          supportEmail: settings?.primaryEmail || cfg.fromEmail,
          websiteUrl: settings?.website,
          templateCode: input.templateCode,
          logoSrc: imgSrc,
        });

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.username, pass: decryptSecret(cfg.passwordEncrypted) },
    });
    await transporter.sendMail({
      from: `"${fullCompanyName}" <${cfg.fromEmail}>`,
      to: input.to,
      replyTo: cfg.replyToEmail ?? undefined,
      subject: input.subject,
      html: finalHtml,
      text: input.text,
      attachments,
    });
    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        smtpConfigId: cfg.id,
        senderEmail: cfg.fromEmail,
        recipientEmail: input.to,
        recipientName: input.recipientName ?? null,
        subject: input.subject,
        templateCode: input.templateCode,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: "SENT",
        sentByUserId: input.sentByUserId ?? null,
      },
    });
    return { sent: true, logId: log.id, senderEmail: cfg.fromEmail };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const log = await db.emailDispatchLog.create({
      data: {
        branchId: input.branchId ?? null,
        subBranchId: input.subBranchId ?? null,
        smtpConfigId: cfg.id,
        senderEmail: cfg.fromEmail,
        recipientEmail: input.to,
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
