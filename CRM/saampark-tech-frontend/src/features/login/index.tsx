"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Mail, MessageCircle, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { apiClient, getTenantDomain, resolveUploadUrl } from "@/common/utility/apiClient";
import {
  useTenantStore,
  type RolePermissionItem,
  type TenantCompany,
  type TenantRole,
  type TenantUser,
} from "@/store/useTenantStore";
import { AiCircuitBackground } from "./AiCircuitBackground";

interface CompanyBranding {
  companyName: string;
  legalName: string;
  tagline: string;
  logoUrl: string | null;
  domain: string;
  primaryColor: string;
  primaryPhone?: string | null;
}

const LIGHT_PANEL_SHADOW =
  "0 32px 72px -12px rgba(4, 12, 32, 0.78), 0 0 42px -10px rgba(56, 189, 248, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.95)";
const LIGHT_INSET =
  "inset 6px 6px 12px rgba(163, 177, 198, 0.55), inset -6px -6px 12px rgba(255, 255, 255, 0.95)";
const LIGHT_RAISED =
  "6px 6px 14px rgba(163, 177, 198, 0.6), -6px -6px 14px rgba(255, 255, 255, 0.95)";

const DARK_PANEL_SHADOW =
  "0 32px 80px -12px rgba(0, 0, 0, 0.9), 0 0 48px -10px rgba(56, 189, 248, 0.25), inset 0 1px 2px rgba(255, 255, 255, 0.12)";
const DARK_INSET =
  "inset 6px 6px 12px rgba(6, 10, 22, 0.85), inset -4px -4px 10px rgba(44, 60, 96, 0.35)";
const DARK_RAISED =
  "6px 6px 14px rgba(5, 8, 18, 0.85), -4px -4px 12px rgba(44, 60, 96, 0.35)";

