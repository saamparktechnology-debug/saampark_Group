"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ChevronDown, LogOut, Menu, Settings, Shield } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/common/utility/apiClient";
import { useIsMobile } from "@/common/hooks/useIsMobile";
import { useUIStore } from "@/store/useUIStore";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/common/components/ui/button";

export function Topbar() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { resolvedTheme, setTheme } = useTheme();
  const { isSidebarCollapsed, toggleSidebar, setMobileDrawerOpen } = useUIStore();
  const { user, clearSession } = useAuthStore();
  const [mounted, setMounted] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const profileRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!profileOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [profileOpen]);

  const handleLogout = async () => {
    try {
      await apiClient.post("/api/auth/logout");
    } catch {
      // ignore
    }
    clearSession();
    toast.success("Logged out cleanly");
    router.replace("/login");
  };

  return (
    <header
      style={{ left: isMobile ? 0 : isSidebarCollapsed ? 64 : 256 }}
      className="fixed top-0 right-0 h-16 z-30 border-b border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#121826]/95 backdrop-blur-md shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 transition-[left] duration-200"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Button variant="ghost" size="icon" className="shrink-0" onClick={() => (isMobile ? setMobileDrawerOpen(true) : toggleSidebar())}>
          <Menu size={18} />
        </Button>
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs min-w-0 max-w-full">
          <div className="w-6 h-6 rounded-sm bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <Shield size={13} />
          </div>
          <div className="leading-tight min-w-0">
            <p className="text-[11px] font-extrabold text-foreground truncate">SAAMPARK GROUP CONTROL PLANE</p>
            <p className="hidden sm:block text-[10px] text-muted-foreground truncate">Central Auth • Companies • Dynamic Roles • SSO</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {user && (
          <div className="relative pl-2 border-l border-border" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full sm:rounded-xl py-0.5 px-1 sm:pr-2 hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {user.fullName.slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold text-foreground">{user.fullName}</p>
                <p className="text-[10px] text-muted-foreground">{user.isSuperAdmin ? "Super Administrator" : "Group User"}</p>
              </div>
              <ChevronDown size={13} className={`hidden sm:block text-muted-foreground transition-transform ${profileOpen ? "rotate-180" : ""}`} />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden text-xs">
                <div className="px-3.5 py-2.5 bg-muted/50 border-b border-border">
                  <p className="font-extrabold text-foreground truncate">{user.fullName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  <Link href="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-surface-hover font-semibold text-foreground">
                    <Settings size={14} className="text-slate-500" />
                    <span>Settings</span>
                  </Link>
                  {mounted && (
                    <div className="flex items-center justify-between px-2.5 py-2 rounded-lg">
                      <span className="font-semibold text-foreground">Appearance</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={resolvedTheme === "dark"}
                        aria-label="Toggle theme"
                        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 cursor-pointer ${
                          resolvedTheme === "dark"
                            ? "bg-slate-800 border border-slate-700 shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]"
                            : "bg-slate-200/90 border border-slate-300/80 shadow-[inset_0_2px_4px_rgba(15,23,42,0.16)]"
                        }`}
                      >
                        <span
                          className={`inline-block h-4.5 w-4.5 rounded-full transition-transform duration-300 ${
                            resolvedTheme === "dark"
                              ? "translate-x-5 bg-gradient-to-br from-slate-500 to-slate-700 shadow-[0_2px_5px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.2)]"
                              : "translate-x-0 bg-gradient-to-br from-white to-slate-100 shadow-[0_2px_5px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,1)]"
                          }`}
                        />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      void handleLogout();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 font-bold cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
