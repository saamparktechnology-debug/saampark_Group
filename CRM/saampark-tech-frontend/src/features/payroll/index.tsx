"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  Mail,
  Play,
  Plus,
  Printer,
  Receipt,
  Send,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient, resolveUploadUrl } from "@/common/utility/apiClient";
import { AppPopup } from "@/common/components/AppPopup";
import { SearchableSelect } from "@/common/components/SearchableSelect";
import { StatusBadge } from "@/common/components/StatusBadge";
import { PaginationBar } from "@/common/components/PaginationBar";
import { Tabs } from "@/common/components/Tabs";
import { Badge } from "@/common/components/ui/badge";
import { useServerTableState } from "@/common/hooks/useServerTableState";
import { usePaginatedApi } from "@/common/hooks/usePaginatedApi";
import { TableRowsSkeleton } from "@/common/components/Skeleton";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { useModulePermission, useTenantStore } from "@/store/useTenantStore";

interface PayrollRunRow {
  id: string;
  month: number;
  year: number;
  totalGross: number | string;
  totalDeduction: number | string;
  totalNetPay: number | string;
  status: string;
  branch?: { name: string } | null;
  _count: { payslips: number };
  kycPayoutPolicy?: "SOFT_WARNING" | "HARD_BLOCK";
  unverifiedKycCount?: number;
  unverifiedEmployees?: string[];
}
interface PayslipRow {
  id: string;
  payslipNo: string;
  publicVerifyToken?: string;
  workingDays?: number | string;
  presentDays?: number | string;
  unpaidLeaveDays?: number | string;
  grossEarnings: number | string;
  totalDeductions: number | string;
  netPayable: number | string;
  paymentStatus: string;
  paidAt?: string | null;
  payrollRun?: { month: number; year: number; status: string };
  employee: { employeeCode: string; userId?: string; user: { id?: string; fullName: string } };
}
interface EarningLedgerRow {
  id: string;
  userId: string;
  sourceType: "PROJECT" | "RECURRING_CYCLE" | "REFERRAL";
  roleLabel: string;
  grandTotalBasisAmount: number | string;
  rateApplied: number | string;
  earnedAmount: number | string;
  status: string;
  remarks?: string | null;
  createdAt: string;
  paidAt?: string | null;
  payoutMode?: string | null;
  payoutReference?: string | null;
  user?: { id: string; fullName: string; email: string; phone?: string | null; avatarUrl?: string | null } | null;
  project?: { id: string; projectCode: string; title: string; client?: { companyName: string } | null } | null;
  engagement?: {
    id: string;
    engagementCode: string;
    unitCyclePrice: number | string;
    service?: { name: string } | null;
    client?: { companyName: string } | null;
  } | null;
  cycle?: { id: string; cycleNumber: number; cycleLabel: string } | null;
  invoice?: { id: string; invoiceNo: string; subtotal: number | string; grandTotal: number | string } | null;
}
interface TeamMemberSummary {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: string;
  department?: string | null;
  employeeCode?: string | null;
  kycStatus: string;
  salaryPaidTotal: number;
  salaryPendingTotal: number;
  commissionEligibleTotal: number;
  commissionAwaitingTotal: number;
  commissionPaidTotal: number;
  commissionCount: number;
  payslipCount: number;
  pendingWithdrawalCount: number;
  pendingWithdrawalAmount: number;
}
interface WithdrawalRequestRow {
  id: string;
  requestedById: string;
  requestSummary: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewerRemarks?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
  payloadSnapshot?: {
    amount?: number;
    payoutMode?: string;
    accountDetails?: string;
    note?: string;
  } | null;
  requestedBy?: { id: string; fullName: string; email: string; phone?: string | null; avatarUrl?: string | null } | null;
  reviewedBy?: { id: string; fullName: string } | null;
}
interface EarningsSummaryPayload {
  isAdmin: boolean;
  salaryPaidTotal: number;
  salaryPendingTotal: number;
  commissionEarnedTotal: number;
  commissionEligibleTotal: number;
  commissionAwaitingPaymentTotal: number;
  commissionPaidTotal: number;
  earnings: EarningLedgerRow[];
  payslips: PayslipRow[];
  withdrawalRequests: WithdrawalRequestRow[];
  teamMembers: TeamMemberSummary[];
}

