"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Moon, ShieldCheck, Sun } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { useAuthStore, type GroupCompanyChoice, type GroupRoleChoice } from "@/store/useAuthStore";
import { loginSchema, type LoginFormValues } from "./schemas/login.schema";
import { loginFormDefaults } from "./constants/loginFormDefaults";
import { useGroupLogin, useSelectContext } from "./hooks/useGroupAuth";
import { CompanyPickerModal } from "./components/CompanyPickerModal";
import { RolePickerModal } from "./components/RolePickerModal";
import { AiCircuitBackground } from "./AiCircuitBackground";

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

  const [flipped, setFlipped] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [companyPickerOpen, setCompanyPickerOpen] = React.useState(false);
  const [rolePickerOpen, setRolePickerOpen] = React.useState(false);
  const [companies, setCompanies] = React.useState<GroupCompanyChoice[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);
  const [selectedCompany, setSelectedCompany] = React.useState<GroupCompanyChoice | null>(null);
  const [roleChoices, setRoleChoices] = React.useState<GroupRoleChoice[]>([]);

  // Forgot Password State
  const [forgotMode, setForgotMode] = React.useState(false);
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [resetLoading, setResetLoading] = React.useState(false);

  const {
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: loginFormDefaults,
  });
  const emailVal = watch("email");
  const passwordVal = watch("password");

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

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailVal.trim().toLowerCase();
    if (!cleaned.includes("@")) {
      toast.error("Enter a valid registered email address");
      return;
    }
    setResetLoading(true);
    try {
      const res = await apiClient.post<{ sent?: boolean }>("/api/auth/forgot-password", { email: cleaned });
      setOtpSent(true);
      toast.success(res.message || "If the account exists, a 6-digit OTP has been sent to your email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailVal.trim().toLowerCase();
    if (!cleaned.includes("@") || otpCode.trim().length < 4 || newPassword.length < 8) {
      toast.error("Enter your email, 6-digit OTP, and a new password (min 8 chars)");
      return;
    }
    setResetLoading(true);
    try {
      const res = await apiClient.post("/api/auth/reset-password-otp", {
        email: cleaned,
        otp: otpCode.trim(),
        newPassword,
      });
      toast.success(res.message || "Password reset successful! You can now log in.");
      setForgotMode(false);
      setOtpSent(false);
      setOtpCode("");
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setResetLoading(false);
    }
  };

  const renderCard = (isDark: boolean) => (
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
      <div className="space-y-3.5">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center p-2 ${
              isDark ? "bg-[#141c2f]" : "bg-[#e7ebf0]"
            }`}
            style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
          >
            <img src="/saampark-logo.png" alt="Saampark Group" className="h-11 w-11 object-contain" />
          </div>
          <div>
            <h1 className={`text-2xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-800"}`}>
              SAAMPARK GROUP
            </h1>
            <p className={`text-[11px] font-bold uppercase tracking-[0.16em] mt-0.5 ${isDark ? "text-sky-400" : "text-[#2563eb]"}`}>
              Central Auth Portal
            </p>
            <p className={`text-xs font-medium mt-1 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
              Single Sign-On for all companies
            </p>
          </div>
        </div>

        {forgotMode ? (
          <form onSubmit={otpSent ? handleResetPassword : handleSendResetOtp} className="space-y-3">
            <div>
              <input
                type="email"
                placeholder="Registered Email Address"
                value={emailVal}
                onChange={(e) => setValue("email", e.target.value, { shouldDirty: true })}
                className={`w-full h-12 px-5 rounded-2xl text-sm font-medium outline-none transition ${
                  isDark
                    ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                    : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
                }`}
                style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
              />
            </div>

            {otpSent && (
              <>
                <div>
                  <input
                    type="text"
                    placeholder="6-Digit OTP"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className={`w-full h-12 px-5 rounded-2xl text-sm font-mono font-bold outline-none transition ${
                      isDark
                        ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                        : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
                    }`}
                    style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                  />
                </div>
                <div>
                  <input
                    type="password"
                    placeholder="New Password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`w-full h-12 px-5 rounded-2xl text-sm font-medium outline-none transition ${
                      isDark
                        ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                        : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
                    }`}
                    style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={resetLoading}
              className={`w-full h-12 rounded-2xl font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${
                isDark ? "bg-[#141c2f] text-sky-400" : "bg-[#e7ebf0] text-[#2563eb]"
              }`}
              style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
            >
              {resetLoading ? "Please wait..." : otpSent ? "Verify OTP & Reset Password" : "Send Reset OTP"}
            </button>

            <div className="flex items-center justify-between text-xs font-semibold px-1">
              {otpSent ? (
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className={`cursor-pointer hover:underline ${isDark ? "text-slate-300" : "text-slate-600"}`}
                >
                  Resend OTP
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => { setForgotMode(false); setOtpSent(false); setOtpCode(""); setNewPassword(""); }}
                className={`cursor-pointer hover:underline ${isDark ? "text-sky-400" : "text-[#2563eb]"}`}
              >
                Back to Login
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <input
                type="email"
                placeholder="Email Address"
                value={emailVal}
                onChange={(e) => setValue("email", e.target.value, { shouldDirty: true })}
                className={`w-full h-12 px-5 rounded-2xl text-sm font-medium outline-none transition ${
                  isDark
                    ? "bg-[#141c2f] text-white placeholder:text-slate-400"
                    : "bg-[#e7ebf0] text-slate-700 placeholder:text-slate-400"
                }`}
                style={{ boxShadow: isDark ? DARK_INSET : LIGHT_INSET }}
              />
              {errors.email && <p className="text-[11px] text-rose-500 mt-1 px-2">{errors.email.message}</p>}
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={passwordVal}
                onChange={(e) => setValue("password", e.target.value, { shouldDirty: true })}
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
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              {errors.password && <p className="text-[11px] text-rose-500 mt-1 px-2">{errors.password.message}</p>}
            </div>

            <div className="flex justify-end px-1">
              <button
                type="button"
                onClick={() => setForgotMode(true)}
                className={`text-xs font-semibold cursor-pointer hover:underline ${
                  isDark ? "text-sky-400" : "text-[#2563eb]"
                }`}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className={`w-full h-12 rounded-2xl font-extrabold text-sm tracking-wide transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 ${
                isDark ? "bg-[#141c2f] text-sky-400" : "bg-[#e7ebf0] text-[#2563eb]"
              }`}
              style={{ boxShadow: isDark ? DARK_RAISED : LIGHT_RAISED }}
            >
              {loginMutation.isPending ? "Signing in..." : "Login"}
            </button>
          </form>
        )}

        <div className={`flex items-center justify-center gap-1.5 text-[11px] font-medium ${isDark ? "text-slate-300" : "text-slate-500"}`}>
          <ShieldCheck size={13} className={isDark ? "text-sky-400" : "text-[#2563eb]"} />
          <span>Choose company workspace after login</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 pt-2">
        <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        </span>
        <button
          type="button"
          onClick={() => setFlipped(!isDark)}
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
    <div className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 select-none overflow-hidden bg-[#040917]">
      <AiCircuitBackground />
      <div className="relative z-10 w-full max-w-[390px]" style={{ perspective: "1200px" }}>
        <div
          className="relative w-full transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            minHeight: forgotMode && otpSent ? "560px" : "515px",
          }}
        >
          {renderCard(false)}
          {renderCard(true)}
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
