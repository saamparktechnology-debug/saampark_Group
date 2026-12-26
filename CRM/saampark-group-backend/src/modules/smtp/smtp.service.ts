import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { prisma } from "../../config/prisma";
import { AppError } from "../../shared/errors";
import { decryptSecret, encryptSecret } from "../../shared/crypto";

function resolveSaamparkLogoAttachment(): {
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

export async function listConfigs() {
  const rows = await prisma.groupSmtpConfig.findMany({ orderBy: { purpose: "asc" } });
  return rows.map(({ passwordEncrypted: _p, ...rest }) => rest);
}

export async function upsertConfig(input: {
  purpose: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  replyToEmail?: string | null;
  isActive: boolean;
}) {
  const row = await prisma.groupSmtpConfig.upsert({
    where: { purpose: input.purpose },
    update: {
      host: input.host,
      port: input.port,
      secure: input.secure,
      username: input.username,
      passwordEncrypted: encryptSecret(input.password),
      fromName: input.fromName,
      fromEmail: input.fromEmail,
      replyToEmail: input.replyToEmail ?? null,
      isActive: input.isActive,
    },
    create: {
      purpose: input.purpose,
      host: input.host,
      port: input.port,
      secure: input.secure,
      username: input.username,
      passwordEncrypted: encryptSecret(input.password),
      fromName: input.fromName,
      fromEmail: input.fromEmail,
      replyToEmail: input.replyToEmail ?? null,
      isActive: input.isActive,
    },
  });
  const { passwordEncrypted: _p, ...safe } = row;
  return safe;
}

export async function sendTestEmail(purpose: string, toEmail: string) {
  const cfg =
    (await prisma.groupSmtpConfig.findFirst({ where: { purpose, isActive: true } })) ??
    (await prisma.groupSmtpConfig.findFirst({ where: { purpose: "DEFAULT", isActive: true } }));

  if (!cfg) {
    throw new AppError(404, "No active Group SMTP configuration found");
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.username, pass: decryptSecret(cfg.passwordEncrypted) },
  });

  const info = await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to: toEmail,
    replyTo: cfg.replyToEmail ?? undefined,
    subject: `Saampark Group SMTP Test (${cfg.purpose})`,
    text: "This is a live verification email from Saampark Group Control Plane.",
  });

  return { messageId: info.messageId, fromEmail: cfg.fromEmail, toEmail };
}

