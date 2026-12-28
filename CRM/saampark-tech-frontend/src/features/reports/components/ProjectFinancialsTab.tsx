"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { AlertCircle, CheckCircle2, ExternalLink, FolderKanban, IndianRupee, Receipt, TrendingUp, Wallet } from "lucide-react";
import { DataTable } from "@/common/components/DataTable";
import { KpiCard } from "@/common/components/KpiCard";
import { StatusBadge } from "@/common/components/StatusBadge";
import { AppPopup } from "@/common/components/AppPopup";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { formatDateDMY } from "@/common/utility/dateFormat";
import type { ProjectFinancialRow, ProjectFinancialsReport } from "../hooks/useReports";

export function ProjectFinancialsTab({ data, isLoading }: { data?: ProjectFinancialsReport; isLoading?: boolean }) {
  const [filter, setFilter] = useState<"ALL" | "DUE" | "EXPENSES" | "COMPLETED">("ALL");
  const [selected, setSelected] = useState<ProjectFinancialRow | null>(null);

  const rows = useMemo(() => {
    const list = data?.rows ?? [];
    if (filter === "DUE") return list.filter((r) => r.dueAmount > 0);
    if (filter === "EXPENSES") return list.filter((r) => r.expenseAmount > 0);
    if (filter === "COMPLETED") return list.filter((r) => r.status === "COMPLETED");
    return list;
  }, [data?.rows, filter]);

  const columns = useMemo<ColumnDef<ProjectFinancialRow>[]>(
    () => [
      {
        accessorKey: "projectCode",
        header: "Project",
        cell: ({ row }) => (
          <button type="button" onClick={() => setSelected(row.original)} className="text-left group cursor-pointer">
            <p className="font-mono font-bold text-primary group-hover:underline">{row.original.projectCode}</p>
            <p className="font-bold text-foreground truncate max-w-[200px]">{row.original.title}</p>
            <p className="text-[10.5px] text-muted-foreground">{row.original.clientName}</p>
          </button>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <div className="space-y-1">
            <StatusBadge status={row.original.status} />
            <p className="text-[10px] font-mono text-muted-foreground">{row.original.progressPercent}% • Due: {formatDateDMY(row.original.deadlineDate, "No Deadline")}</p>
          </div>
        ),
      },
      {
        accessorKey: "invoicedAmount",
        header: "Invoiced",
        cell: ({ row }) => <span className="font-mono font-bold">₹{row.original.invoicedAmount.toLocaleString("en-IN")}</span>,
      },
      {
        accessorKey: "collectedAmount",
        header: "Collected",
        cell: ({ row }) => <span className="font-mono font-bold text-emerald-600">₹{row.original.collectedAmount.toLocaleString("en-IN")}</span>,
      },
      {
        accessorKey: "dueAmount",
        header: "Due",
        cell: ({ row }) => (
          <span className={`font-mono font-extrabold ${row.original.dueAmount > 0 ? "text-rose-600" : "text-muted-foreground"}`}>
            ₹{row.original.dueAmount.toLocaleString("en-IN")}
          </span>
        ),
      },
      {
        accessorKey: "expenseAmount",
        header: "Expenses",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-amber-600">
            ₹{row.original.expenseAmount.toLocaleString("en-IN")}
            {row.original.expenseCount > 0 && <span className="text-[10px] text-muted-foreground ml-1">({row.original.expenseCount})</span>}
          </span>
        ),
      },
      {
        accessorKey: "commissionAmount",
        header: "Commissions",
        cell: ({ row }) => <span className="font-mono">₹{row.original.commissionAmount.toLocaleString("en-IN")}</span>,
      },
      {
        accessorKey: "netProfit",
        header: "Net Profit",
        cell: ({ row }) => (
          <span className={`font-mono font-extrabold ${row.original.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            ₹{row.original.netProfit.toLocaleString("en-IN")}
          </span>
        ),
      },
      {
        id: "details",
        header: "Details",
        enableSorting: false,
        cell: ({ row }) => (
          <Button size="sm" variant="secondary" onClick={() => setSelected(row.original)}>
            Inspect
          </Button>
        ),
      },
    ],
    []
  );

  const s = data?.summary;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard icon={FolderKanban} colorClass="bg-gradient-to-br from-blue-500 to-indigo-600" value={s?.totalProjects ?? 0} label="Projects Tracked" badgeText={`${s?.dueProjectsCount ?? 0} With Dues`} badgeTone="blue" />
        <KpiCard icon={IndianRupee} colorClass="bg-gradient-to-br from-emerald-500 to-teal-600" value={`₹${(s?.totalCollected ?? 0).toLocaleString("en-IN")}`} label="Total Collected" badgeText={`Invoiced: ₹${(s?.totalInvoiced ?? 0).toLocaleString("en-IN")}`} badgeTone="emerald" />
        <KpiCard icon={AlertCircle} colorClass="bg-gradient-to-br from-rose-500 to-pink-600" value={`₹${(s?.totalDue ?? 0).toLocaleString("en-IN")}`} label="Project Dues" badgeText={`${s?.dueProjectsCount ?? 0} Pending`} badgeTone={(s?.totalDue ?? 0) > 0 ? "rose" : "emerald"} />
        <KpiCard icon={Wallet} colorClass="bg-gradient-to-br from-amber-500 to-orange-600" value={`₹${(s?.totalExpenses ?? 0).toLocaleString("en-IN")}`} label="Project Expenses" badgeText={`Comm: ₹${(s?.totalCommissions ?? 0).toLocaleString("en-IN")}`} badgeTone="amber" />
        <KpiCard icon={TrendingUp} colorClass="bg-gradient-to-br from-violet-500 to-purple-600" value={`₹${(s?.totalNetProfit ?? 0).toLocaleString("en-IN")}`} label="Net Project Profit" badgeText="Collected - Exp - Comm" badgeTone={(s?.totalNetProfit ?? 0) >= 0 ? "emerald" : "rose"} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          ["ALL", `All Projects (${data?.rows.length ?? 0})`],
          ["DUE", `Has Due (${data?.rows.filter((r) => r.dueAmount > 0).length ?? 0})`],
          ["EXPENSES", `Has Expenses (${data?.rows.filter((r) => r.expenseAmount > 0).length ?? 0})`],
          ["COMPLETED", `Completed (${data?.rows.filter((r) => r.status === "COMPLETED").length ?? 0})`],
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              filter === k ? "bg-primary text-white border-primary" : "bg-surface text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        exportFilename="project-financials-report.csv"
        searchPlaceholder="Search project code, title, client..."
        onRowClick={(r) => setSelected(r)}
      />

      <AppPopup
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.projectCode} — ${selected.title}` : ""}
        subtitle={selected ? `Client: ${selected.clientName} • Branch: ${selected.branchName} • Deadline: ${formatDateDMY(selected.deadlineDate, "No Deadline")}` : undefined}
        size="xl"
        footer={
          selected ? (
            <div className="flex items-center justify-between w-full">
              <Link href={`/projects/${selected.id}`}>
                <Button size="sm"><ExternalLink size={13} /> Open Full Project Workspace</Button>
              </Link>
              <Button size="sm" variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            </div>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="p-2.5 rounded-sm border border-border bg-muted/30"><p className="text-[10px] font-bold text-muted-foreground uppercase">Invoiced</p><p className="text-sm font-extrabold font-mono">₹{selected.invoicedAmount.toLocaleString("en-IN")}</p></div>
              <div className="p-2.5 rounded-sm border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20"><p className="text-[10px] font-bold text-emerald-700 uppercase">Collected</p><p className="text-sm font-extrabold font-mono text-emerald-700">₹{selected.collectedAmount.toLocaleString("en-IN")}</p></div>
              <div className="p-2.5 rounded-sm border border-rose-200 bg-rose-50/60 dark:bg-rose-950/20"><p className="text-[10px] font-bold text-rose-700 uppercase">Balance Due</p><p className="text-sm font-extrabold font-mono text-rose-700">₹{selected.dueAmount.toLocaleString("en-IN")}</p></div>
              <div className="p-2.5 rounded-sm border border-amber-200 bg-amber-50/60 dark:bg-amber-950/20"><p className="text-[10px] font-bold text-amber-700 uppercase">Expenses</p><p className="text-sm font-extrabold font-mono text-amber-700">₹{selected.expenseAmount.toLocaleString("en-IN")}</p></div>
              <div className="p-2.5 rounded-sm border border-indigo-200 bg-indigo-50/60 dark:bg-indigo-950/20"><p className="text-[10px] font-bold text-indigo-700 uppercase">Net Profit</p><p className="text-sm font-extrabold font-mono text-indigo-700">₹{selected.netProfit.toLocaleString("en-IN")}</p></div>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-foreground inline-flex items-center gap-1.5"><Receipt size={13} className="text-primary" /> Invoices ({selected.invoices.length})</h3>
              {selected.invoices.length === 0 ? <p className="text-muted-foreground">No invoices linked to this project.</p> : (
                <div className="border border-border rounded-sm overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted border-b border-border"><tr><th className="p-2 text-left">Invoice No</th><th className="p-2 text-left">Date</th><th className="p-2 text-left">Due Date</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Paid</th><th className="p-2 text-right">Due</th><th className="p-2 text-center">Status</th></tr></thead>
                    <tbody className="divide-y divide-border/70">
                      {selected.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="p-2"><Link href={`/invoices/${inv.id}`} className="font-mono font-bold text-primary hover:underline">{inv.invoiceNo}</Link></td>
                          <td className="p-2 font-mono">{formatDateDMY(inv.invoiceDate)}</td>
                          <td className="p-2 font-mono">{formatDateDMY(inv.dueDate)}</td>
                          <td className="p-2 text-right font-mono font-bold">₹{inv.grandTotal.toLocaleString("en-IN")}</td>
                          <td className="p-2 text-right font-mono text-emerald-600">₹{inv.amountPaid.toLocaleString("en-IN")}</td>
                          <td className="p-2 text-right font-mono font-bold text-rose-600">₹{inv.balanceDue.toLocaleString("en-IN")}</td>
                          <td className="p-2 text-center"><StatusBadge status={inv.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-extrabold text-foreground inline-flex items-center gap-1.5"><Wallet size={13} className="text-amber-600" /> Project Expenses ({selected.expenses.length})</h3>
              {selected.expenses.length === 0 ? <p className="text-muted-foreground">No expenses recorded for this project.</p> : (
                <div className="border border-border rounded-sm overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted border-b border-border"><tr><th className="p-2 text-left">Code</th><th className="p-2 text-left">Title &amp; Category</th><th className="p-2 text-left">Date</th><th className="p-2 text-left">Mode</th><th className="p-2 text-right">Amount</th><th className="p-2 text-center">Status</th></tr></thead>
                    <tbody className="divide-y divide-border/70">
                      {selected.expenses.map((ex) => (
                        <tr key={ex.id}>
                          <td className="p-2 font-mono font-bold">{ex.expenseCode}</td>
                          <td className="p-2"><b>{ex.title}</b> <span className="text-muted-foreground">({ex.categoryName})</span></td>
                          <td className="p-2 font-mono">{formatDateDMY(ex.expenseDate)}</td>
                          <td className="p-2">{ex.paymentMode}</td>
                          <td className="p-2 text-right font-mono font-bold text-rose-600">₹{ex.amount.toLocaleString("en-IN")}</td>
                          <td className="p-2 text-center"><StatusBadge status={ex.approvalStatus} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-sm border border-border bg-surface space-y-1.5">
                <h4 className="font-extrabold">Assigned Team ({selected.team.length})</h4>
                {selected.team.length === 0 ? <p className="text-muted-foreground">No active team members.</p> : (
                  <div className="flex flex-wrap gap-1.5">{selected.team.map((t, idx) => <Badge key={idx} tone="blue">{t.name} ({t.role})</Badge>)}</div>
                )}
              </div>
              <div className="p-3 rounded-sm border border-border bg-surface space-y-1.5">
                <h4 className="font-extrabold">Commissions ({selected.commissions.length})</h4>
                {selected.commissions.length === 0 ? <p className="text-muted-foreground">No commissions configured.</p> : (
                  <div className="space-y-1">{selected.commissions.map((c) => <div key={c.id} className="flex items-center justify-between"><span>{c.userName} ({c.roleLabel})</span><span className="font-mono font-bold">₹{c.earnedAmount.toLocaleString("en-IN")} <StatusBadge status={c.status} /></span></div>)}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </AppPopup>
    </div>
  );
}
