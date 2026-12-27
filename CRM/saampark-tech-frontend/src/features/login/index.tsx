"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, Eye, EyeOff, Moon, Sun } from "lucide-react";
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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    if (!email.includes("@") || password.length < 4) {
      setErrorMsg("Enter a valid email address and password.");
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
      // Try Admin/Staff login first, then fallback seamlessly to Client login
      let sessionData: AuthPayload | null = null;
      try {
        const res = await apiClient.post<AuthPayload>(
          "/api/auth/login",
          { email: email.trim(), password, domain },
          undefined,
          { skipAuth: true, domain }
        );
        sessionData = res.data;
      } catch {
        const clientRes = await apiClient.post<AuthPayload>(
          "/api/auth/client-login",
          { email: email.trim(), password },
          undefined,
          { skipAuth: true, domain }
        );
        sessionData = clientRes.data;
      }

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

  const groupLoginUrl = process.env.NEXT_PUBLIC_GROUP_LOGIN_URL || "";
  const logoSrc = branding?.logoUrl ? resolveUploadUrl(branding.logoUrl) : "/saampark-logo.png";
  const companyTitle = branding?.companyName || "Saampark Technology";

  const renderForm = (isDark: boolean) => (
    <div
      className={`absolute inset-0 flex flex-col justify-between p-8 sm:p-9 rounded-[35px] ${
        isDark ? "bg-[#141c2f] border border-white/10" : "bg-[#e7ebf0]"
      }`}
      style={{
        boxShadow: isDark ? DARK_PANEL_SHADOW : LIGHT_PANEL_SHADOW,
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: isDark ? "rotateY(180deg)" : "rotateY(0deg)",
      }}
    >
      <div className="space-y-5">
        <div className="flex flex-col items-center text-center space-y-2.5">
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
              Welcome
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

        <form onSubmit={handleUnifiedSubmit} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            autoComplete="email"
            required
            className={`w-full h-12 px-5 rounded-2xl text-sm font-medium outline-none transition ${
              isDark
                ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
            }`}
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
              className={`w-full h-12 pl-5 pr-11 rounded-2xl text-sm font-medium outline-none transition ${
                isDark
                  ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                  : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
              }`}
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
            {groupLoginUrl && (
              <a
                href={groupLoginUrl}
                className={`font-bold hover:underline inline-flex items-center gap-1 ${
                  isDark ? "text-sky-400" : "text-[#2563eb]"
                }`}
              >
                Group SSO <ExternalLink size={10} />
              </a>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full h-12 rounded-2xl font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${
              isDark ? "bg-[#141c2f] text-sky-400" : "bg-[#e7ebf0] text-[#2563eb]"
            }`}
            style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>

      {/* Flip Light <-> Dark */}
      <div className="flex items-center justify-center gap-3 pt-4">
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

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden bg-[#040917]">
      <AiCircuitBackground />
      <div className="relative z-10 w-full max-w-[390px]" style={{ perspective: "1200px" }}>
        <div
          className="relative w-full transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: "530px",
          }}
        >
          {renderForm(false)}
          {renderForm(true)}
        </div>
      </div>
    </div>
  );
}
