"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeftRight, ExternalLink, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiClient, getTenantDomain, resolveUploadUrl } from "@/common/utility/apiClient";
import {
  useTenantStore,
  type RolePermissionItem,
  type TenantCompany,
  type TenantRole,
  type TenantUser,
} from "@/store/useTenantStore";

interface CompanyBranding {
  companyName: string;
  legalName: string;
  tagline: string;
  logoUrl: string | null;
  domain: string;
  primaryColor: string;
}

const NEU_PANEL_SHADOW =
  "20px 20px 40px rgba(163, 177, 198, 0.65), -20px -20px 40px rgba(255, 255, 255, 0.95)";
const NEU_INSET =
  "inset 6px 6px 12px rgba(163, 177, 198, 0.55), inset -6px -6px 12px rgba(255, 255, 255, 0.95)";
const NEU_RAISED_SM =
  "6px 6px 14px rgba(163, 177, 198, 0.6), -6px -6px 14px rgba(255, 255, 255, 0.95)";

export function DirectCompanyLoginIndex({ initialFace = "staff" }: { initialFace?: "staff" | "client" }) {
  const router = useRouter();
  const setSession = useTenantStore((s) => s.setSession);
  const existingToken = useTenantStore((s) => s.token);
  const existingUser = useTenantStore((s) => s.user);
  const hydrated = useTenantStore((s) => s.hydrated);

  const [flipped, setFlipped] = useState(initialFace === "client");
  const [branding, setBranding] = useState<CompanyBranding | null>(null);

  // Staff Login State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Client Login State
  const [clientEmail, setClientEmail] = useState("");
  const [clientPassword, setClientPassword] = useState("");
  const [showClientPassword, setShowClientPassword] = useState(false);
  const [clientLoading, setClientLoading] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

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

  const handleStaffSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.includes("@") || password.length < 4) {
      setErrorMsg("Enter a valid company email and password.");
      return;
    }
    setLoading(true);
    try {
      const domain = getTenantDomain();
      const res = await apiClient.post<{
        token: string;
        user: TenantUser;
        activeRole: TenantRole;
        company: TenantCompany;
        permissions: RolePermissionItem[];
      }>("/api/auth/login", { email: email.trim(), password, domain }, undefined, { skipAuth: true, domain });
      setSession(res.data);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      router.replace("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid email or password";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleClientSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setClientError(null);
    if (!clientEmail.includes("@") || clientPassword.length < 4) {
      setClientError("Enter your valid client portal email and password.");
      return;
    }
    setClientLoading(true);
    try {
      const res = await apiClient.post<{
        token: string;
        user: TenantUser;
        activeRole: TenantRole;
        company: TenantCompany;
        permissions: RolePermissionItem[];
      }>("/api/auth/client-login", { email: clientEmail.trim(), password: clientPassword });
      setSession(res.data);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      router.replace("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid login credentials";
      setClientError(msg);
      toast.error(msg);
    } finally {
      setClientLoading(false);
    }
  };

  const groupLoginUrl = process.env.NEXT_PUBLIC_GROUP_LOGIN_URL || "";

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 select-none overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #dce5f0 0%, #c8d8ea 50%, #b5cbe2 100%)",
      }}
    >
      {/* 3D Perspective Container */}
      <div className="w-full max-w-[390px]" style={{ perspective: "1200px" }}>
        <div
          className="relative w-full transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: "530px",
          }}
        >
          {/* FRONT: Staff / Admin Login */}
          <div
            className="absolute inset-0 flex flex-col justify-between p-8 sm:p-9 rounded-[35px] bg-[#e7ebf0]"
            style={{
              boxShadow: NEU_PANEL_SHADOW,
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
          >
            <div className="space-y-5">
              {/* Top Circular Neumorphic Lock/Logo Badge */}
              <div className="flex flex-col items-center text-center space-y-2.5">
                <div
                  className="w-16 h-16 rounded-full bg-[#e7ebf0] flex items-center justify-center"
                  style={{ boxShadow: NEU_RAISED_SM }}
                >
                  {branding?.logoUrl ? (
                    <img
                      src={resolveUploadUrl(branding.logoUrl)}
                      alt={branding.companyName}
                      className="h-9 w-9 object-contain"
                    />
                  ) : (
                    <Lock size={24} className="text-[#2563eb]" />
                  )}
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">Welcome</h1>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    {branding?.companyName || "Saampark CRM"} • Login to continue your journey
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-2xl bg-rose-100/80 border border-rose-300 text-rose-700 text-[11px] flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    autoComplete="email"
                    required
                    className="w-full h-12 px-5 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
                    style={{ boxShadow: NEU_INSET }}
                  />
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    required
                    className="w-full h-12 pl-5 pr-11 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
                    style={{ boxShadow: NEU_INSET }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11.5px] px-1">
                  <label className="inline-flex items-center gap-2 text-slate-500 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 accent-[#2563eb]"
                    />
                    Remember me
                  </label>
                  {groupLoginUrl ? (
                    <a
                      href={groupLoginUrl}
                      className="font-bold text-[#2563eb] hover:underline inline-flex items-center gap-1"
                    >
                      Group SSO <ExternalLink size={10} />
                    </a>
                  ) : (
                    <span className="font-semibold text-[#2563eb]">Staff Workspace</span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-2xl bg-[#e7ebf0] text-[#2563eb] font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  style={{ boxShadow: NEU_RAISED_SM }}
                >
                  {loading ? "Signing in..." : "Login"}
                </button>
              </form>
            </div>

            {/* Bottom Flip Trigger to Client Portal */}
            <div className="flex items-center justify-center gap-3 pt-4">
              <span className="text-xs font-medium text-slate-500">Client Portal?</span>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                title="Switch to Client 360° Portal"
                className="w-9 h-9 rounded-full bg-[#e7ebf0] text-[#2563eb] font-bold flex items-center justify-center cursor-pointer transition active:scale-95"
                style={{ boxShadow: NEU_RAISED_SM }}
              >
                <ArrowLeftRight size={15} />
              </button>
            </div>
          </div>

          {/* BACK: Client 360° Portal Login */}
          <div
            className="absolute inset-0 flex flex-col justify-between p-8 sm:p-9 rounded-[35px] bg-[#e7ebf0]"
            style={{
              boxShadow: NEU_PANEL_SHADOW,
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <div className="space-y-5">
              <div className="flex flex-col items-center text-center space-y-2.5">
                <div
                  className="w-16 h-16 rounded-full bg-[#e7ebf0] flex items-center justify-center"
                  style={{ boxShadow: NEU_RAISED_SM }}
                >
                  <ShieldCheck size={26} className="text-[#2563eb]" />
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">Client Portal</h1>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Projects, deliverables, invoices &amp; support
                  </p>
                </div>
              </div>

              {clientError && (
                <div className="p-2.5 rounded-2xl bg-rose-100/80 border border-rose-300 text-rose-700 text-[11px] flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{clientError}</span>
                </div>
              )}

              <form onSubmit={handleClientSubmit} className="space-y-4">
                <div>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Client Portal Email"
                    autoComplete="email"
                    required
                    className="w-full h-12 px-5 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
                    style={{ boxShadow: NEU_INSET }}
                  />
                </div>

                <div className="relative">
                  <input
                    type={showClientPassword ? "text" : "password"}
                    value={clientPassword}
                    onChange={(e) => setClientPassword(e.target.value)}
                    placeholder="Portal Password"
                    autoComplete="current-password"
                    required
                    className="w-full h-12 pl-5 pr-11 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
                    style={{ boxShadow: NEU_INSET }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowClientPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showClientPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={clientLoading}
                  className="w-full h-12 rounded-2xl bg-[#e7ebf0] text-[#2563eb] font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  style={{ boxShadow: NEU_RAISED_SM }}
                >
                  {clientLoading ? "Signing in..." : "Sign In"}
                </button>
              </form>
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              <span className="text-xs font-medium text-slate-500">Staff / Admin?</span>
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className="text-xs font-extrabold text-[#2563eb] hover:underline cursor-pointer"
              >
                Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
