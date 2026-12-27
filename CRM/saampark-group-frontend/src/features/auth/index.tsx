"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore, type GroupCompanyChoice, type GroupRoleChoice } from "@/store/useAuthStore";
import { loginSchema, type LoginFormValues } from "./schemas/login.schema";
import { loginFormDefaults } from "./constants/loginFormDefaults";
import { useGroupLogin, useSelectContext } from "./hooks/useGroupAuth";
import { CompanyPickerModal } from "./components/CompanyPickerModal";
import { RolePickerModal } from "./components/RolePickerModal";

const NEU_PANEL_SHADOW =
  "0 32px 72px -12px rgba(4, 12, 32, 0.78), 0 0 42px -10px rgba(56, 189, 248, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.95)";
const NEU_INSET =
  "inset 6px 6px 12px rgba(163, 177, 198, 0.55), inset -6px -6px 12px rgba(255, 255, 255, 0.95)";
const NEU_RAISED_SM =
  "6px 6px 14px rgba(163, 177, 198, 0.6), -6px -6px 14px rgba(255, 255, 255, 0.95)";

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
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 select-none overflow-hidden bg-[#061024]">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(14,165,233,0.28),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(59,130,246,0.32),_transparent_55%),linear-gradient(135deg,#050b1a_0%,#0c1e42_50%,#14326e_100%)]" />
        <div className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-cyan-400/25 blur-[130px] animate-pulse" />
        <div className="absolute -bottom-28 -right-24 w-[480px] h-[480px] rounded-full bg-indigo-500/30 blur-[130px]" />
      </div>
      <div
        className="relative z-10 w-full max-w-[390px] p-8 sm:p-9 rounded-[35px] bg-[#e7ebf0] space-y-5"
        style={{ boxShadow: NEU_PANEL_SHADOW }}
      >
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div
            className="w-16 h-16 rounded-full bg-[#e7ebf0] flex items-center justify-center p-2"
            style={{ boxShadow: NEU_RAISED_SM }}
          >
            <img src="/saampark-logo.png" alt="Saampark Group" className="h-11 w-11 object-contain" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">SAAMPARK GROUP</h1>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2563eb] mt-0.5">
              Central Auth Portal
            </p>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Single Sign-On for all companies
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <input
              id="email"
              type="email"
              placeholder="Email Address"
              className="w-full h-12 px-5 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
              style={{ boxShadow: NEU_INSET }}
              {...register("email")}
            />
            {errors.email && <p className="text-[11px] text-rose-600 mt-1 px-2">{errors.email.message}</p>}
          </div>

          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              className="w-full h-12 pl-5 pr-11 rounded-2xl bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400 text-sm font-medium outline-none transition"
              style={{ boxShadow: NEU_INSET }}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            {errors.password && <p className="text-[11px] text-rose-600 mt-1 px-2">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full h-12 rounded-2xl bg-[#e7ebf0] text-[#2563eb] font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60"
            style={{ boxShadow: NEU_RAISED_SM }}
          >
            {loginMutation.isPending ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 pt-2">
          <ShieldCheck size={13} className="text-[#2563eb]" />
          <span>Choose company workspace after login</span>
        </div>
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
