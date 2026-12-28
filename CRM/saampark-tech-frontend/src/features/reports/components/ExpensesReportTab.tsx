"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, FileText, FolderKanban, Layers, RefreshCw, Wallet } from "lucide-react";
import { DataTable } from "@/common/components/DataTable";
import { KpiCard } from "@/common/components/KpiCard";
import { StatusBadge } from "@/common/components/StatusBadge";
import { Badge } from "@/common/components/ui/badge";
import { resolveUploadUrl } from "@/common/utility/apiClient";
import { formatDateDMY } from "@/common/utility/dateFormat";
import type { ExpensesAnalyticsReport } from "../hooks/useReports";

export function ExpensesReportTab({ data, isLoading }: { data?: ExpensesAnalyticsReport; isLoading?: boolean }) {
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "PROJECT" | "ENGAGEMENT" | "COMPANY">("ALL");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");

  const items = useMemo(() => {
    let list = data?.items ?? [];
    if (scopeFilter !== "ALL") list = list.filter((x) => x.scope === scopeFilter);
    if (projectFilter !== "ALL") list = list.filter((x) => x.projectId === projectFilter);
    return list;
  }, [data?.items, projectFilter, scopeFilter]);

  const columns = useMemo<ColumnDef<ExpensesAnalyticsReport["items"][number]>[]>(
    () => [
      { accessorKey: "expenseCode", header: "Code", cell: ({ row }) => <span className="font-mono font-bold">{row.original.expenseCode}</span> },
      {
        accessorKey: "title",
        header: "Expense & Category",
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-foreground">{row.original.title}</p>
            <p className="text-[10.5px] text-muted-foreground">{row.original.categoryName} • {row.original.branchName}</p>
          </div>
        ),
      },
      {
        accessorKey: "scope",
        header: "Linked To",
        cell: ({ row }) => {
          const r = row.original;
          if (r.projectId) {
            return (
              <Link href={`/projects/${r.projectId}`} className="text-primary hover:underline font-semibold">
                <Badge tone="blue">Project: {r.projectCode}</Badge>
                <p className="text-[10.5px] text-muted-foreground truncate max-w-[160px]">{r.projectTitle}</p>
              </Link>
            );
          }
          if (r.engagementId) {
            return (
              <Link href={`/engagements/${r.engagementId}`} className="text-purple-600 hover:underline font-semibold">
                <Badge tone="purple">DM / Retainer: {r.engagementCode}</Badge>
              </Link>
            );
          }
          return <Badge tone="slate">Company Overhead</Badge>;
        },
      },
      { accessorKey: "expenseDate", header: "Date", cell: ({ row }) => <span className="font-mono">{formatDateDMY(row.original.expenseDate)}</span> },
      { accessorKey: "paymentMode", header: "Mode", cell: ({ row }) => <span className="text-xs font-semibold">{row.original.paymentMode}</span> },
      { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="font-mono font-extrabold text-rose-600">₹{row.original.amount.toLocaleString("en-IN")}</span> },
      {
        accessorKey: "approvalStatus",
        header: "Status & Bill",
        cell: ({ row }) => (
          <div className="inline-flex items-center gap-1.5">
            <StatusBadge status={row.original.approvalStatus} />
            {row.original.billFileUrl && (
              <a href={resolveUploadUrl(row.original.billFileUrl)} target="_blank" rel="noreferrer" className="text-primary hover:underline" title="View Bill">
                <FileText size={13} />
              </a>
            )}
          </div>
        ),
      },
    ],
    []
  );

  const s = data?.summary;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon={Wallet} colorClass="bg-gradient-to-br from-rose-500 to-pink-600" value={`₹${(s?.totalAmount ?? 0).toLocaleString("en-IN")}`} label="Total Expenses" badgeText={`${s?.totalCount ?? 0} Entries`} badgeTone="rose" />
        <KpiCard icon={FolderKanban} colorClass="bg-gradient-to-br from-blue-500 to-indigo-600" value={`₹${(s?.projectLinkedAmount ?? 0).toLocaleString("en-IN")}`} label="Project-Wise Expenses" badgeText={`${data?.byProject.length ?? 0} Projects`} badgeTone="blue" />
        <KpiCard icon={RefreshCw} colorClass="bg-gradient-to-br from-purple-500 to-violet-600" value={`₹${(s?.retainerLinkedAmount ?? 0).toLocaleString("en-IN")}`} label="DM & Retainer Expenses" badgeText="Subscription Linked" badgeTone="purple" />
        <KpiCard icon={Building2} colorClass="bg-gradient-to-br from-amber-500 to-orange-600" value={`₹${(s?.generalCompanyAmount ?? 0).toLocaleString("en-IN")}`} label="Company General" badgeText={`GST Input: ₹${(s?.gstInputTotal ?? 0).toLocaleString("en-IN")}`} badgeTone="amber" />
      </div>

      {/* Category & Project-Wise Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-3d p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold inline-flex items-center gap-1.5"><Layers size={14} className="text-primary" /> Category-Wise Expense Breakdown</h3>
          {(data?.byCategory ?? []).length === 0 ? <p className="text-xs text-muted-foreground">No expenses recorded in this period.</p> : (
            <div className="space-y-2">
              {data!.byCategory.map((c) => (
                <div key={c.categoryName} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{c.categoryName} <span className="text-muted-foreground font-normal">({c.count})</span></span>
                    <span className="font-mono font-bold">₹{c.totalAmount.toLocaleString("en-IN")} ({c.sharePercent}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-rose-500 to-amber-500" style={{ width: `${Math.min(100, c.sharePercent)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-3d p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold inline-flex items-center gap-1.5"><FolderKanban size={14} className="text-blue-600" /> Project-Wise Expense Summary</h3>
            {projectFilter !== "ALL" && (
              <button type="button" onClick={() => setProjectFilter("ALL")} className="text-[11px] font-bold text-primary hover:underline cursor-pointer">Clear Project Filter</button>
            )}
          </div>
          {(data?.byProject ?? []).length === 0 ? <p className="text-xs text-muted-foreground">No project-linked expenses in this period.</p> : (
            <div className="divide-y divide-border/70 max-h-60 overflow-y-auto">
              {data!.byProject.map((p) => (
                <div key={p.projectId} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => { setScopeFilter("PROJECT"); setProjectFilter(p.projectId); }}
                    className="text-left min-w-0 hover:underline cursor-pointer"
                  >
                    <p className="font-bold text-primary truncate">{p.projectCode} — {p.title}</p>
                    <p className="text-[10.5px] text-muted-foreground">{p.clientName} • {p.count} expense(s)</p>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-extrabold text-rose-600">₹{p.totalAmount.toLocaleString("en-IN")}</span>
                    <Link href={`/projects/${p.projectId}`} className="text-[11px] font-bold text-primary hover:underline">Open →</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scope Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {([
          ["ALL", `All Expenses (${data?.items.length ?? 0})`],
          ["PROJECT", `Project Expenses (${data?.items.filter((x) => x.scope === "PROJECT").length ?? 0})`],
          ["ENGAGEMENT", `DM / Retainer (${data?.items.filter((x) => x.scope === "ENGAGEMENT").length ?? 0})`],
          ["COMPANY", `Company Overhead (${data?.items.filter((x) => x.scope === "COMPANY").length ?? 0})`],
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => { setScopeFilter(k); if (k !== "PROJECT") setProjectFilter("ALL"); }}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              scopeFilter === k ? "bg-primary text-white border-primary" : "bg-surface text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        exportFilename="all-expenses-analytics.csv"
        searchPlaceholder="Search expense code, title, project, category..."
      />
    </div>
  );
}
