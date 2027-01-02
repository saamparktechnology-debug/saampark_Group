import { asyncHandler } from "../../shared/asyncHandler";
import { sendSuccess } from "../../shared/response";
import { env } from "../../config/env";
import { AppError } from "../../shared/errors";
import { signTenantToken } from "../../shared/jwt";
import { generateNumericOtp, hashPassword, sha256Hex, verifyPassword } from "../../shared/crypto";
import { dispatchTenantEmail } from "../../shared/mailer";
import { getAllActivePools, getOrCreateTenantPool, TenantInfo, warmupActiveTenantPools } from "../tenant-manager/poolManager";
import { resolveEffectivePermissions } from "../rbac/rolePresets";
import { sendWhatsappOtpTemplateMessage, sendWhatsappPanelMessage, syncWhatsappContactWithTags, type TagSpec } from "../whatsapp/whatsappPanelSync.service";

const resetOtpStore = new Map<
  string,
  { otpHash: string; expiresAt: number; attempts: number; clientId?: string }
>();

export function issuePasswordResetOtp(email: string, clientId?: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const otp = generateNumericOtp(6);
  resetOtpStore.set(cleanEmail, {
    otpHash: sha256Hex(otp),
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
    clientId,
  });
  return otp;
}

export const getCompanyBranding = asyncHandler(async (req, res) => {
  const [settings, theme] = await Promise.all([
    req.tenantDb.companyGeneralSetting.findFirst({
      select: { companyName: true, legalName: true, tagline: true, logoUrl: true, primaryEmail: true, primaryPhone: true },
    }),
    req.tenantDb.themePaletteConfig.findFirst({
      where: { scopeKey: "COMPANY" },
      select: { primaryHex: true, accentHex: true, sidebarBgHex: true },
    }),
  ]);
  return sendSuccess(res, {
    companyId: req.tenantInfo?.id,
    companyCode: req.tenantInfo?.code,
    companyName: settings?.companyName || req.tenantInfo?.name || "Saampark ERP",
    legalName: settings?.legalName || req.tenantInfo?.name || "Saampark ERP",
    tagline: settings?.tagline || "Enterprise CRM, Projects, Billing & HRMS",
    logoUrl: settings?.logoUrl || null,
    domain: req.tenantDomain,
    primaryColor: theme?.primaryHex || "#2563eb",
  });
});

