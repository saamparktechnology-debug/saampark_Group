"use client";

import { ArrowRight, Building2, Globe, Shield, Sparkles } from "lucide-react";
import { AppPopup } from "@/common/components/AppPopup";
import { Button } from "@/common/components/ui/button";
import { Badge } from "@/common/components/ui/badge";
import type { GroupCompanyChoice } from "@/store/useAuthStore";

interface CompanyPickerModalProps {
  visible: boolean;
  onClose: () => void;
  companies: GroupCompanyChoice[];
  isSuperAdmin: boolean;
  isLoading: boolean;
  onSelectCompany: (choice: GroupCompanyChoice) => void;
  onEnterControlPlane: () => void;
}

export function CompanyPickerModal({
  visible,
  onClose,
  companies,
  isSuperAdmin,
  isLoading,
  onSelectCompany,
  onEnterControlPlane,
}: CompanyPickerModalProps) {
  return (
    <AppPopup
      visible={visible}
      onClose={onClose}
      title="Select Company Workspace"
      subtitle="Choose a workspace to launch via Single Sign-On."
      size="md"
      footer={
        isSuperAdmin ? (
          <Button variant="secondary" size="sm" onClick={onEnterControlPlane}>
            <Shield size={14} /> Open Group Control Plane
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-3">
        {companies.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            No active companies assigned to this account yet.
          </p>
        ) : (
          companies.map((entry) => {
            const accent = entry.company.accentColorHex || "#2563eb";
            const logoSrc =
              entry.company.logoUrl && /^https?:\/\//i.test(entry.company.logoUrl)
                ? entry.company.logoUrl
                : "/saampark-logo.png";
            const primaryRole = entry.roles?.[0]?.name;
            return (
              <button
                key={entry.company.id}
                type="button"
                disabled={isLoading}
                onClick={() => onSelectCompany(entry)}
                className="group w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-gradient-to-r from-white to-slate-50/80 dark:from-slate-900 dark:to-slate-900/60 p-4 flex items-center gap-3.5 shadow-sm hover:shadow-md hover:border-blue-500/60 transition-all cursor-pointer disabled:opacity-60 relative overflow-hidden"
              >
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl"
                />
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center p-1.5 shrink-0 ml-1">
                  <img
                    src={logoSrc}
                    alt={entry.company.name}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/saampark-logo.png";
                    }}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-extrabold text-foreground truncate">{entry.company.name}</p>
                    <Badge tone="blue">{entry.company.code}</Badge>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                      <Globe size={11} className="text-blue-500" /> {entry.company.primaryDomain}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <Sparkles size={10} /> {primaryRole || `${entry.roleCount} ${entry.roleCount === 1 ? "Role" : "Roles"}`}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold shadow-xs group-hover:bg-blue-700 transition-colors shrink-0">
                  Open <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })
        )}
        {isSuperAdmin && (
          <button
            type="button"
            onClick={onEnterControlPlane}
            className="w-full text-left border border-dashed border-primary/50 bg-primary/5 p-3 rounded-sm flex items-center gap-3 hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-sm bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-foreground">Group Control Plane Console</p>
              <p className="text-[11px] text-muted-foreground">Manage companies, DB provisioning, users, roles & SMTP</p>
            </div>
            <ArrowRight size={15} className="text-primary shrink-0" />
          </button>
        )}
      </div>
    </AppPopup>
  );
}
