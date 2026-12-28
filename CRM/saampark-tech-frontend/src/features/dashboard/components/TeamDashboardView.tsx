"use client";

import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  ListChecks,
  Plus,
  Sun,
  Target,
  Ticket,
  UserCheck,
  Wallet,
} from "lucide-react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/common/components/ui/card";
import { StatusBadge } from "@/common/components/StatusBadge";
import { formatDateDMY } from "@/common/utility/dateFormat";
import { formatTime12Hr } from "@/common/utility/timeFormat";
import { useTenantStore } from "@/store/useTenantStore";
import type { DashboardSummaryData } from "../hooks/useDashboardSummary";

export function TeamDashboardView({
  data,
  firstName,
  roleName,
  companyName,
  todayLabel,
  fyLabel,
  greeting,
}: {
  data: DashboardSummaryData;
  firstName: string;
  roleName: string;
  companyName: string;
  todayLabel: string;
  fyLabel: string;
  greeting: string;
}) {
  const { canViewModule } = useTenantStore();
  const mode = data.dashboardMode || "TEAM";
  const isSales = mode === "SALES";
  const ps = data.personalSummary;
  const myProjects = data.myProjects ?? [];
  const myEngagements = data.myEngagements ?? [];
  const myTasks = data.todayTasksList ?? [];
  const myLeads = data.upcomingFollowUps ?? [];
  const myTickets = data.openTicketsList ?? [];

  return (
    <div className="space-y-5">
      {/* Personal Team Hero Banner */}
      <div className="rounded-sm bg-gradient-to-r from-[#0A1128] via-[#1b3366] to-[#2563eb] text-white p-5 shadow-lg border border-blue-900/50 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Sun size={13} /> {todayLabel} • FY {fyLabel} • {roleName || mode} Workspace
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {greeting}, {firstName}!
          </h1>
          <p className="text-xs text-blue-100/90">
            {companyName} — Your personal workspace for assigned {isSales ? "leads, follow-ups, targets & earnings" : "projects, retainers, daily tasks, attendance & earnings"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canViewModule("TASKS") && (
            <Link href="/tasks"><Button size="sm" variant="secondary"><ListChecks size={13} /> My Tasks</Button></Link>
          )}
          {canViewModule("LEADS") && (
            <Link href="/leads"><Button size="sm" variant="secondary"><Target size={13} /> My Leads</Button></Link>
          )}
          {canViewModule("PROJECTS") && (
            <Link href="/projects"><Button size="sm" variant="secondary"><FolderKanban size={13} /> My Projects</Button></Link>
          )}
          {canViewModule("ATTENDANCE") && (
            <Link href="/attendance"><Button size="sm" variant="success"><UserCheck size={13} /> Attendance</Button></Link>
          )}
        </div>
      </div>

      {/* 4 Personal Role-Relevant KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isSales ? (
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">My Assigned Leads</p>
                <p className="text-2xl font-black font-mono text-foreground mt-0.5">{data.totalLeads}</p>
                <p className="text-[11px] text-amber-600 font-semibold mt-0.5">{myLeads.length} Follow-ups Scheduled</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center"><Target size={20} /></div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Assigned Projects &amp; DM</p>
                <p className="text-2xl font-black font-mono text-foreground mt-0.5">{myProjects.length + myEngagements.length}</p>
                <p className="text-[11px] text-blue-600 font-semibold mt-0.5">{myProjects.length} Projects • {myEngagements.length} Retainers</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center"><Briefcase size={20} /></div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">My Open Tasks</p>
              <p className="text-2xl font-black font-mono text-foreground mt-0.5">{data.tasksBreakdown.open}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">{data.tasksBreakdown.done} Completed</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center"><ListChecks size={20} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">My Attendance (Month)</p>
              <p className="text-2xl font-black font-mono text-emerald-600 mt-0.5">{ps?.myAttendance.presentDays ?? 0}d</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Today: <strong className="text-foreground">{ps?.myAttendance.todayStatus || "Not Punched"}</strong>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><UserCheck size={20} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Eligible Earnings</p>
              <p className="text-2xl font-black font-mono text-emerald-600 mt-0.5">₹{(ps?.myEarnings.eligible ?? 0).toLocaleString("en-IN")}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Paid: ₹{(ps?.myEarnings.paid ?? 0).toLocaleString("en-IN")}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><Wallet size={20} /></div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: My Attendance & Earnings Pulse + My Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Wallet size={14} className="text-emerald-600" /> My Attendance &amp; Earnings
              </CardTitle>
              <Link href="/my-profile" className="text-[11px] font-bold text-primary hover:underline">My Profile →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-sm bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200">
                <p className="text-[10px] font-bold uppercase text-emerald-700">Present</p>
                <p className="text-base font-black font-mono text-emerald-700">{ps?.myAttendance.presentDays ?? 0}</p>
              </div>
              <div className="p-2 rounded-sm bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200">
                <p className="text-[10px] font-bold uppercase text-blue-700">WFH</p>
                <p className="text-base font-black font-mono text-blue-700">{ps?.myAttendance.wfhDays ?? 0}</p>
              </div>
              <div className="p-2 rounded-sm bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200">
                <p className="text-[10px] font-bold uppercase text-amber-700">Leave</p>
                <p className="text-base font-black font-mono text-amber-700">{ps?.myAttendance.leaveDays ?? 0}</p>
              </div>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-border">
              <div className="flex justify-between"><span>Eligible Commission</span><strong className="font-mono text-emerald-600">₹{(ps?.myEarnings.eligible ?? 0).toLocaleString("en-IN")}</strong></div>
              <div className="flex justify-between"><span>Pending Gate / Hold</span><strong className="font-mono text-amber-600">₹{(ps?.myEarnings.pending ?? 0).toLocaleString("en-IN")}</strong></div>
              <div className="flex justify-between"><span>Total Paid Out</span><strong className="font-mono text-foreground">₹{(ps?.myEarnings.paid ?? 0).toLocaleString("en-IN")}</strong></div>
              <div className="flex justify-between"><span>Active Reminders</span><Link href="/reminders" className="font-mono font-bold text-primary hover:underline">{data.activeReminders ?? 0}</Link></div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <ListChecks size={14} className="text-primary" /> My Active Tasks &amp; Deadlines ({myTasks.length})
              </CardTitle>
              {canViewModule("TASKS") && (
                <Link href="/tasks" className="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-0.5"><Plus size={11} /> Manage Tasks</Link>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-64 overflow-y-auto">
            {myTasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground space-y-1">
                <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                <p>All assigned tasks are completed!</p>
              </div>
            ) : (
              myTasks.map((t) => (
                <div key={t.id} className="p-2.5 rounded-sm border border-border flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{t.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10.5px] text-muted-foreground">
                      {t.project && <span className="font-mono text-primary">{t.project.projectCode}</span>}
                      {t.dueDate && <span className="font-mono text-amber-600 font-semibold">Due {formatDateDMY(t.dueDate)}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge status={t.status} />
                    <Badge tone={t.priority === "HIGH" || t.priority === "URGENT" ? "rose" : "blue"}>{t.priority}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: My Assigned Projects / Retainers + My Lead Follow-ups + My Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <FolderKanban size={14} className="text-primary" /> My Assigned Projects ({myProjects.length})
              </CardTitle>
              {canViewModule("PROJECTS") && <Link href="/projects" className="text-[11px] font-bold text-primary hover:underline">All →</Link>}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-60 overflow-y-auto">
            {myProjects.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No projects assigned yet.</p>
            ) : (
              myProjects.map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="block p-2 rounded-sm border border-border hover:border-primary/50 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold truncate">{p.projectCode} — {p.title}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div style={{ width: `${Math.min(100, p.progressPercent)}%` }} className="h-full bg-primary rounded-full" />
                    </div>
                    <span className="font-mono font-bold text-foreground">{p.progressPercent}%</span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {canViewModule("LEADS") ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <CalendarClock size={14} className="text-amber-600" /> My Lead Follow-Ups ({myLeads.length})
                </CardTitle>
                <Link href="/leads" className="text-[11px] font-bold text-primary hover:underline">Leads →</Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-y-auto">
              {myLeads.length === 0 ? (
                <p className="text-muted-foreground text-center py-6">No scheduled follow-ups.</p>
              ) : (
                myLeads.map((l) => (
                  <div key={l.id} className={`p-2 rounded-sm border flex items-center justify-between gap-2 ${l.isLocked ? "border-rose-300 bg-rose-50/30" : "border-border"}`}>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{l.businessName} <span className="font-mono text-[10px] text-muted-foreground">({l.phone})</span></p>
                      <span className={`font-mono text-[10px] font-bold ${l.isLocked ? "text-rose-600" : "text-amber-600"}`}>
                        {l.reminderDate ? formatDateDMY(l.reminderDate) : ""} {formatTime12Hr(l.reminderTime)}
                      </span>
                    </div>
                    {l.isLocked ? <Badge tone="rose">LOCKED</Badge> : <StatusBadge status={l.status} />}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Layers size={14} className="text-emerald-600" /> My Active Retainers ({myEngagements.length})
                </CardTitle>
                {canViewModule("ENGAGEMENTS") && <Link href="/engagements" className="text-[11px] font-bold text-primary hover:underline">All →</Link>}
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-y-auto">
              {myEngagements.length === 0 ? (
                <p className="text-muted-foreground text-center py-6">No retainers assigned yet.</p>
              ) : (
                myEngagements.map((en) => (
                  <Link key={en.id} href={`/engagements/${en.id}`} className="p-2 rounded-sm border border-border flex items-center justify-between gap-2 hover:border-emerald-400">
                    <div className="min-w-0">
                      <p className="font-bold truncate">{en.client?.companyName || "Client"} — {en.service?.name || "Retainer"}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{en.engagementCode}</p>
                    </div>
                    {en.serviceEndDate && <Badge tone="amber"><Clock size={10} className="mr-1" /> {formatDateDMY(en.serviceEndDate)}</Badge>}
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Ticket size={14} className="text-rose-500" /> Assigned Support Tickets ({myTickets.length})
              </CardTitle>
              {canViewModule("TICKETS") && <Link href="/tickets" className="text-[11px] font-bold text-primary hover:underline">Tickets →</Link>}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-60 overflow-y-auto">
            {myTickets.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No open tickets assigned.</p>
            ) : (
              myTickets.map((tk) => (
                <Link key={tk.id} href="/tickets" className="p-2 rounded-sm border border-border flex items-center justify-between gap-2 hover:border-primary/50">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{tk.ticketNo} — {tk.subject}</p>
                    <p className="text-[10px] text-muted-foreground">{tk.client.companyName}</p>
                  </div>
                  <StatusBadge status={tk.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
