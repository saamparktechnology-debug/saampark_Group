import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { prisma } from "../../config/prisma";
import { AppError } from "../../shared/errors";
import { decryptSecret, encryptSecret } from "../../shared/crypto";

function resolvePublicAsset(relPath: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), "../saampark-tech-frontend/public", relPath),
    path.resolve("/var/www/Saampark-Group/CRM/saampark-tech-frontend/public", relPath),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function resolveGroupEmailAssets(subject: string): {
  logoSrc: string;
  animSrc: string | null;
  attachments: Array<{ filename: string; path: string; cid: string }>;
} {
  const attachments: Array<{ filename: string; path: string; cid: string }> = [];
  const logoPath = resolvePublicAsset("saampark-logo.png");
  let logoSrc = "https://crm.saamparktechnology.com/saampark-logo.png";
  if (logoPath) {
    logoSrc = "cid:saampark-logo";
    attachments.push({ filename: "saampark-logo.png", path: logoPath, cid: "saampark-logo" });
  }

  const subLower = subject.toLowerCase();
  let animFile = "email-anim/shimmer-blue.gif";
  let animCid = "anim-shimmer-blue";
  if (subLower.includes("otp") || subLower.includes("verification")) {
    animFile = "email-anim/pulse-shield.gif";
    animCid = "anim-shield";
  } else if (subLower.includes("password changed") || subLower.includes("password updated")) {
    animFile = "email-anim/pulse-check.gif";
    animCid = "anim-check";
  }

  const animPath = resolvePublicAsset(animFile);
  let animSrc: string | null = null;
  if (animPath) {
    animSrc = `cid:${animCid}`;
    attachments.push({ filename: path.basename(animPath), path: animPath, cid: animCid });
  }

  return { logoSrc, animSrc, attachments };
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
  animSrc?: string | null;
}) {
  const co = params.companyName || "Saampark Technology & Research Private Limited";
  const support = params.supportEmail || "info@saamparktechnology.com";
  const logoSrc = params.logoSrc || "https://crm.saamparktechnology.com/saampark-logo.png";
  const subLower = params.subject.toLowerCase();

  const isOtp = subLower.includes("otp") || subLower.includes("verification");
  const isPwdOk = subLower.includes("password changed") || subLower.includes("password updated");
  const isWelcome = subLower.includes("welcome") || subLower.includes("credentials");

  const branchPillDark = params.branchLabel
    ? `<div style="margin-top:8px;display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.35);color:#bae6fd;font-size:11px;font-weight:700;letter-spacing:0.04em;">Branch: ${params.branchLabel}</div>`
    : "";
  const branchPillLight = params.branchLabel
    ? `<div style="margin-top:4px;font-size:11px;font-weight:700;color:#2563eb;">Branch: ${params.branchLabel}</div>`
    : "";

  if (isOtp) {
    // Layout 1: Centered Security Vault (Transparent Logo above card + 3D Amber-Indigo Vault)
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
              <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#334155;">${co}</div>
            </td>
          </tr>
          <tr>
            <td>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:5px solid #d97706;box-shadow:0 20px 45px rgba(15,23,42,0.12),0 4px 12px rgba(15,23,42,0.06);">
                <tr>
                  <td style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);padding:20px 28px;text-align:center;">
                    ${params.animSrc ? `<img src="${params.animSrc}" alt="Security" style="width:48px;height:48px;display:block;margin:0 auto 8px;" />` : ""}
                    <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(245,158,11,0.2);border:1px solid rgba(245,158,11,0.45);color:#fcd34d;font-size:10.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Security Verification</span>
                    <div style="margin-top:8px;color:#ffffff;font-size:18px;font-weight:800;">${params.subject}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b;">
                    ${params.bodyHtml}
                  </td>
                </tr>
                <tr>
                  <td style="background:#fffbeb;border-top:1px solid #fde68a;padding:14px 28px;text-align:center;font-size:11px;color:#92400e;">
                    Never share this verification code with anyone. Support: <a href="mailto:${support}" style="color:#b45309;font-weight:700;text-decoration:none;">${support}</a>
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

  if (isPwdOk) {
    // Layout 2: Minimalist Emerald Security Seal Card
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#ecfdf5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ecfdf5;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #a7f3d0;border-top:6px solid #059669;box-shadow:0 18px 40px rgba(5,150,105,0.12);">
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #d1fae5;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:52px;">
                    <img src="${logoSrc}" alt="Saampark" style="height:40px;width:auto;display:block;" />
                  </td>
                  <td valign="middle" style="padding-left:10px;">
                    <div style="font-size:13px;font-weight:800;color:#064e3b;text-transform:uppercase;">${co}</div>
                    ${branchPillLight}
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#d1fae5;color:#047857;font-size:10.5px;font-weight:800;text-transform:uppercase;">✓ Verified</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 24px;text-align:center;">
              ${params.animSrc ? `<img src="${params.animSrc}" alt="Verified" style="width:56px;height:56px;display:block;margin:0 auto 10px;" />` : `<div style="display:inline-block;width:54px;height:54px;line-height:54px;border-radius:999px;background:linear-gradient(135deg,#10b981,#047857);color:#ffffff;font-size:26px;font-weight:900;box-shadow:0 8px 20px rgba(5,150,105,0.3);margin-bottom:14px;">✓</div>`}
              <div style="font-size:19px;font-weight:800;color:#064e3b;margin-bottom:12px;">${params.subject}</div>
              <div style="text-align:left;font-size:14px;line-height:1.65;color:#1e293b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px 20px;">
                ${params.bodyHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;text-align:center;font-size:11.5px;color:#64748b;">
              ${co} • <a href="mailto:${support}" style="color:#059669;font-weight:700;text-decoration:none;">${support}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  if (isWelcome) {
    // Layout 3: 3D Executive Onboarding Access Pass (Transparent Logo on Dark Navy Gradient)
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:linear-gradient(180deg,#dbeafe 0%,#f1f5f9 100%);padding:30px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:610px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;border-bottom:5px solid #1d4ed8;box-shadow:0 22px 48px rgba(15,23,42,0.14);">
          <tr>
            <td style="background:linear-gradient(135deg,#060f24 0%,#0f2347 52%,#1d4ed8 100%);padding:24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:54px;">
                    <img src="${logoSrc}" alt="Saampark" style="height:46px;width:auto;display:block;" />
                  </td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#60a5fa;">Staff Access Pass</div>
                    <div style="font-size:14px;font-weight:800;color:#ffffff;text-transform:uppercase;margin-top:2px;">${co}</div>
                    ${branchPillDark}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ${params.animSrc ? `<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${params.animSrc}" alt="" width="610" height="6" style="width:100%;height:6px;display:block;" /></td></tr>` : ""}
          <tr>
            <td style="padding:26px 28px 24px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:18px;font-weight:800;color:#0f2347;margin-bottom:14px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#0f172a;padding:16px 28px;text-align:center;font-size:11.5px;color:#94a3b8;">
              <div style="color:#e2e8f0;font-weight:700;">${co}${params.branchLabel ? ` • ${params.branchLabel}` : ""}</div>
              <div style="margin-top:4px;">Support: <a href="mailto:${support}" style="color:#60a5fa;text-decoration:none;">${support}</a> • <a href="https://crm.saamparktechnology.com" style="color:#60a5fa;text-decoration:none;">crm.saamparktechnology.com</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // Default Group Executive Layout
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #cbd5e1;border-top:5px solid #0f2347;box-shadow:0 16px 36px rgba(15,23,42,0.10);">
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #e2e8f0;background:#f8fafc;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle" style="width:48px;"><img src="${logoSrc}" alt="Saampark" style="height:40px;width:auto;display:block;" /></td>
                  <td valign="middle" style="padding-left:12px;">
                    <div style="font-size:13.5px;font-weight:800;color:#0f2347;text-transform:uppercase;">${co}</div>
                    ${branchPillLight}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b;">
              <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:12px;">${params.subject}</div>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;text-align:center;font-size:11.5px;color:#64748b;">
              ${co} • <a href="mailto:${support}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${support}</a>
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

    const { logoSrc, animSrc, attachments } = resolveGroupEmailAssets(params.subject);
    const finalHtml = params.html.trim().toLowerCase().startsWith("<!doctype")
      ? params.html
      : wrapSaamparkEmailHtml({
          companyName: cfg.fromName || "Saampark Technology & Research Private Limited",
          branchLabel: params.branchLabel,
          subject: params.subject,
          bodyHtml: params.html,
          supportEmail: cfg.fromEmail,
          logoSrc,
          animSrc,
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