export const loginDirect = asyncHandler(async (req, res) => {
  const rawIdentifier = String(req.body.email).trim();
  let email = rawIdentifier.toLowerCase();
  if (!email.includes("@")) {
    const last10 = rawIdentifier.replace(/\D/g, "").slice(-10);
    if (last10.length < 10) {
      throw new AppError(400, "Enter a valid email address or 10-digit mobile number");
    }
    const staffByPhone = await req.tenantDb.tenantUserRef.findFirst({
      where: { isActive: true, phone: { endsWith: last10 } },
      select: { email: true },
    });
    if (!staffByPhone?.email) {
      throw new AppError(401, "No staff account found with this mobile number", "DIRECT_LOGIN_FAILED");
    }
    email = staffByPhone.email.trim().toLowerCase();
  }
  const password = String(req.body.password);
  const domain = (req.body.domain || req.tenantDomain)
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();

  const localDraft = await req.tenantDb.tenantUserRef.findFirst({
    where: { email },
    select: { id: true, masterUserId: true, isActive: true, profileStatus: true },
  });
  if (localDraft && localDraft.masterUserId.startsWith("pending:")) {
    throw new AppError(403, "Your account is pending Super Admin KYC approval. You will receive an email once activated.", "ACCOUNT_PENDING_APPROVAL");
  }
  if (localDraft && (!localDraft.isActive || localDraft.profileStatus === "SUSPENDED")) {
    throw new AppError(403, "Your account is inactive or suspended in this company. Contact your administrator.", "ACCOUNT_INACTIVE");
  }

  let resp: Response;
  try {
    resp = await fetch(`${env.GROUP_API_URL}/api/auth/internal/company-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-sso-secret": env.INTERNAL_SSO_SECRET,
      },
      body: JSON.stringify({ email, password, domain }),
    });
  } catch (err) {
    throw new AppError(502, `Authentication service unreachable (${err instanceof Error ? err.message : "network error"})`, "GROUP_AUTH_UNREACHABLE");
  }

  const json = (await resp.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: TenantInfo & {
      user: { id: string; fullName: string; email: string; phone?: string | null; dateOfBirth?: string | null; avatarUrl?: string | null; isSuperAdmin: boolean };
      role: { id: string; name: string; slug: string };
    };
  } | null;

  if (!resp.ok || !json?.success || !json.data) {
    throw new AppError(resp.status === 403 ? 403 : 401, json?.message || "Invalid email or password", "DIRECT_LOGIN_FAILED");
  }

  const { user, role, company, tenantDb } = json.data;
  const pool = getOrCreateTenantPool({ company, tenantDb });

  const existingTenantUser = await pool.prisma.tenantUserRef.findUnique({
    where: { masterUserId: user.id },
    select: { avatarUrl: true },
  });

  const tenantUser = await pool.prisma.tenantUserRef.upsert({
    where: { masterUserId: user.id },
    update: {
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? null,
      ...(user.dateOfBirth ? { dateOfBirth: new Date(user.dateOfBirth) } : {}),
      ...(!existingTenantUser?.avatarUrl && user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
      isSuperAdmin: user.isSuperAdmin,
      isActive: true,
    },
    create: {
      masterUserId: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone ?? null,
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : null,
      avatarUrl: user.avatarUrl ?? null,
      isSuperAdmin: user.isSuperAdmin,
      isActive: true,
    },
  });

  let linkedClientId = tenantUser.linkedClientId;
  if (role.slug === "clients" && !linkedClientId) {
    const client = await pool.prisma.client.findFirst({ where: { email: user.email, deletedAt: null } });
    if (client) {
      await pool.prisma.tenantUserRef.update({ where: { id: tenantUser.id }, data: { linkedClientId: client.id } });
      linkedClientId = client.id;
    }
  }

  const waUserTags: TagSpec[] = [{ name: "Team Member", color: "#6366f1" }];
  if (user.isSuperAdmin) waUserTags.push({ name: "Super Admin", color: "#ec4899" });
  if (role?.name) {
    if (role.name.toLowerCase().includes("admin") && !user.isSuperAdmin) {
      waUserTags.push({ name: "Admin", color: "#8b5cf6" });
    }
    waUserTags.push({ name: `Role: ${role.name}`, color: "#0ea5e9" });
  }
  if (user.phone) {
    void syncWhatsappContactWithTags({
      phone: user.phone,
      name: user.fullName,
      email: user.email,
      company: company.name || "Saampark Team",
      addTags: waUserTags,
    });
  }

  const token = signTenantToken({
    sub: tenantUser.id,
    masterUserId: user.id,
    email: user.email,
    fullName: user.fullName,
    isSuperAdmin: user.isSuperAdmin,
    linkedClientId,
    companyId: company.id,
    companyCode: company.code,
    domain,
    activeRoleId: role.id,
    activeRoleName: role.name,
    activeRoleSlug: role.slug,
    enabledModules: company.enabledModules,
  });

  res.cookie("saampark_tenant_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: 12 * 60 * 60 * 1000,
  });

  const [permissions, branchAccess] = await Promise.all([
    resolveEffectivePermissions(pool.prisma, {
      userId: tenantUser.id,
      activeRoleId: role.id,
      activeRoleSlug: role.slug,
      isSuperAdmin: user.isSuperAdmin,
    }),
    pool.prisma.userBranchAccess.findMany({
      where: { userId: tenantUser.id },
      include: {
        branch: { select: { id: true, branchCode: true, name: true } },
        subBranch: { select: { id: true, subBranchCode: true, name: true } },
      },
      orderBy: [{ isDefault: "desc" }],
    }),
  ]);

  return sendSuccess(
    res,
    { token, user: { ...tenantUser, linkedClientId, branchAccess }, activeRole: role, company, permissions },
    "Direct company login successful"
  );
});

export const callback = asyncHandler(async (req, res) => {
    const domain = (req.body.domain || req.tenantDomain).replace(/^https?:\/\//i, "").replace(/\/.*$/, "").toLowerCase();

    const resp = await fetch(`${env.GROUP_API_URL}/api/auth/sso/exchange`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-sso-secret": env.INTERNAL_SSO_SECRET,
      },
      body: JSON.stringify({ code: req.body.code, domain }),
    });

    const json = (await resp.json()) as {
      success: boolean;
      message?: string;
      data?: TenantInfo & {
        user: { id: string; fullName: string; email: string; phone?: string | null; avatarUrl?: string | null; isSuperAdmin: boolean };
        role: { id: string; name: string; slug: string };
      };
    };

    if (!resp.ok || !json.success || !json.data) {
      throw new AppError(401, json.message || "SSO verification failed", "SSO_EXCHANGE_FAILED");
    }

    const { user, role, company, tenantDb } = json.data;
    const pool = getOrCreateTenantPool({ company, tenantDb });

    const existingTenantUser = await pool.prisma.tenantUserRef.findUnique({
      where: { masterUserId: user.id },
      select: { avatarUrl: true },
    });

    // Upsert local TenantUserRef (since MySQL cannot cross-DB FK)
    const tenantUser = await pool.prisma.tenantUserRef.upsert({
      where: { masterUserId: user.id },
      update: {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? null,
        ...(!existingTenantUser?.avatarUrl && user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
        isSuperAdmin: user.isSuperAdmin,
        isActive: true,
      },
      create: {
        masterUserId: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone ?? null,
        avatarUrl: user.avatarUrl ?? null,
        isSuperAdmin: user.isSuperAdmin,
        isActive: true,
      },
    });

    // If logging in with Clients portal role, auto-link matching Client by email if unlinked
    let linkedClientId = tenantUser.linkedClientId;
    if (role.slug === "clients" && !linkedClientId) {
      const client = await pool.prisma.client.findFirst({ where: { email: user.email, deletedAt: null } });
      if (client) {
        await pool.prisma.tenantUserRef.update({ where: { id: tenantUser.id }, data: { linkedClientId: client.id } });
        linkedClientId = client.id;
      }
    }

    const waUserTags: TagSpec[] = [{ name: "Team Member", color: "#6366f1" }];
    if (user.isSuperAdmin) waUserTags.push({ name: "Super Admin", color: "#ec4899" });
    if (role?.name) {
      if (role.name.toLowerCase().includes("admin") && !user.isSuperAdmin) {
        waUserTags.push({ name: "Admin", color: "#8b5cf6" });
      }
      waUserTags.push({ name: `Role: ${role.name}`, color: "#0ea5e9" });
    }
    if (user.phone) {
      void syncWhatsappContactWithTags({
        phone: user.phone,
        name: user.fullName,
        email: user.email,
        company: company.name || "Saampark Team",
        addTags: waUserTags,
      });
    }

    const token = signTenantToken({
      sub: tenantUser.id,
      masterUserId: user.id,
      email: user.email,
      fullName: user.fullName,
      isSuperAdmin: user.isSuperAdmin,
      linkedClientId,
      companyId: company.id,
      companyCode: company.code,
      domain,
      activeRoleId: role.id,
      activeRoleName: role.name,
      activeRoleSlug: role.slug,
      enabledModules: company.enabledModules,
    });

    res.cookie("saampark_tenant_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      maxAge: 12 * 60 * 60 * 1000,
    });

    const [permissions, branchAccess] = await Promise.all([
      resolveEffectivePermissions(pool.prisma, {
        userId: tenantUser.id,
        activeRoleId: role.id,
        activeRoleSlug: role.slug,
        isSuperAdmin: user.isSuperAdmin,
      }),
      pool.prisma.userBranchAccess.findMany({
        where: { userId: tenantUser.id },
        include: {
          branch: { select: { id: true, branchCode: true, name: true } },
          subBranch: { select: { id: true, subBranchCode: true, name: true } },
        },
        orderBy: [{ isDefault: "desc" }],
      }),
    ]);

    return sendSuccess(res, {
      token,
      user: { ...tenantUser, linkedClientId, branchAccess },
      activeRole: role,
      company,
      permissions,
    }, "Tenant session established");
  });

export const listMe = asyncHandler(async (req, res) => {
  const user = await req.tenantDb.tenantUserRef.findUnique({
    where: { id: req.user!.sub },
    include: {
      branchAccess: {
        include: {
          branch: { select: { id: true, branchCode: true, name: true } },
          subBranch: { select: { id: true, subBranchCode: true, name: true } },
        },
        orderBy: [{ isDefault: "desc" }],
      },
      employeeProfile: true,
      partnerProfile: true,
    },
  });
  const permissions = await resolveEffectivePermissions(req.tenantDb, {
    userId: req.user!.sub,
    activeRoleId: req.user!.activeRoleId,
    activeRoleSlug: req.user!.activeRoleSlug,
    isSuperAdmin: req.user!.isSuperAdmin,
  });
  return sendSuccess(res, { session: req.user, user, permissions, company: req.tenantInfo });
});

export const loginClient = asyncHandler(async (req, res) => {
    const rawIdentifier = String(req.body.email).trim();
    const isEmail = rawIdentifier.includes("@");
    const last10 = rawIdentifier.replace(/\D/g, "").slice(-10);
    const client = await req.tenantDb.client.findFirst({
      where: isEmail
        ? { email: rawIdentifier.toLowerCase(), deletedAt: null, portalEnabled: true }
        : {
            deletedAt: null,
            portalEnabled: true,
            OR: [{ phone: { endsWith: last10 } }, { whatsappPhone: { endsWith: last10 } }],
          },
    });
    if (!client || !verifyPassword(req.body.password, client.portalPasswordHash)) {
      throw new AppError(401, "Invalid client portal email/mobile or password", "CLIENT_LOGIN_FAILED");
    }
    const email = (client.email || `${last10}@client.local`).trim().toLowerCase();

    const masterKey = `client:${client.id}`;
    const tenantUser = await req.tenantDb.tenantUserRef.upsert({
      where: { masterUserId: masterKey },
      update: {
        fullName: client.primaryContact || client.companyName,
        email,
        phone: client.phone,
        linkedClientId: client.id,
        isActive: true,
      },
      create: {
        masterUserId: masterKey,
        fullName: client.primaryContact || client.companyName,
        email,
        phone: client.phone,
        linkedClientId: client.id,
        isSuperAdmin: false,
        isActive: true,
      },
    });

    const role = { id: "client-portal-role", name: "Client Portal", slug: "clients" };
    const company = req.tenantInfo;

    const token = signTenantToken({
      sub: tenantUser.id,
      masterUserId: masterKey,
      email,
      fullName: tenantUser.fullName,
      isSuperAdmin: false,
      linkedClientId: client.id,
      companyId: company.id,
      companyCode: company.code,
      domain: req.tenantDomain,
      activeRoleId: role.id,
      activeRoleName: role.name,
      activeRoleSlug: role.slug,
      enabledModules: company.enabledModules,
    });

    res.cookie("saampark_tenant_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      maxAge: 12 * 60 * 60 * 1000,
    });

    const permissions = await resolveEffectivePermissions(req.tenantDb, {
      userId: tenantUser.id,
      activeRoleId: role.id,
      activeRoleSlug: role.slug,
      isSuperAdmin: false,
    });

    return sendSuccess(res, {
      token,
      user: { ...tenantUser, linkedClientId: client.id, branchAccess: [] },
      activeRole: role,
      company,
      permissions,
    }, "Client portal session established");
  });

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie("saampark_tenant_token");
  return sendSuccess(res, { loggedOut: true });
});

export const issueGroupHandoff = asyncHandler(async (req, res) => {
  if (!req.user?.masterUserId || req.user.masterUserId.startsWith("client:") || req.user.masterUserId.startsWith("pending:")) {
    throw new AppError(403, "Group Control Plane handoff is only available for Group-linked staff accounts");
  }
  let resp: Response;
  try {
    resp = await fetch(`${env.GROUP_API_URL}/api/auth/internal/group-handoff`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-sso-secret": env.INTERNAL_SSO_SECRET,
      },
      body: JSON.stringify({ masterUserId: req.user.masterUserId }),
    });
  } catch (err) {
    throw new AppError(502, `Group Control Plane unreachable (${err instanceof Error ? err.message : "network error"})`, "GROUP_API_UNREACHABLE");
  }

  const json = (await resp.json().catch(() => null)) as { success?: boolean; message?: string; data?: { handoffToken: string } } | null;
  if (!resp.ok || !json?.success || !json.data?.handoffToken) {
    throw new AppError(resp.status === 403 ? 403 : 502, json?.message || "Unable to issue Group Portal session handoff", "GROUP_HANDOFF_FAILED");
  }
  return sendSuccess(res, { handoffToken: json.data.handoffToken }, "Group handoff ready");
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const rawEmail = req.body.email ? String(req.body.email).trim().toLowerCase() : "";
  const channel = String(req.body.channel || "EMAIL").toUpperCase() as "EMAIL" | "WHATSAPP";
  const inputPhone = req.body.phone ? String(req.body.phone).trim() : "";
  const last10 = inputPhone.replace(/\D/g, "").slice(-10);

  if (channel === "EMAIL" && !rawEmail) {
    throw new AppError(400, "Email address is required", "EMAIL_REQUIRED");
  }
  if (channel === "WHATSAPP" && last10.length < 10) {
    throw new AppError(400, "Enter a valid 10-digit WhatsApp number", "PHONE_REQUIRED");
  }

  const [client, staff, settings] = await Promise.all([
    req.tenantDb.client.findFirst({
      where: rawEmail
        ? { email: rawEmail, deletedAt: null }
        : { deletedAt: null, OR: [{ phone: { endsWith: last10 } }, { whatsappPhone: { endsWith: last10 } }] },
      select: { id: true, email: true, companyName: true, primaryContact: true, phone: true },
    }),
    req.tenantDb.tenantUserRef.findFirst({
      where: rawEmail ? { email: rawEmail, isActive: true } : { isActive: true, phone: { endsWith: last10 } },
      select: { id: true, email: true, fullName: true, phone: true },
    }),
    req.tenantDb.companyGeneralSetting.findFirst({
      select: { companyName: true, primaryPhone: true },
    }),
  ]);

  const resolvedEmail = (rawEmail || client?.email || staff?.email || "").trim().toLowerCase();
  const otpKey = resolvedEmail || `phone:${last10}`;
  const otp = issuePasswordResetOtp(otpKey, client?.id);

  const recipientName = client?.primaryContact || client?.companyName || staff?.fullName || resolvedEmail || inputPhone;
  const targetPhone = inputPhone || client?.phone || staff?.phone || "";

  if (channel === "WHATSAPP") {
    const sent = await sendWhatsappOtpTemplateMessage(req.tenantDb, {
      phone: targetPhone,
      otp,
      contactName: recipientName,
      contactEmail: resolvedEmail || undefined,
      text: `🔐 *${settings?.companyName || "Saampark CRM"} — Password Reset*\n\nYour 6-digit OTP is: *${otp}*\nValid for 5 minutes. Do not share this code with anyone.`,
    });
    if (!sent) {
      throw new AppError(502, "Could not send WhatsApp OTP. Click 'Send OTP in chat' below to open the 24-hour window.", "WHATSAPP_SEND_FAILED");
    }
    return sendSuccess(res, { sent: true, channel: "WHATSAPP", resolvedEmail }, "OTP sent to your WhatsApp number (valid 5 min)");
  }

  await dispatchTenantEmail(req.tenantDb, {
    to: resolvedEmail,
    recipientName,
    subject: `Password Reset OTP (${otp}) — ${settings?.companyName || "Saampark CRM"}`,
    templateCode: "AUTH_RESET_OTP",
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="margin:0 0 12px;color:#0f172a;">Password Reset OTP</h2>
      <p style="color:#475569;font-size:14px;">Hello ${recipientName},</p>
      <p style="color:#475569;font-size:14px;">Use the 6-digit OTP below to reset your password. This code is valid for <b>5 minutes</b>.</p>
      <div style="margin:20px 0;padding:16px;background:#f1f5f9;border-radius:10px;text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;color:#2563eb;">${otp}</div>
      <p style="color:#94a3b8;font-size:12px;">If you did not request this, please ignore this email.</p>
    </div>`,
  });

  return sendSuccess(res, { sent: true, channel: "EMAIL" }, "OTP sent to your email address (valid 5 min)");
});