export function DirectCompanyLoginIndex() {
  const router = useRouter();
  const setSession = useTenantStore((s) => s.setSession);
  const existingToken = useTenantStore((s) => s.token);
  const existingUser = useTenantStore((s) => s.user);
  const hydrated = useTenantStore((s) => s.hydrated);

  const [flipped, setFlipped] = useState(false);
  const [branding, setBranding] = useState<CompanyBranding | null>(null);

  // Login State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forgot Password State
  const [forgotMode, setForgotMode] = useState(false);
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "WHATSAPP">("EMAIL");
  const [resetPhone, setResetPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (hydrated && existingToken && existingUser) router.replace("/dashboard");
  }, [hydrated, existingToken, existingUser, router]);

  useEffect(() => {
    const domain = getTenantDomain();
    apiClient
      .get<CompanyBranding>("/api/auth/branding", undefined, { skipAuth: true, domain })
      .then((res) => {
        if (res.data) setBranding(res.data);
      })
      .catch(() => null);
  }, []);

  const handleUnifiedSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = email.trim();
    const digits = trimmed.replace(/\D/g, "");
    if ((!trimmed.includes("@") && digits.length < 10) || password.length < 4) {
      setErrorMsg("Enter a valid email address or 10-digit mobile number and password.");
      return;
    }
    setLoading(true);
    const domain = getTenantDomain();
    type AuthPayload = {
      token: string;
      user: TenantUser;
      activeRole: TenantRole;
      company: TenantCompany;
      permissions: RolePermissionItem[];
    };

    try {
      let sessionData: AuthPayload | null = null;
      let staffErr: unknown = null;
      try {
        const res = await apiClient.post<AuthPayload>(
          "/api/auth/login",
          { email: email.trim(), password, domain },
          undefined,
          { skipAuth: true, domain }
        );
        sessionData = res.data;
      } catch (err) {
        staffErr = err;
        const staffMsg = err instanceof Error ? err.message : "";
        if (staffMsg.includes("pending") || staffMsg.includes("inactive") || staffMsg.includes("suspended") || staffMsg.includes("unreachable")) {
          throw err;
        }
        try {
          const clientRes = await apiClient.post<AuthPayload>(
            "/api/auth/client-login",
            { email: email.trim(), password },
            undefined,
            { skipAuth: true, domain }
          );
          sessionData = clientRes.data;
        } catch {
          throw new Error("Invalid email/mobile or password");
        }
      }
      void staffErr;

      if (sessionData) {
        setSession(sessionData);
        toast.success(`Welcome back, ${sessionData.user.fullName}!`);
        router.replace("/dashboard");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid email or password";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (otpChannel === "EMAIL" && !email.includes("@")) {
      setErrorMsg("Please enter your registered email address.");
      return;
    }
    if (otpChannel === "WHATSAPP" && resetPhone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please enter your 10-digit WhatsApp number.");
      return;
    }
    setResetLoading(true);
    try {
      const domain = getTenantDomain();
      const res = await apiClient.post<{ sent: boolean; channel: string }>(
        "/api/auth/forgot-password",
        {
          email: otpChannel === "EMAIL" ? email.trim() : undefined,
          channel: otpChannel,
          phone: otpChannel === "WHATSAPP" ? resetPhone.trim() : undefined,
        },
        undefined,
        { skipAuth: true, domain }
      );
      if (res.data?.sent) {
        setOtpSent(true);
        toast.success(otpChannel === "WHATSAPP" ? "OTP sent to your WhatsApp (valid 5 min)!" : "OTP sent to your email (valid 5 min)!");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to send OTP";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (otpCode.trim().length < 4 || newPassword.length < 6) {
      setErrorMsg("Enter the 6-digit OTP and a new password (min 6 characters).");
      return;
    }
    setResetLoading(true);
    try {
      const domain = getTenantDomain();
      await apiClient.post(
        "/api/auth/reset-password-otp",
        {
          email: otpChannel === "EMAIL" ? email.trim() : undefined,
          phone: otpChannel === "WHATSAPP" ? resetPhone.trim() : undefined,
          otp: otpCode.trim(),
          newPassword,
        },
        undefined,
        { skipAuth: true, domain }
      );
      toast.success("Password reset successfully! Please log in.");
      setForgotMode(false);
      setOtpSent(false);
      setOtpCode("");
      setNewPassword("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid or expired OTP";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setResetLoading(false);
    }
  };

  const logoSrc = branding?.logoUrl ? resolveUploadUrl(branding.logoUrl) : "/saampark-logo.png";
  const companyTitle = branding?.companyName || "Saampark Technology";
  const waChatUrl = "https://wa.me/917811864966?text=OTP";

  const renderForm = (isDark: boolean) => {
    const inputCls = `w-full h-11 px-4 rounded-2xl text-sm font-medium outline-none transition ${
      isDark
        ? "bg-[#141c2f] text-white placeholder:text-slate-400"
        : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
    }`;
    const btnCls = `w-full h-11 rounded-2xl font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${
      isDark ? "bg-[#141c2f] text-sky-400" : "bg-[#e7ebf0] text-[#2563eb]"
    }`;

    return (
      <div
        className={`absolute inset-0 flex flex-col justify-between p-6 sm:px-7 sm:py-6 rounded-[35px] ${
          isDark ? "bg-[#141c2f] border border-white/10" : "bg-[#e7ebf0]"
        }`}
        style={{
          boxShadow: isDark ? DARK_PANEL_SHADOW : LIGHT_PANEL_SHADOW,
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
          transform: isDark ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center text-center space-y-2">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center p-2 ${
                isDark ? "bg-[#141c2f]" : "bg-[#e7ebf0]"
              }`}
              style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
            >
              <img src={logoSrc} alt={companyTitle} className="h-11 w-11 object-contain" />
            </div>
            <div>
              <h1 className={`text-2xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-800"}`}>
                {forgotMode ? "Reset Password" : "Welcome"}
              </h1>
              <p
                className={`text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap tracking-tight mt-1 ${
                  isDark ? "text-slate-300" : "text-slate-500"
                }`}
              >
                Saampark Technology And Research Private Limited
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              className={`p-2.5 rounded-2xl text-[11px] flex items-start gap-2 border ${
                isDark
                  ? "bg-rose-500/15 border-rose-400/30 text-rose-200"
                  : "bg-rose-100/80 border-rose-300 text-rose-700"
              }`}
            >
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={handleUnifiedSubmit} className="space-y-3.5">
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email or Mobile Number"
                autoComplete="username"
                required
                className={inputCls}
                style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
              />

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                  className={`${inputCls} pr-11`}
                  style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className={`absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer ${
                    isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-700"
                  }`}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11.5px] px-1">
                <label
                  className={`inline-flex items-center gap-2 font-medium cursor-pointer ${
                    isDark ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 accent-[#2563eb]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setForgotMode(true);
                  }}
                  className={`font-bold hover:underline cursor-pointer ${
                    isDark ? "text-sky-400" : "text-[#2563eb]"
                  }`}
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={btnCls}
                style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
              >
                {loading ? "Signing in..." : "Login"}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {/* 2 Options: Email OTP or WhatsApp 24h Window */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOtpChannel("EMAIL");
                    setErrorMsg(null);
                  }}
                  className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    otpChannel === "EMAIL"
                      ? isDark
                        ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                        : "bg-blue-50 text-[#2563eb] border border-blue-200"
                      : isDark
                        ? "text-slate-400"
                        : "text-slate-500"
                  }`}
                  style={{ boxShadow: otpChannel === "EMAIL" ? undefined : isDark ? DARK_RAISED : LIGHT_RAISED }}
                >
                  <Mail size={13} /> Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpChannel("WHATSAPP");
                    setErrorMsg(null);
                  }}
                  className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    otpChannel === "WHATSAPP"
                      ? isDark
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : isDark
                        ? "text-slate-400"
                        : "text-slate-500"
                  }`}
                  style={{ boxShadow: otpChannel === "WHATSAPP" ? undefined : isDark ? DARK_RAISED : LIGHT_RAISED }}
                >
                  <MessageCircle size={13} /> WhatsApp (24h)
                </button>
              </div>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  {otpChannel === "EMAIL" ? (
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Registered Email Address"
                      required
                      className={inputCls}
                      style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                    />
                  ) : (
                    <input
                      type="tel"
                      value={resetPhone}
                      onChange={(e) => setResetPhone(e.target.value)}
                      placeholder="WhatsApp Number (10 digits)"
                      required
                      className={inputCls}
                      style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                    />
                  )}
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className={btnCls}
                    style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
                  >
                    {resetLoading
                      ? "Sending OTP..."
                      : otpChannel === "WHATSAPP"
                        ? "Send OTP to WhatsApp"
                        : "Send OTP to Email"}
                  </button>
                  {otpChannel === "WHATSAPP" && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setOtpSent(true);
                      }}
                      className={`w-full text-[11px] font-bold hover:underline cursor-pointer ${
                        isDark ? "text-sky-400" : "text-[#2563eb]"
                      }`}
                    >
                      Already received OTP in WhatsApp? Enter OTP &amp; Reset →
                    </button>
                  )}
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-3">
                  {otpChannel === "WHATSAPP" && (
                    <input
                      type="tel"
                      value={resetPhone}
                      onChange={(e) => setResetPhone(e.target.value)}
                      placeholder="WhatsApp Number (10 digits)"
                      required
                      className={inputCls}
                      style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                    />
                  )}
                  <input
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-Digit OTP (Valid 5 min)"
                    required
                    className={inputCls}
                    style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password (min 6 chars)"
                    required
                    className={inputCls}
                    style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                  />
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className={btnCls}
                    style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
                  >
                    {resetLoading ? "Resetting..." : "Reset Password"}
                  </button>
                </form>
              )}

              {otpChannel === "WHATSAPP" && (
                <a
                  href={waChatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-2 px-3 rounded-xl text-[10.5px] font-bold flex items-center justify-center gap-1.5 border text-center transition ${
                    isDark
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  <MessageCircle size={13} className="shrink-0" />
                  <span>If not get OTP, click here &amp; send &ldquo;OTP&rdquo; in chat to get OTP</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setOtpSent(false);
                  setErrorMsg(null);
                }}
                className={`w-full text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-800"
                }`}
              >
                <ArrowLeft size={12} /> Back to Login
              </button>
            </div>
          )}
        </div>

        {/* Flip Light <-> Dark */}
        <div className="flex items-center justify-center gap-3 pt-3">
          <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            {isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          </span>
          <button
            type="button"
            onClick={() => setFlipped(!isDark)}
            title={isDark ? "Flip to Light Side" : "Flip to Dark Side"}
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition active:scale-95 ${
              isDark ? "bg-[#141c2f] text-amber-300" : "bg-[#e7ebf0] text-[#2563eb]"
            }`}
            style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden bg-[#040917]">
      <AiCircuitBackground />
      <div className="relative z-10 w-full max-w-[390px]" style={{ perspective: "1200px" }}>
        <div
          className="relative w-full transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: "460px",
          }}
        >
          {renderForm(false)}
          {renderForm(true)}
        </div>
      </div>
    </div>
  );
}
