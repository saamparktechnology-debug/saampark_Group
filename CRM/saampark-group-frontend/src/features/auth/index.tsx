"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { useAuthStore, type GroupCompanyChoice, type GroupRoleChoice } from "@/store/useAuthStore";
import { loginSchema, type LoginFormValues } from "./schemas/login.schema";
import { loginFormDefaults } from "./constants/loginFormDefaults";
import { useGroupLogin, useSelectContext } from "./hooks/useGroupAuth";
import { CompanyPickerModal } from "./components/CompanyPickerModal";
import { RolePickerModal } from "./components/RolePickerModal";

export function LoginIndex() {
  const router = useRouter();
  const { token, user, hydrated, setSession } = useAuthStore();

  React.useEffect(() => {
    if (hydrated && token && user?.isSuperAdmin) {
      router.replace("/dashboard");
    }
  }, [hydrated, token, user, router]);
  const loginMutation = useGroupLogin();
  const selectContextMutation = useSelectContext();

  const [showPassword, setShowPassword] = React.useState(false);
  const [companyPickerOpen, setCompanyPickerOpen] = React.useState(false);
  const [rolePickerOpen, setRolePickerOpen] = React.useState(false);
  const [companies, setCompanies] = React.useState<GroupCompanyChoice[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);
  const [selectedCompany, setSelectedCompany] = React.useState<GroupCompanyChoice | null>(null);
  const [roleChoices, setRoleChoices] = React.useState<GroupRoleChoice[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: loginFormDefaults,
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const data = await loginMutation.mutateAsync(values);
      setSession(data.token, data.user, data.companies);
      setCompanies(data.companies);
      setIsSuperAdmin(data.user.isSuperAdmin);
      toast.success(`Welcome back, ${data.user.fullName}`);

      if (data.user.isSuperAdmin) {
        router.push("/dashboard");
      } else {
        setCompanyPickerOpen(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    }
  };

  const handleSelectCompany = async (choice: GroupCompanyChoice) => {
    setSelectedCompany(choice);
    try {
      const res = await selectContextMutation.mutateAsync({
        companyId: choice.company.id,
        targetDomain: choice.company.primaryDomain,
      });
      if (res.requiresRolePicker && res.roles) {
        setRoleChoices(res.roles);
        setCompanyPickerOpen(false);
        setRolePickerOpen(true);
        return;
      }
      if (res.redirectUrl) {
        toast.success(`Redirecting to ${choice.company.name}...`);
        window.location.href = res.redirectUrl;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to open company");
    }
  };

  const handleSelectRole = async (role: GroupRoleChoice) => {
    if (!selectedCompany) return;
    try {
      const res = await selectContextMutation.mutateAsync({
        companyId: selectedCompany.company.id,
        roleId: role.id,
        targetDomain: selectedCompany.company.primaryDomain,
      });
      if (res.redirectUrl) {
        toast.success(`Opening ${selectedCompany.company.name} as ${role.name}...`);
        window.location.href = res.redirectUrl;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to issue SSO handoff");
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 bg-[#050a18] overflow-hidden select-none">
      {/* Liquid Aurora 3D Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(14,165,233,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.28),_transparent_55%),linear-gradient(135deg,#040814_0%,#0b1736_50%,#112659_100%)]" />
        <div className="absolute -top-[18%] -left-[10%] w-[520px] h-[520px] rounded-full bg-cyan-500/25 blur-[130px] animate-pulse" />
        <div className="absolute -bottom-[18%] -right-[10%] w-[520px] h-[520px] rounded-full bg-indigo-500/30 blur-[140px]" />
        <div className="absolute inset-0 bg-auth-grid opacity-25" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[28px] bg-white/[0.09] backdrop-blur-2xl border border-white/25 p-7 sm:p-9 shadow-[0_32px_80px_-14px_rgba(0,0,0,0.8),0_0_48px_-12px_rgba(56,189,248,0.25),inset_0_1px_1px_rgba(255,255,255,0.45)]">
        <div className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />

        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-3 flex items-center justify-center">
            <img
              src="/saampark-logo.png"
              alt="Saampark Group"
              className="h-14 w-auto object-contain drop-shadow-[0_8px_20px_rgba(56,189,248,0.35)]"
            />
          </div>
          <h1 className="text-xl font-black tracking-tight text-white drop-shadow-sm">SAAMPARK GROUP</h1>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300 mt-1">
            Aspire For Optimum Excellence
          </p>
          <p className="text-xs font-medium text-sky-100/80 mt-1.5">
            Single Sign-On for all companies &amp; Control Plane
          </p>
          <div className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-1 rounded-full bg-white/10 text-cyan-200 border border-white/20 text-[11px] font-bold shadow-inner">
            <ShieldCheck size={13} className="text-cyan-300" /> Central Auth Portal
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" required className="text-xs font-bold text-slate-200">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="superadmin@saampark.com"
              leftIcon={<Mail size={15} className="text-cyan-300" />}
              className="h-11 rounded-xl bg-white/[0.08] border-white/20 text-white placeholder:text-slate-300/55 focus-visible:border-cyan-400/70 focus-visible:bg-white/[0.13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)]"
              {...register("email")}
            />
            {errors.email && <p className="text-[11px] text-rose-300 mt-1">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" required className="text-xs font-bold text-slate-200">Password</Label>
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              leftIcon={<Lock size={15} className="text-cyan-300" />}
              className="h-11 rounded-xl bg-white/[0.08] border-white/20 text-white placeholder:text-slate-300/55 focus-visible:border-cyan-400/70 focus-visible:bg-white/[0.13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)]"
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              }
              {...register("password")}
            />
            {errors.password && <p className="text-[11px] text-rose-300 mt-1">{errors.password.message}</p>}
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full h-11 rounded-xl text-sm font-bold bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white border-0 border-b-[3px] border-blue-900/80 shadow-[0_14px_30px_-6px_rgba(37,99,235,0.65),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 transition-all"
            isLoading={loginMutation.isPending}
          >
            Sign In to Saampark Group
          </Button>
        </form>

        <p className="text-[11px] font-medium text-center text-slate-300/85 mt-5 pt-4 border-t border-white/15">
          After login, choose your company workspace. If multiple roles are assigned, you&apos;ll pick one next.
        </p>
      </div>

      <CompanyPickerModal
        visible={companyPickerOpen}
        onClose={() => setCompanyPickerOpen(false)}
        companies={companies}
        isSuperAdmin={isSuperAdmin}
        isLoading={selectContextMutation.isPending}
        onSelectCompany={handleSelectCompany}
        onEnterControlPlane={() => router.push("/dashboard")}
      />

      <RolePickerModal
        visible={rolePickerOpen}
        onClose={() => setRolePickerOpen(false)}
        companyName={selectedCompany?.company.name || ""}
        roles={roleChoices}
        isLoading={selectContextMutation.isPending}
        onSelectRole={handleSelectRole}
      />
    </div>
  );
}
