"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FolderKanban,
  Gift,
  IndianRupee,
  Layers,
  Receipt,
  Sun,
  Ticket,
} from "lucide-react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/common/components/ui/card";
import { StatusBadge } from "@/common/components/StatusBadge";
import { formatDateDMY } from "@/common/utility/dateFormat";
import type { DashboardSummaryData } from "../hooks/useDashboardSummary";

export function ClientDashboardView({
  data,
  firstName,
  companyName,
  clientId,
  todayLabel,
  fyLabel,
  greeting,
}: {
  data: DashboardSummaryData;
  firstName: string;
  companyName: string;
  clientId?: string | null;
  todayLabel: string;
  fyLabel: string;
  greeting: string;
}) {
  const projects = data.myProjects ?? [];
  const engagements = data.myEngagements ?? [];
  const recentInvoices = data.invoicesBreakdown?.recent ?? [];
  const openTickets = data.openTicketsList ?? [];

  return (
    <div className="space-y-5">
      {/* Client Portal Hero */}
      <div className="rounded-sm bg-gradient-to-r from-[#0A1128] via-[#13325f] to-[#0284c7] text-white p-5 shadow-lg border border-sky-900/50 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-200">
            <Sun size={13} /> {todayLabel} • FY {fyLabel} • Client 360° Portal
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {greeting}, {firstName}!
          </h1>
          <p className="text-xs text-sky-100/90">
            {companyName} — Track your live projects, active subscriptions, invoices &amp; support requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {clientId && (
            <Link href={`/clients/${clientId}`}>
              <Button size="sm" variant="success">My 360° Portal <ArrowRight size={13} /></Button>
            </Link>
          )}
          <Link href="/invoices"><Button size="sm" variant="secondary"><Receipt size={13} /> My Invoices</Button></Link>
          <Link href="/tickets"><Button size="sm" variant="secondary"><Ticket size={13} /> Support Tickets</Button></Link>
        </div>
      </div>

      {/* 4 Client KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Active Projects</p>
              <p className="text-2xl font-black font-mono text-foreground mt-0.5">{data.projectsBreakdown.total}</p>
              <p className="text-[11px] text-blue-600 font-semibold mt-0.5">{data.projectsBreakdown.avgProgress}% Avg Progress</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center"><FolderKanban size={20} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Active Subscriptions</p>
              <p className="text-2xl font-black font-mono text-foreground mt-0.5">{engagements.length}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Retainers &amp; AMC</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><Layers size={20} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Total Paid</p>
              <p className="text-2xl font-black font-mono text-emerald-600 mt-0.5">₹{(data.financials?.totalCollected ?? 0).toLocaleString("en-IN")}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{data.invoicesBreakdown.fullyPaid.count} Paid Invoices</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><IndianRupee size={20} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Balance Due</p>
              <p className="text-2xl font-black font-mono text-rose-600 mt-0.5">₹{(data.financials?.totalReceivable ?? 0).toLocaleString("en-IN")}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{data.invoicesBreakdown.dueCount} Pending Invoices</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center"><Receipt size={20} /></div>
          </CardContent>
        </Card>
      </div>

      {/* Projects & Subscriptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <FolderKanban size={14} className="text-primary" /> My Projects ({projects.length})
              </CardTitle>
              <Link href="/projects" className="text-[11px] font-bold text-primary hover:underline">View All →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {projects.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No projects yet.</p>
            ) : (
              projects.map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="block p-2.5 rounded-sm border border-border hover:border-primary/50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold truncate">{p.projectCode} — {p.title}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div style={{ width: `${Math.min(100, p.progressPercent)}%` }} className="h-full bg-primary rounded-full" />
                    </div>
                    <span className="font-mono font-bold text-foreground">{p.progressPercent}%</span>
                    {p.deadlineDate && <span className="font-mono">Due {formatDateDMY(p.deadlineDate)}</span>}
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Receipt size={14} className="text-emerald-600" /> My Recent Invoices
              </CardTitle>
              <Link href="/invoices" className="text-[11px] font-bold text-primary hover:underline">All Invoices →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentInvoices.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No invoices generated yet.</p>
            ) : (
              recentInvoices.map((inv) => (
                <Link key={inv.id} href={`/invoices/${inv.id}`} className="p-2.5 rounded-sm border border-border flex items-center justify-between gap-2 hover:border-primary/50">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-primary">{inv.invoiceNo}</p>
                    <p className="text-[10.5px] text-muted-foreground">{formatDateDMY(inv.invoiceDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-extrabold">₹{inv.grandTotal.toLocaleString("en-IN")}</p>
                    {inv.balanceDue > 0 && <p className="text-[10px] font-mono text-rose-600 font-bold">Due: ₹{inv.balanceDue.toLocaleString("en-IN")}</p>}
                  </div>
                  <StatusBadge status={inv.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Subscriptions & Support Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Gift size={14} className="text-emerald-600" /> Active Services &amp; Renewals
              </CardTitle>
              <Link href="/engagements" className="text-[11px] font-bold text-primary hover:underline">View All →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {engagements.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No active subscriptions.</p>
            ) : (
              engagements.map((en) => (
                <Link key={en.id} href={`/engagements/${en.id}`} className="p-2.5 rounded-sm border border-border flex items-center justify-between gap-2 hover:border-emerald-400">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{en.service?.name || "Subscription"}{en.plan?.name ? ` (${en.plan.name})` : ""}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">{en.engagementCode}</p>
                  </div>
                  {en.serviceEndDate && (
                    <Badge tone="amber"><Clock size={10} className="mr-1" /> {formatDateDMY(en.serviceEndDate)}</Badge>
                  )}
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                <Ticket size={14} className="text-rose-500" /> Open Support Tickets ({openTickets.length})
              </CardTitle>
              <Link href="/tickets" className="text-[11px] font-bold text-primary hover:underline">Support Desk →</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {openTickets.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">No open support tickets.</p>
            ) : (
              openTickets.map((tk) => (
                <Link key={tk.id} href="/tickets" className="p-2.5 rounded-sm border border-border flex items-center justify-between gap-2 hover:border-primary/50">
                  <div className="min-w-0">
                    <p className="font-bold truncate">{tk.ticketNo} — {tk.subject}</p>
                    <p className="text-[10px] text-muted-foreground">Priority: {tk.priority}</p>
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
