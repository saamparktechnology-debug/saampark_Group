"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, ExternalLink, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { apiClient, getTenantDomain, resolveUploadUrl } from "@/common/utility/apiClient";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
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

export function DirectCompanyLoginIndex() {
  const router = useRouter();
  const setSession = useTenantStore((s) => s.setSession);
  const existingToken = useTenantStore((s) => s.token);
  const existingUser = useTenantStore((s) => s.user);
  const hydrated = useTenantStore((s) => s.hydrated);

  const [branding, setBranding] = useState<CompanyBranding | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && existingToken && existingUser) router.replace("/dashboard");
  }, [hydrated, existingToken, existingUser, router]);

  useEffect(() => {
    const domain = getTenantDomain();
    apiClient.get<CompanyBranding>("/api/auth/branding", undefined, { skipAuth: true, domain })
      .then((res) => { if (res.data) setBranding(res.data); })
      .catch(() => null);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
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
        token: string; user: TenantUser; activeRole: TenantRole; company: TenantCompany; permissions: RolePermissionItem[];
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

  const groupLoginUrl = process.env.NEXT_PUBLIC_GROUP_LOGIN_URL || "";

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-[#050a18] overflow-hidden select-none">
      {/* Liquid Aurora 3D Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(14,165,233,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.28),_transparent_55%),linear-gradient(135deg,#040814_0%,#0b1736_50%,#112659_100%)]" />
        <div className="absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full bg-cyan-500/25 blur-[120px] animate-pulse" />
        <div className="absolute -bottom-28 -right-20 w-[480px] h-[480px] rounded-full bg-indigo-500/30 blur-[130px]" />
        <div className="absolute top-1/3 right-1/4 w-[240px] h-[240px] rounded-full bg-blue-400/15 blur-[90px]" />
      </div>

      {/* 3D Liquid Glass Card */}
      <div className="relative z-10 w-full max-w-md rounded-[28px] bg-white/[0.09] backdrop-blur-2xl border border-white/25 p-7 sm:p-8 space-y-5 shadow-[0_32px_80px_-14px_rgba(0,0,0,0.8),0_0_48px_-12px_rgba(56,189,248,0.25),inset_0_1px_1px_rgba(255,255,255,0.45)]">
        {/* Specular Top Edge Highlight */}
        <div className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />

        <div className="text-center space-y-2.5">
          <div className="flex items-center justify-center">
            <img
              src={branding?.logoUrl ? resolveUploadUrl(branding.logoUrl) : "/saampark-logo.png"}
              alt={branding?.companyName || "Saampark"}
              className="h-14 max-w-[190px] object-contain drop-shadow-[0_8px_20px_rgba(56,189,248,0.35)]"
            />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white drop-shadow-sm">
              {branding?.companyName || "Saampark Technology"}
            </h1>
            <p className="text-xs font-medium text-sky-200/80 mt-0.5">
              {branding?.tagline || "Staff & Admin Direct Workspace Sign In"}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-cyan-200 text-[10.5px] font-bold tracking-wide uppercase shadow-inner">
            <Building2 size={12} className="text-cyan-300" /> Executive CRM Workspace
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl border border-rose-400/40 bg-rose-500/15 backdrop-blur-md text-rose-100 text-xs flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-300" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label required className="text-xs font-bold text-slate-200">Work Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@saamparktechnology.com"
              leftIcon={<Mail size={15} className="text-cyan-300" />}
              autoComplete="email"
              className="h-11 rounded-xl bg-white/[0.08] border-white/20 text-white placeholder:text-slate-300/55 focus-visible:border-cyan-400/70 focus-visible:bg-white/[0.13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)]"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label required className="text-xs font-bold text-slate-200">Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                leftIcon={<Lock size={15} className="text-cyan-300" />}
                autoComplete="current-password"
                className="h-11 rounded-xl pr-10 bg-white/[0.08] border-white/20 text-white placeholder:text-slate-300/55 focus-visible:border-cyan-400/70 focus-visible:bg-white/[0.13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <Button
            type="submit"
            className="w-full h-11 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-bold text-sm border-0 border-b-[3px] border-blue-900/80 shadow-[0_14px_30px_-6px_rgba(37,99,235,0.65),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all"
            isLoading={loading}
          >
            <KeyRound size={15} /> Sign In to Workspace
          </Button>
        </form>

        <div className="pt-3.5 border-t border-white/15 space-y-2 text-[11.5px] text-center text-slate-300">
          <p>
            Are you a client?{" "}
            <Link href="/client-login" className="font-bold text-cyan-300 hover:text-cyan-200 hover:underline inline-flex items-center gap-1">
              <ShieldCheck size={12} /> Client 360° Portal Login
            </Link>
          </p>
          {groupLoginUrl && (
            <p className="text-[11px] text-slate-400">
              Multi-company executive?{" "}
              <a href={groupLoginUrl} className="text-slate-200 hover:text-cyan-300 hover:underline inline-flex items-center gap-0.5">
                Group SSO <ExternalLink size={10} />
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