export function wrapSaamparkEmailHtml(params: {
  companyName?: string;
  branchLabel?: string | null;
  subject: string;
  bodyHtml: string;
  supportEmail?: string;
  logoSrc?: string;
}) {
  const co = params.companyName || "Saampark Technology & Research Private Limited";
  const support = params.supportEmail || "info@saamparktechnology.com";
  const logoSrc = params.logoSrc || "https://crm.saamparktechnology.com/saampark-logo.png";
  const subLower = params.subject.toLowerCase();

  const isOtp = subLower.includes("otp") || subLower.includes("verification");
  const isPwdOk = subLower.includes("password changed") || subLower.includes("password updated");
  const isWelcome = subLower.includes("welcome") || subLower.includes("credentials");

  const branchTag = params.branchLabel
    ? `<span style="display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);color:#e0f2fe;font-size:11px;font-weight:700;">Branch: ${params.branchLabel}</span>`
    : "";

  let headerBlock = "";
  let outerBg = "#f1f5f9";
  let cardBorder = "#e2e8f0";

  if (isOtp) {
    outerBg = "#fffbeb";
    cardBorder = "#fde68a";
    headerBlock = `
      <tr>
        <td style="border-top:5px solid #d97706;background:#ffffff;padding:20px 28px 16px;border-bottom:1px solid #fef3c7;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:130px;object-fit:contain;vertical-align:middle;" />
                <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:13px;font-weight:800;color:#0f2347;text-transform:uppercase;">${co}</span>
              </td>
              <td align="right" valign="middle">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#b45309;font-size:10.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;">Security OTP</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isPwdOk) {
    outerBg = "#ecfdf5";
    cardBorder = "#a7f3d0";
    headerBlock = `
      <tr>
        <td style="border-top:5px solid #059669;background:#ffffff;padding:20px 28px 16px;border-bottom:1px solid #d1fae5;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td valign="middle">
                <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:130px;object-fit:contain;vertical-align:middle;" />
                <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:13px;font-weight:800;color:#064e3b;text-transform:uppercase;">${co}</span>
              </td>
              <td align="right" valign="middle">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#d1fae5;color:#047857;font-size:10.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;">✓ Security Confirmed</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  } else if (isWelcome) {
    headerBlock = `
      <tr>
        <td style="background:linear-gradient(135deg,#07172E 0%,#132B63 55%,#1D4ED8 100%);padding:26px 28px;text-align:center;">
          <div style="display:inline-block;background:#ffffff;padding:7px 14px;border-radius:12px;margin-bottom:12px;">
            <img src="${logoSrc}" alt="Saampark" style="height:40px;max-width:140px;object-fit:contain;display:block;" />
          </div>
          <div style="color:#93c5fd;font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;margin-bottom:4px;">Welcome Aboard</div>
          <div style="color:#ffffff;font-size:16px;font-weight:800;letter-spacing:0.02em;text-transform:uppercase;">${co}</div>
          ${branchTag}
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
                <div style="font-size:13px;font-weight:800;color:#0f2347;text-transform:uppercase;">${co}</div>
                ${params.branchLabel ? `<div style="font-size:11px;color:#2563eb;font-weight:700;">Branch: ${params.branchLabel}</div>` : ""}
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
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${cardBorder};box-shadow:0 12px 32px rgba(15,23,42,0.08);">
          ${headerBlock}
          <tr>
            <td style="padding:26px 28px 22px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;font-size:11.5px;color:#64748b;">
              <div style="font-weight:700;color:#334155;">${co}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${support}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${support}</a> • <a href="https://crm.saamparktechnology.com" style="color:#1d4ed8;text-decoration:none;font-weight:600;">crm.saamparktechnology.com</a></div>
              <div style="margin-top:6px;font-size:10.5px;color:#94a3b8;">Automated notification from Saampark CRM. Do not share OTPs or credentials.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendGroupEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  purpose?: string;
  branchLabel?: string | null;
}): Promise<boolean> {
  try {
    const cfg =
      (params.purpose
        ? await prisma.groupSmtpConfig.findFirst({ where: { purpose: params.purpose, isActive: true } })
        : null) ??
      (await prisma.groupSmtpConfig.findFirst({ where: { purpose: "DEFAULT", isActive: true } })) ??
      (await prisma.groupSmtpConfig.findFirst({ where: { isActive: true } }));

    if (!cfg) {
      console.warn("[GroupSMTP] No active Group SMTP config found; skipping email to", params.to);
      return false;
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.username, pass: decryptSecret(cfg.passwordEncrypted) },
    });

    const { imgSrc, attachments } = resolveSaamparkLogoAttachment();
    const finalHtml = params.html.trim().toLowerCase().startsWith("<!doctype")
      ? params.html
      : wrapSaamparkEmailHtml({
          companyName: cfg.fromName || "Saampark Technology & Research Private Limited",
          branchLabel: params.branchLabel,
          subject: params.subject,
          bodyHtml: params.html,
          supportEmail: cfg.fromEmail,
          logoSrc: imgSrc,
        });

    await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
      to: params.to,
      replyTo: cfg.replyToEmail ?? undefined,
      subject: params.subject,
      html: finalHtml,
      text: params.text,
      attachments,
    });
    return true;
  } catch (err) {
    console.warn("[GroupSMTP] Failed to send email:", err);
    return false;
  }
}