export const resetPasswordOtp = asyncHandler(async (req, res) => {
  const rawEmail = req.body.email ? String(req.body.email).trim().toLowerCase() : "";
  const last10 = req.body.phone ? String(req.body.phone).replace(/\D/g, "").slice(-10) : "";
  const otp = String(req.body.otp).trim();
  const newPassword = String(req.body.newPassword);

  let lookupKey = rawEmail;
  if (!lookupKey && last10.length >= 10) {
    const [c, s] = await Promise.all([
      req.tenantDb.client.findFirst({
        where: { deletedAt: null, OR: [{ phone: { endsWith: last10 } }, { whatsappPhone: { endsWith: last10 } }] },
        select: { email: true },
      }),
      req.tenantDb.tenantUserRef.findFirst({
        where: { isActive: true, phone: { endsWith: last10 } },
        select: { email: true },
      }),
    ]);
    lookupKey = (c?.email || s?.email || `phone:${last10}`).trim().toLowerCase();
  }

  const entry = lookupKey ? resetOtpStore.get(lookupKey) : undefined;
  if (!entry || entry.expiresAt < Date.now()) {
    if (lookupKey) resetOtpStore.delete(lookupKey);
    throw new AppError(400, "OTP expired or not requested", "OTP_EXPIRED");
  }
  if (entry.attempts >= 5) {
    resetOtpStore.delete(lookupKey);
    throw new AppError(429, "Too many invalid OTP attempts", "OTP_LOCKED");
  }
  if (sha256Hex(otp) !== entry.otpHash) {
    entry.attempts += 1;
    throw new AppError(400, "Invalid OTP code", "OTP_INVALID");
  }

  resetOtpStore.delete(lookupKey);

  if (entry.clientId) {
    await req.tenantDb.client.update({
      where: { id: entry.clientId },
      data: { portalPasswordHash: hashPassword(newPassword) },
    });
  }

  if (lookupKey && !lookupKey.startsWith("phone:")) {
    try {
      await fetch(`${env.GROUP_API_URL}/api/auth/internal/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-internal-sso-secret": env.INTERNAL_SSO_SECRET,
        },
        body: JSON.stringify({ email: lookupKey, newPassword }),
      });
    } catch {
      // Non-fatal if client-only account
    }
  }

  return sendSuccess(res, { reset: true }, "Password reset successfully. You can now log in.");
});

export const whatsappOtpWebhook = asyncHandler(async (req, res) => {
  const { event, data } = (req.body || {}) as {
    event?: string;
    data?: { contact_id?: string; text?: string; phone?: string };
  };
  if (event !== "message.received") {
    return sendSuccess(res, { ignored: true }, "Event ignored");
  }
  const msgText = String(data?.text || "").trim().toUpperCase();
  if (msgText !== "OTP" && msgText !== "GET OTP") {
    return sendSuccess(res, { ignored: true }, "Not an OTP trigger");
  }

  // Respond immediately (<50ms) so whatsapp-panel's 5s webhook delivery timeout never trips
  sendSuccess(res, { accepted: true }, "OTP webhook accepted");

  void (async () => {
    let phone = data?.phone ? String(data.phone) : "";
    let contactName = "";
    if (!phone && data?.contact_id) {
      const supaUrl = (process.env.WHATSAPP_SUPABASE_URL || "").replace(/\/+$/, "");
      const supaKey = process.env.WHATSAPP_SUPABASE_SERVICE_KEY || "";
      if (supaUrl && supaKey) {
        const resp = await fetch(
          `${supaUrl}/rest/v1/contacts?id=eq.${encodeURIComponent(data.contact_id)}&select=phone,name&limit=1`,
          { headers: { apikey: supaKey, Authorization: `Bearer ${supaKey}` } }
        );
        if (resp.ok) {
          const rows = (await resp.json().catch(() => [])) as Array<{ phone?: string; name?: string }>;
          phone = rows[0]?.phone || "";
          contactName = rows[0]?.name || "";
        }
      }
    }

    const last10 = phone.replace(/\D/g, "").slice(-10);
    if (last10.length < 10) return;

    await warmupActiveTenantPools();
    const pools = getAllActivePools();
    for (const pool of pools) {
      const db = pool.prisma;
      const [client, staff, settings] = await Promise.all([
        db.client.findFirst({
          where: { deletedAt: null, OR: [{ phone: { endsWith: last10 } }, { whatsappPhone: { endsWith: last10 } }] },
          select: { id: true, email: true, companyName: true, primaryContact: true, phone: true },
        }),
        db.tenantUserRef.findFirst({
          where: { isActive: true, phone: { endsWith: last10 } },
          select: { id: true, email: true, fullName: true, phone: true },
        }),
        db.companyGeneralSetting.findFirst({ select: { companyName: true } }),
      ]);

      if (!client && !staff) continue;

      const resolvedEmail = (client?.email || staff?.email || "").trim().toLowerCase();
      const otpKey = resolvedEmail || `phone:${last10}`;
      const otp = issuePasswordResetOtp(otpKey, client?.id);
      const recipientName = client?.primaryContact || client?.companyName || staff?.fullName || contactName || phone;

      await sendWhatsappPanelMessage(db, {
        phone,
        contactName: recipientName,
        contactEmail: resolvedEmail || undefined,
        text: `🔐 *${settings?.companyName || "Saampark CRM"} — Password Reset*\n\nYour 6-digit OTP is: *${otp}*\nValid for 5 minutes. Do not share this code with anyone.`,
      });
      return;
    }
  })().catch((err) => {
    console.error("[whatsappOtpWebhook] async error:", err);
  });
});