export function PayrollIndex() {
  const qc = useQueryClient();
  const perm = useModulePermission("PAYROLL");
  const activeBranchId = useTenantStore((s) => s.activeBranchId);
  const currentUser = useTenantStore((s) => s.user);
  const activeRole = useTenantStore((s) => s.activeRole);
  const isAdmin = Boolean(
    currentUser?.isSuperAdmin ||
      ["super-admin", "admin", "branch-admin"].includes((activeRole?.slug || "").toLowerCase())
  );

  const now = new Date();
  const [tab, setTab] = useState<string>(isAdmin ? "members" : "commissions");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [structOpen, setStructOpen] = useState(false);
  const [empId, setEmpId] = useState("");
  const [basic, setBasic] = useState(18000);
  const [hra, setHra] = useState(7200);
  const [pf, setPf] = useState(1800);
  const [pt, setPt] = useState(150);
  const [slipRunId, setSlipRunId] = useState<string | null>(null);

  // Member Detail & Payout Modal state
  const [selectedMember, setSelectedMember] = useState<TeamMemberSummary | null>(null);
  const [payoutMode, setPayoutMode] = useState("UPI");
  const [payoutRef, setPayoutRef] = useState("");
  const [payoutAccountId, setPayoutAccountId] = useState("");
  const [payoutRemarks, setPayoutRemarks] = useState("");
  const [sendPayoutNotif, setSendPayoutNotif] = useState(true);
  const [selectedEarningIds, setSelectedEarningIds] = useState<string[]>([]);

  // Withdrawal request modal (team member)
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMode, setWithdrawMode] = useState("UPI");
  const [withdrawDetails, setWithdrawDetails] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");

  const runsTbl = useServerTableState({ defaultLimit: 15 });
  const slipsTbl = useServerTableState({ defaultLimit: 20 });
  const { data: runsRes, isLoading: loadingRuns, isFetching: fetchingRuns } = usePaginatedApi<PayrollRunRow>(
    ["hr-payroll-runs"],
    "/api/hr/payroll/runs",
    runsTbl.queryParams
  );
  const runs = runsRes?.items ?? [];

  const { data: summaryRes, isLoading: loadingSummary } = useQuery({
    queryKey: ["hr-earnings-summary"],
    queryFn: async () => (await apiClient.get<EarningsSummaryPayload>("/api/hr/payroll/earnings-summary")).data,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounting-accounts-list"],
    enabled: isAdmin,
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string; accountType: string; currentBalance: number | string }>>("/api/accounting/accounts")).data,
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["hr-employees", "all"],
    enabled: isAdmin,
    queryFn: async () =>
      (
        await apiClient.get<Array<{ id: string; employeeCode: string; employeeCategory: string; user: { fullName: string } }>>(
          "/api/hr/employees",
          { all: "true" }
        )
      ).data,
  });

  const { data: slipsRes, isLoading: loadingSlips, isFetching: fetchingSlips } = usePaginatedApi<PayslipRow>(
    ["hr-payslips", slipRunId],
    `/api/hr/payroll/runs/${slipRunId}/payslips`,
    slipsTbl.queryParams,
    { enabled: Boolean(slipRunId) }
  );
  const payslips = slipsRes?.items ?? [];

  const runMut = useMutation({
    mutationFn: async () => apiClient.post("/api/hr/payroll/run", { month, year, branchId: activeBranchId || null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hr-payroll-runs"] });
      qc.invalidateQueries({ queryKey: ["erp-approval-reqs"] });
      toast.success("Payroll drafted & queued for Super Admin approval");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const disburseMut = useMutation({
    mutationFn: async (id: string) => apiClient.post(`/api/hr/payroll/${id}/disburse`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hr-payroll-runs"] });
      qc.invalidateQueries({ queryKey: ["hr-advances"] });
      qc.invalidateQueries({ queryKey: ["hr-earnings-summary"] });
      toast.success("Payroll marked DISBURSED & active loan EMIs deducted");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Super Admin required"),
  });

  const saveStructMut = useMutation({
    mutationFn: async () =>
      apiClient.post("/api/hr/salary-structures", {
        employeeId: empId,
        effectiveFrom: new Date().toISOString().slice(0, 10),
        basicPay: basic,
        hra,
        pfEmployee: pf,
        professionalTax: pt,
      }),
    onSuccess: () => {
      toast.success("Salary structure saved");
      setStructOpen(false);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const payMemberMut = useMutation({
    mutationFn: async (payload: { userId: string; earningIds?: string[]; payslipIds?: string[]; withdrawalRequestId?: string }) =>
      apiClient.post(`/api/hr/payroll/members/${payload.userId}/pay`, {
        earningIds: payload.earningIds?.length ? payload.earningIds : undefined,
        payslipIds: payload.payslipIds?.length ? payload.payslipIds : undefined,
        payoutMode,
        payoutReference: payoutRef.trim() || undefined,
        financialAccountId: payoutAccountId || undefined,
        withdrawalRequestId: payload.withdrawalRequestId || undefined,
        remarks: payoutRemarks.trim() || undefined,
        sendNotification: sendPayoutNotif,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["hr-earnings-summary"] });
      qc.invalidateQueries({ queryKey: ["hr-payroll-runs"] });
      qc.invalidateQueries({ queryKey: ["accounting-accounts-list"] });
      toast.success(res.message || "Payout completed & notification sent!");
      setPayoutRef("");
      setPayoutRemarks("");
      setSelectedEarningIds([]);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Payout failed"),
  });

  const sendPayslipMut = useMutation({
    mutationFn: async (userId: string) => apiClient.post(`/api/hr/payroll/members/${userId}/send-payslip`),
    onSuccess: () => toast.success("Payslip history sent via Email & WhatsApp!"),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to send payslip"),
  });

  const requestWithdrawMut = useMutation({
    mutationFn: async () =>
      apiClient.post("/api/hr/payroll/withdrawal-requests", {
        amount: Number(withdrawAmount),
        payoutMode: withdrawMode,
        accountDetails: withdrawDetails.trim() || undefined,
        note: withdrawNote.trim() || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hr-earnings-summary"] });
      toast.success("Withdrawal request submitted to Admin!");
      setWithdrawOpen(false);
      setWithdrawAmount("");
      setWithdrawNote("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to submit request"),
  });

  const rejectWithdrawMut = useMutation({
    mutationFn: async (id: string) => apiClient.post(`/api/hr/payroll/withdrawal-requests/${id}/reject`, { remarks: "Declined by Admin" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hr-earnings-summary"] });
      toast.success("Withdrawal request declined");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const earnings = summaryRes?.earnings ?? [];
  const myPayslips = summaryRes?.payslips ?? [];
  const withdrawalRequests = summaryRes?.withdrawalRequests ?? [];
  const teamMembers = summaryRes?.teamMembers ?? [];
  const pendingWithdrawalsCount = withdrawalRequests.filter((w) => w.status === "PENDING").length;

  const pendingOwnWithdraw = withdrawalRequests
    .filter((w) => w.status === "PENDING")
    .reduce((s, w) => s + Number(w.payloadSnapshot?.amount || 0), 0);
  const availableToWithdraw = Math.max(0, (summaryRes?.commissionEligibleTotal ?? 0) - pendingOwnWithdraw);

  const memberEarnings = selectedMember ? earnings.filter((e) => e.userId === selectedMember.id) : [];
  const memberPayslips = selectedMember ? myPayslips.filter((ps) => ps.employee.userId === selectedMember.id) : [];
  const memberWithdrawals = selectedMember ? withdrawalRequests.filter((w) => w.requestedById === selectedMember.id) : [];
  const memberEligibleIds = memberEarnings
    .filter((e) => e.status === "ELIGIBLE" || e.status === "APPROVED")
    .map((e) => e.id);
  const memberPendingPayslipIds = memberPayslips.filter((ps) => ps.paymentStatus !== "PAID").map((ps) => ps.id);

  const printMemberStatement = (m: TeamMemberSummary) => {
    const w = window.open("", "_blank", "width=850,height=700");
    if (!w) return;
    const rows = [
      ...memberPayslips.map(
        (p) =>
          `<tr><td>Salary (${p.payrollRun?.month}/${p.payrollRun?.year})</td><td>${p.payslipNo}</td><td>₹${Number(p.netPayable).toLocaleString("en-IN")}</td><td>${p.paymentStatus}</td></tr>`
      ),
      ...memberEarnings.map(
        (e) =>
          `<tr><td>${e.project?.title || (e.engagement ? `${e.engagement.service?.name || "DM"} C#${e.cycle?.cycleNumber || "-"}` : e.roleLabel)}</td><td>Basis ₹${Number(e.grandTotalBasisAmount).toLocaleString("en-IN")} (${Number(e.rateApplied)}%)</td><td>₹${Number(e.earnedAmount).toLocaleString("en-IN")}</td><td>${e.status}</td></tr>`
      ),
    ].join("");
    w.document.write(`<html><head><title>Payslip History - ${m.fullName}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style></head><body>
      <h2>Saampark Technology &amp; Research Pvt. Ltd. — Payout &amp; Payslip History</h2>
      <p><b>Team Member:</b> ${m.fullName} (${m.role}) &bull; <b>Email:</b> ${m.email}${m.phone ? ` &bull; <b>Phone:</b> ${m.phone}` : ""}</p>
      <p><b>Salary Paid:</b> ₹${m.salaryPaidTotal.toLocaleString("en-IN")} &nbsp;|&nbsp; <b>Commissions Paid:</b> ₹${m.commissionPaidTotal.toLocaleString("en-IN")} &nbsp;|&nbsp; <b>Unlocked Balance:</b> ₹${m.commissionEligibleTotal.toLocaleString("en-IN")}</p>
      <table><thead><tr><th>Description</th><th>Reference / Basis</th><th>Amount</th><th>Status</th></tr></thead><tbody>${rows || "<tr><td colspan='4'>No records</td></tr>"}</tbody></table>
      <script>window.print();</script></body></html>`);
    w.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight inline-flex items-center gap-2">
            <Receipt size={18} className="text-primary" />
            {isAdmin ? "Payroll, Team Payouts & Project Commissions" : "My Earnings, Payslips & Withdrawals"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isAdmin
              ? "Click any team member to view details, pay eligible commissions/salary, generate payslip history & send WhatsApp/Email."
              : "View your salary payslips, principal ex-GST project/DM commissions & request withdrawal."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isAdmin && (
            <Button
              size="sm"
              disabled={availableToWithdraw <= 0}
              onClick={() => {
                setWithdrawAmount(String(availableToWithdraw));
                setWithdrawOpen(true);
              }}
            >
              <ArrowUpRight size={13} /> Request Withdrawal (₹{availableToWithdraw.toLocaleString("en-IN")})
            </Button>
          )}
          {isAdmin && perm.canCreate && (
            <>
              <Input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-20" />
              <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24" />
              <Button variant="secondary" size="sm" onClick={() => setStructOpen(true)}>
                <Plus size={13} /> Salary Structure
              </Button>
              <Button size="sm" onClick={() => runMut.mutate()} isLoading={runMut.isPending}>
                <Play size={13} /> Run Payroll
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Earnings & Salary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet size={17} />
          </div>
          <div>
            <div className="text-base font-black text-foreground">
              ₹{(summaryRes?.salaryPaidTotal ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[10.5px] font-semibold text-muted-foreground">Salary Paid</div>
          </div>
        </div>
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
            <Briefcase size={17} />
          </div>
          <div>
            <div className="text-base font-black text-blue-600">
              ₹{(summaryRes?.commissionEligibleTotal ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[10.5px] font-semibold text-muted-foreground">Commission Unlocked (Principal)</div>
          </div>
        </div>
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={17} />
          </div>
          <div>
            <div className="text-base font-black text-amber-600">
              ₹{(summaryRes?.commissionAwaitingPaymentTotal ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[10.5px] font-semibold text-muted-foreground">Awaiting Client Payment</div>
          </div>
        </div>
        <div className="card-3d p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
            <Coins size={17} />
          </div>
          <div>
            <div className="text-base font-black text-purple-600">
              ₹{(summaryRes?.commissionPaidTotal ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[10.5px] font-semibold text-muted-foreground">Commission Paid Out</div>
          </div>
        </div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={
          isAdmin
            ? [
                { id: "members", label: `Team Members (${teamMembers.length})` },
                { id: "withdrawals", label: `Withdrawal Requests (${pendingWithdrawalsCount})` },
                { id: "commissions", label: `All Commissions (${earnings.length})` },
                { id: "runs", label: "Monthly Payroll Runs" },
              ]
            : [
                { id: "commissions", label: `Project & DM Commissions (${earnings.length})` },
                { id: "payslips", label: `My Salary Payslips (${myPayslips.length})` },
                { id: "withdrawals", label: `My Withdrawal Requests (${withdrawalRequests.length})` },
              ]
        }
      />

      {/* ADMIN: TEAM MEMBERS DIRECTORY */}
      {isAdmin && tab === "members" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {loadingSummary ? (
            <div className="col-span-full card-3d p-6 text-center text-xs text-muted-foreground">Loading team payroll summary...</div>
          ) : teamMembers.length === 0 ? (
            <div className="col-span-full card-3d p-8 text-center text-xs text-muted-foreground">No active team members found.</div>
          ) : (
            teamMembers.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMember(m);
                  setSelectedEarningIds([]);
                }}
                className="card-3d p-4 text-left hover:border-primary/50 hover:shadow-md transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {m.avatarUrl ? (
                      <img src={resolveUploadUrl(m.avatarUrl)} alt={m.fullName} className="w-10 h-10 rounded-full object-cover border border-border shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-black text-sm flex items-center justify-center shrink-0">
                        {m.fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm truncate">{m.fullName}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {m.role}
                        {m.department ? ` • ${m.department}` : ""}
                      </p>
                    </div>
                  </div>
                  {m.pendingWithdrawalCount > 0 && (
                    <Badge tone="amber" className="shrink-0">
                      Withdraw ₹{m.pendingWithdrawalAmount.toLocaleString("en-IN")}
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Unlocked</div>
                    <div className="font-black text-blue-600">₹{m.commissionEligibleTotal.toLocaleString("en-IN")}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Awaiting</div>
                    <div className="font-bold text-amber-600">₹{m.commissionAwaitingTotal.toLocaleString("en-IN")}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Total Paid</div>
                    <div className="font-black text-emerald-600">
                      ₹{(m.salaryPaidTotal + m.commissionPaidTotal).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* WITHDRAWAL REQUESTS TAB (ADMIN + TEAM MEMBER) */}
      {tab === "withdrawals" && (
        <div className="card-3d overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="p-3 text-left">Requested</th>
                  {isAdmin && <th className="p-3 text-left">Team Member</th>}
                  <th className="p-3 text-left">Mode / Details</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-left">Remarks</th>
                  {isAdmin && <th className="p-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {withdrawalRequests.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 5} className="p-8 text-center text-muted-foreground">
                      No withdrawal requests yet.
                    </td>
                  </tr>
                ) : (
                  withdrawalRequests.map((w) => {
                    const snap = w.payloadSnapshot || {};
                    return (
                      <tr key={w.id}>
                        <td className="p-3 text-muted-foreground">{new Date(w.requestedAt).toLocaleDateString("en-IN")}</td>
                        {isAdmin && (
                          <td className="p-3">
                            <div className="font-bold">{w.requestedBy?.fullName || "Member"}</div>
                            <div className="text-[10px] text-muted-foreground">{w.requestedBy?.email}</div>
                          </td>
                        )}
                        <td className="p-3">
                          <span className="font-semibold">{snap.payoutMode || "UPI"}</span>
                          {snap.accountDetails && <div className="text-[10.5px] text-muted-foreground">{snap.accountDetails}</div>}
                          {snap.note && <div className="text-[10px] italic text-muted-foreground">{snap.note}</div>}
                        </td>
                        <td className="p-3 text-right font-black text-blue-600">
                          ₹{Number(snap.amount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-center">
                          <StatusBadge status={w.status} />
                        </td>
                        <td className="p-3 text-[11px] text-muted-foreground">{w.reviewerRemarks || "-"}</td>
                        {isAdmin && (
                          <td className="p-3 text-right">
                            {w.status === "PENDING" && (
                              <div className="inline-flex gap-1.5">
                                <Button
                                  size="xs"
                                  variant="success"
                                  onClick={() => {
                                    const m = teamMembers.find((tm) => tm.id === w.requestedById);
                                    if (m) {
                                      setSelectedMember(m);
                                    } else {
                                      payMemberMut.mutate({ userId: w.requestedById, withdrawalRequestId: w.id });
                                    }
                                  }}
                                >
                                  <CheckCircle2 size={11} /> Review &amp; Pay
                                </Button>
                                <Button
                                  size="xs"
                                  variant="destructive"
                                  onClick={() => rejectWithdrawMut.mutate(w.id)}
                                  isLoading={rejectWithdrawMut.isPending}
                                >
                                  <XCircle size={11} /> Reject
                                </Button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COMMISSIONS TAB */}
      {tab === "commissions" && (
        <div className="card-3d overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="p-3 text-left">Source / Project / Retainer</th>
                  {isAdmin && <th className="p-3 text-left">Team Member</th>}
                  <th className="p-3 text-left">Role</th>
                  <th className="p-3 text-right">Principal Basis (Ex-GST)</th>
                  <th className="p-3 text-right">Rate</th>
                  <th className="p-3 text-right">Commission</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {loadingSummary ? (
                  <TableRowsSkeleton cols={isAdmin ? 7 : 6} rows={4} />
                ) : earnings.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className="p-8 text-center text-muted-foreground">
                      No project or digital marketing commissions recorded yet.
                    </td>
                  </tr>
                ) : (
                  earnings.map((e) => {
                    const sourceTitle = e.project
                      ? `${e.project.projectCode} • ${e.project.title}`
                      : e.engagement
                        ? `${e.engagement.engagementCode} • ${e.engagement.service?.name ?? "DM Retainer"}${e.cycle ? ` (Cycle #${e.cycle.cycleNumber})` : ""}`
                        : e.invoice
                          ? `Invoice ${e.invoice.invoiceNo}`
                          : "Commission";
                    const clientName = e.project?.client?.companyName || e.engagement?.client?.companyName || "";
                    return (
                      <tr key={e.id} className="hover:bg-accent/30 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-foreground">{sourceTitle}</div>
                          {clientName && <div className="text-[10.5px] text-muted-foreground">{clientName}</div>}
                          {e.remarks && <div className="text-[10px] text-muted-foreground">{e.remarks}</div>}
                        </td>
                        {isAdmin && (
                          <td className="p-3">
                            <div className="font-semibold">{e.user?.fullName ?? "-"}</div>
                            <div className="text-[10px] text-muted-foreground">{e.user?.email ?? ""}</div>
                          </td>
                        )}
                        <td className="p-3">
                          <Badge tone="blue">{e.roleLabel}</Badge>
                        </td>
                        <td className="p-3 text-right font-mono">
                          ₹{Number(e.grandTotalBasisAmount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-right font-mono">{Number(e.rateApplied || 0)}%</td>
                        <td className="p-3 text-right font-black text-emerald-600">
                          ₹{Number(e.earnedAmount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3 text-center">
                          <StatusBadge status={e.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NON-ADMIN: MY SALARY PAYSLIPS TAB */}
      {!isAdmin && tab === "payslips" && (
        <div className="card-3d overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="p-3 text-left">Payslip No</th>
                  <th className="p-3 text-left">Month / Year</th>
                  <th className="p-3 text-right">Gross</th>
                  <th className="p-3 text-right">Deductions</th>
                  <th className="p-3 text-right">Net Payable</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {myPayslips.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No salary payslips issued yet.
                    </td>
                  </tr>
                ) : (
                  myPayslips.map((ps) => (
                    <tr key={ps.id}>
                      <td className="p-3 font-mono font-bold text-primary">{ps.payslipNo}</td>
                      <td className="p-3 font-semibold">
                        {ps.payrollRun ? `${ps.payrollRun.month}/${ps.payrollRun.year}` : "-"}
                      </td>
                      <td className="p-3 text-right">₹{Number(ps.grossEarnings).toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right text-rose-600">-₹{Number(ps.totalDeductions).toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right font-extrabold text-emerald-600">
                        ₹{Number(ps.netPayable).toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 text-center">
                        <StatusBadge status={ps.paymentStatus} />
                      </td>
                      <td className="p-3 text-right">
                        {ps.publicVerifyToken && (
                          <Link
                            href={`/public/verify?token=${ps.publicVerifyToken}`}
                            target="_blank"
                            className="text-primary hover:underline inline-flex items-center gap-1 font-bold"
                          >
                            Payslip <ExternalLink size={11} />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADMIN: MONTHLY PAYROLL RUNS TAB */}
      {isAdmin && tab === "runs" && (
        <div className="card-3d overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="p-3 text-left">Period</th>
                  <th className="p-3 text-left">Branch</th>
                  <th className="p-3 text-center">Staff</th>
                  <th className="p-3 text-right">Gross</th>
                  <th className="p-3 text-right">Deductions</th>
                  <th className="p-3 text-right">Net Payable</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {loadingRuns ? (
                  <TableRowsSkeleton cols={8} rows={4} />
                ) : runs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-muted-foreground">
                      No payroll runs yet. Click &quot;Run Payroll&quot; above.
                    </td>
                  </tr>
                ) : (
                  runs.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-extrabold">
                        {r.month}/{r.year}
                      </td>
                      <td className="p-3">{r.branch?.name ?? "All Branches"}</td>
                      <td className="p-3 text-center">{r._count?.payslips ?? 0}</td>
                      <td className="p-3 text-right">₹{Number(r.totalGross).toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right text-rose-600">-₹{Number(r.totalDeduction).toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right font-extrabold text-emerald-600">
                        ₹{Number(r.totalNetPay).toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 text-center">
                        <StatusBadge status={r.status} />
                        {(r.unverifiedKycCount ?? 0) > 0 && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-amber-600">
                            <AlertTriangle size={10} /> {r.unverifiedKycCount} KYC Pending
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button size="xs" variant="secondary" onClick={() => setSlipRunId(r.id)}>
                            Payslips
                          </Button>
                          {r.status !== "DISBURSED" && (
                            <Button
                              size="xs"
                              variant="success"
                              onClick={() => disburseMut.mutate(r.id)}
                              isLoading={disburseMut.isPending}
                            >
                              <CheckCircle2 size={11} /> Disburse
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {runsRes?.pagination && (
            <PaginationBar
              page={runsRes.pagination.page}
              totalPages={runsRes.pagination.totalPages}
              total={runsRes.pagination.total}
              limit={runsRes.pagination.limit}
              onPageChange={runsTbl.setPage}
              onLimitChange={runsTbl.setLimit}
              isFetching={fetchingRuns}
            />
          )}
        </div>
      )}

      {/* ADMIN: TEAM MEMBER PAYOUT & PAYSLIP DETAIL POPUP */}
      <AppPopup
        visible={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember ? `${selectedMember.fullName} — Payroll & Commission Statement` : "Member Details"}
        subtitle={selectedMember ? `${selectedMember.role}${selectedMember.employeeCode ? ` • ${selectedMember.employeeCode}` : ""} • ${selectedMember.email}` : undefined}
        size="xl"
      >
        {selectedMember && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-[10.5px] font-bold text-muted-foreground">Salary Paid</div>
                <div className="text-sm font-black text-emerald-600">₹{selectedMember.salaryPaidTotal.toLocaleString("en-IN")}</div>
              </div>
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <div className="text-[10.5px] font-bold text-muted-foreground">Unlocked Commission</div>
                <div className="text-sm font-black text-blue-600">₹{selectedMember.commissionEligibleTotal.toLocaleString("en-IN")}</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="text-[10.5px] font-bold text-muted-foreground">Awaiting Client Payment</div>
                <div className="text-sm font-black text-amber-600">₹{selectedMember.commissionAwaitingTotal.toLocaleString("en-IN")}</div>
              </div>
              <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <div className="text-[10.5px] font-bold text-muted-foreground">Commissions Paid</div>
                <div className="text-sm font-black text-purple-600">₹{selectedMember.commissionPaidTotal.toLocaleString("en-IN")}</div>
              </div>
            </div>

            {/* Action Bar: Generate/Send Payslip + Print */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-muted/40 border border-border">
              <div className="text-xs font-bold text-foreground inline-flex items-center gap-1.5">
                <Users size={14} className="text-primary" /> Payslip &amp; Statement Actions
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => sendPayslipMut.mutate(selectedMember.id)}
                  isLoading={sendPayslipMut.isPending}
                >
                  <Mail size={13} /> Send Payslip History (WhatsApp &amp; Email)
                </Button>
                <Button size="sm" variant="secondary" onClick={() => printMemberStatement(selectedMember)}>
                  <Printer size={13} /> Print / PDF Statement
                </Button>
              </div>
            </div>

            {/* Pay Member Section */}
            {(memberEligibleIds.length > 0 || memberPendingPayslipIds.length > 0) && (
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  Pay Assigned Member ({selectedEarningIds.length > 0 ? `${selectedEarningIds.length} selected` : `${memberEligibleIds.length} unlocked commission(s)`}{memberPendingPayslipIds.length > 0 ? ` + ${memberPendingPayslipIds.length} pending payslip(s)` : ""})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div>
                    <Label>Payment Mode</Label>
                    <SearchableSelect
                      isClearable={false}
                      value={payoutMode}
                      onChange={setPayoutMode}
                      options={[
                        { value: "UPI", label: "UPI" },
                        { value: "BANK_TRANSFER", label: "Bank Transfer / NEFT" },
                        { value: "CASH", label: "Cash" },
                      ]}
                    />
                  </div>
                  <div>
                    <Label>Debit Account (Optional)</Label>
                    <SearchableSelect
                      value={payoutAccountId}
                      onChange={setPayoutAccountId}
                      placeholder="Select account..."
                      options={accounts.map((a) => ({ value: a.id, label: `${a.name} (₹${Number(a.currentBalance).toLocaleString("en-IN")})` }))}
                    />
                  </div>
                  <div>
                    <Label>Transaction Ref / UTR</Label>
                    <Input value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} placeholder="UTR / Ref No." />
                  </div>
                  <div>
                    <Label>Remarks</Label>
                    <Input value={payoutRemarks} onChange={(e) => setPayoutRemarks(e.target.value)} placeholder="Optional note" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={sendPayoutNotif} onChange={(e) => setSendPayoutNotif(e.target.checked)} />
                    Send automatic WhatsApp &amp; Email payslip notification
                  </label>
                  <Button
                    size="sm"
                    variant="success"
                    isLoading={payMemberMut.isPending}
                    onClick={() =>
                      payMemberMut.mutate({
                        userId: selectedMember.id,
                        earningIds: selectedEarningIds.length > 0 ? selectedEarningIds : memberEligibleIds,
                        payslipIds: memberPendingPayslipIds,
                      })
                    }
                  >
                    <Send size={13} /> Pay &amp; Send Payslip
                  </Button>
                </div>
              </div>
            )}

            {/* Pending Withdrawals for this member */}
            {memberWithdrawals.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-extrabold">Withdrawal Requests</h4>
                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-muted border-b border-border">
                      <tr><th className="p-2 text-left">Date</th><th className="p-2 text-left">Mode / Details</th><th className="p-2 text-right">Amount</th><th className="p-2 text-center">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {memberWithdrawals.map((w) => (
                        <tr key={w.id}>
                          <td className="p-2">{new Date(w.requestedAt).toLocaleDateString("en-IN")}</td>
                          <td className="p-2">{w.payloadSnapshot?.payoutMode || "UPI"} {w.payloadSnapshot?.accountDetails ? `• ${w.payloadSnapshot.accountDetails}` : ""}</td>
                          <td className="p-2 text-right font-bold">₹{Number(w.payloadSnapshot?.amount || 0).toLocaleString("en-IN")}</td>
                          <td className="p-2 text-center"><StatusBadge status={w.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Member Commission Ledger */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-extrabold">Project &amp; Digital Marketing Commissions ({memberEarnings.length})</h4>
              <div className="rounded-lg border border-border overflow-x-auto max-h-60">
                <table className="w-full text-xs">
                  <thead className="bg-muted border-b border-border">
                    <tr>
                      <th className="p-2 text-center w-8">Pay</th>
                      <th className="p-2 text-left">Source</th>
                      <th className="p-2 text-right">Principal</th>
                      <th className="p-2 text-right">Rate</th>
                      <th className="p-2 text-right">Earned</th>
                      <th className="p-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {memberEarnings.length === 0 ? (
                      <tr><td colSpan={6} className="p-4 text-center text-muted-foreground">No commissions for this member yet.</td></tr>
                    ) : (
                      memberEarnings.map((e) => {
                        const canSelect = e.status === "ELIGIBLE" || e.status === "APPROVED";
                        const checked = selectedEarningIds.includes(e.id);
                        return (
                          <tr key={e.id}>
                            <td className="p-2 text-center">
                              {canSelect && (
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedEarningIds((prev) =>
                                      checked ? prev.filter((id) => id !== e.id) : [...prev, e.id]
                                    )
                                  }
                                />
                              )}
                            </td>
                            <td className="p-2">
                              <div className="font-bold">
                                {e.project?.title || (e.engagement ? `${e.engagement.service?.name || "DM"} (Cycle #${e.cycle?.cycleNumber || "-"})` : e.roleLabel)}
                              </div>
                              <div className="text-[10px] text-muted-foreground">{e.remarks}</div>
                            </td>
                            <td className="p-2 text-right font-mono">₹{Number(e.grandTotalBasisAmount).toLocaleString("en-IN")}</td>
                            <td className="p-2 text-right font-mono">{Number(e.rateApplied)}%</td>
                            <td className="p-2 text-right font-extrabold text-emerald-600">₹{Number(e.earnedAmount).toLocaleString("en-IN")}</td>
                            <td className="p-2 text-center"><StatusBadge status={e.status} /></td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Member Salary Payslips */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-extrabold">Salary Payslip History ({memberPayslips.length})</h4>
              <div className="rounded-lg border border-border overflow-x-auto max-h-48">
                <table className="w-full text-xs">
                  <thead className="bg-muted border-b border-border">
                    <tr><th className="p-2 text-left">Payslip No</th><th className="p-2 text-left">Month/Year</th><th className="p-2 text-right">Net Payable</th><th className="p-2 text-center">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {memberPayslips.length === 0 ? (
                      <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">No salary payslips for this member yet.</td></tr>
                    ) : (
                      memberPayslips.map((ps) => (
                        <tr key={ps.id}>
                          <td className="p-2 font-mono font-bold">{ps.payslipNo}</td>
                          <td className="p-2">{ps.payrollRun ? `${ps.payrollRun.month}/${ps.payrollRun.year}` : "-"}</td>
                          <td className="p-2 text-right font-extrabold">₹{Number(ps.netPayable).toLocaleString("en-IN")}</td>
                          <td className="p-2 text-center"><StatusBadge status={ps.paymentStatus} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </AppPopup>

      {/* TEAM MEMBER: REQUEST WITHDRAWAL MODAL */}
      <AppPopup
        visible={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Request Commission Withdrawal"
        subtitle={`Available Unlocked Balance: ₹${availableToWithdraw.toLocaleString("en-IN")}`}
        size="sm"
        footer={
          <>
            <Button size="sm" onClick={() => requestWithdrawMut.mutate()} isLoading={requestWithdrawMut.isPending}>
              Submit Request
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setWithdrawOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label required>Withdrawal Amount (₹)</Label>
            <Input
              type="number"
              min={1}
              max={availableToWithdraw}
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>Preferred Payout Mode</Label>
            <SearchableSelect
              isClearable={false}
              value={withdrawMode}
              onChange={setWithdrawMode}
              options={[
                { value: "UPI", label: "UPI" },
                { value: "BANK_TRANSFER", label: "Bank Transfer" },
              ]}
            />
          </div>
          <div>
            <Label>UPI ID / Bank Account Details</Label>
            <Input value={withdrawDetails} onChange={(e) => setWithdrawDetails(e.target.value)} placeholder="e.g. name@upi or Bank A/C" />
          </div>
          <div>
            <Label>Note (Optional)</Label>
            <Input value={withdrawNote} onChange={(e) => setWithdrawNote(e.target.value)} placeholder="Any remarks for Admin" />
          </div>
        </div>
      </AppPopup>

      {/* PAYSLIPS MODAL FOR A PAYROLL RUN */}
      <AppPopup
        visible={Boolean(slipRunId)}
        onClose={() => {
          setSlipRunId(null);
          slipsTbl.setPage(1);
        }}
        title="Payslips & QR Verification Tokens"
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="p-2.5 text-left">Payslip No</th>
                <th className="p-2.5 text-left">Employee</th>
                <th className="p-2.5 text-center">Present / Days</th>
                <th className="p-2.5 text-right">Gross</th>
                <th className="p-2.5 text-right">Deductions</th>
                <th className="p-2.5 text-right">Net Payable</th>
                <th className="p-2.5 text-center">Status</th>
                <th className="p-2.5 text-right">QR Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {loadingSlips ? (
                <TableRowsSkeleton cols={8} rows={4} />
              ) : payslips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-muted-foreground">
                    No payslips in this run.
                  </td>
                </tr>
              ) : (
                payslips.map((ps) => (
                  <tr key={ps.id}>
                    <td className="p-2.5 font-mono font-bold text-primary">{ps.payslipNo}</td>
                    <td className="p-2.5">
                      <p className="font-bold">{ps.employee.user.fullName}</p>
                      <p className="text-[10.5px] text-muted-foreground">{ps.employee.employeeCode}</p>
                    </td>
                    <td className="p-2.5 text-center">
                      {Number(ps.presentDays)} / {Number(ps.workingDays)}
                    </td>
                    <td className="p-2.5 text-right">₹{Number(ps.grossEarnings).toLocaleString("en-IN")}</td>
                    <td className="p-2.5 text-right text-rose-600">-₹{Number(ps.totalDeductions).toLocaleString("en-IN")}</td>
                    <td className="p-2.5 text-right font-extrabold text-emerald-600">
                      ₹{Number(ps.netPayable).toLocaleString("en-IN")}
                    </td>
                    <td className="p-2.5 text-center">
                      <StatusBadge status={ps.paymentStatus} />
                    </td>
                    <td className="p-2.5 text-right">
                      {ps.publicVerifyToken && (
                        <Link
                          href={`/public/verify?token=${ps.publicVerifyToken}`}
                          target="_blank"
                          className="text-primary hover:underline inline-flex items-center gap-1 font-bold"
                        >
                          Payslip <ExternalLink size={11} />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {slipsRes?.pagination && (
          <PaginationBar
            page={slipsRes.pagination.page}
            totalPages={slipsRes.pagination.totalPages}
            total={slipsRes.pagination.total}
            limit={slipsRes.pagination.limit}
            onPageChange={slipsTbl.setPage}
            onLimitChange={slipsTbl.setLimit}
            isFetching={fetchingSlips}
          />
        )}
      </AppPopup>

      {/* SALARY STRUCTURE MODAL */}
      <AppPopup
        visible={structOpen}
        onClose={() => setStructOpen(false)}
        title="Assign Fixed Salary Structure"
        size="md"
        footer={
          <>
            <Button size="sm" onClick={() => saveStructMut.mutate()} isLoading={saveStructMut.isPending}>
              Save Structure
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setStructOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label required>Employee</Label>
            <SearchableSelect
              options={employees.map((e) => ({ value: e.id, label: `${e.user.fullName} (${e.employeeCode})` }))}
              value={empId}
              onChange={setEmpId}
              placeholder="Select employee..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Basic Pay (₹)</Label>
              <Input type="number" value={basic} onChange={(e) => setBasic(Number(e.target.value))} />
            </div>
            <div>
              <Label>HRA (₹)</Label>
              <Input type="number" value={hra} onChange={(e) => setHra(Number(e.target.value))} />
            </div>
            <div>
              <Label>PF Employee (₹)</Label>
              <Input type="number" value={pf} onChange={(e) => setPf(Number(e.target.value))} />
            </div>
            <div>
              <Label>Prof. Tax (₹)</Label>
              <Input type="number" value={pt} onChange={(e) => setPt(Number(e.target.value))} />
            </div>
          </div>
        </div>
      </AppPopup>
    </div>
  );
}
