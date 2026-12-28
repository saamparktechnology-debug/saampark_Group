"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/common/utility/apiClient";

export interface GstSummaryReport {
  totals: {
    invoiceCount: number;
    gstCount: number;
    nonGstCount: number;
    taxableSubtotal: number;
    totalDiscount: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    totalTax: number;
    gstGrandTotal: number;
    nonGstGrandTotal: number;
    grandTotal: number;
  };
  register: Array<{
    id: string;
    invoiceNo: string;
    invoiceDate: string;
    billingType: string;
    sourceType: string;
    branch: string;
    clientName: string;
    clientGstin: string;
    placeOfSupply: string;
    subtotal: number;
    discount: number;
    cgst: number;
    sgst: number;
    igst: number;
    grandTotal: number;
    amountPaid: number;
    balanceDue: number;
    status: string;
  }>;
}

export interface ReceivablesAgingReport {
  buckets: { current: number; days1To30: number; days31To60: number; days61To90: number; days90Plus: number; totalDue: number };
  rows: Array<{
    id: string;
    invoiceNo: string;
    billingType: string;
    clientId: string;
    clientCode: string;
    clientName: string;
    phone: string;
    dueDate: string;
    daysOverdue: number;
    bucket: string;
    grandTotal: number;
    amountPaid: number;
    balanceDue: number;
  }>;
}

export interface SalesFunnelReport {
  summary: {
    totalLeads: number;
    wonCount: number;
    lostCount: number;
    convertedCount: number;
    lockedCount: number;
    winRatePercent: number;
    totalFieldVisits: number;
    positiveVisits: number;
  };
  byStage: Array<{ status: string; count: number; estimatedValue: number }>;
  bySource: Array<{ source: string; count: number; wonCount: number }>;
}

export interface CommissionsPayoutReport {
  summary: { pendingCompletion: number; awaitingPayment: number; eligible: number; approved: number; paid: number; forfeitedOrCancelled: number };
  byUser: Array<{ userId: string; fullName: string; email: string; eligible: number; paid: number; awaiting: number; totalCount: number }>;
  entries: Array<{ id: string; userName: string; sourceType: string; roleLabel: string; ref: string; basisAmount: number; rateApplied: number; earnedAmount: number; status: string; createdAt: string }>;
}

export interface AttendanceMonthlyReport {
  month: number;
  year: number;
  employeeCount: number;
  rows: Array<{
    employeeId: string;
    employeeCode: string;
    fullName: string;
    branch: string;
    category: string;
    workMode: string;
    present: number;
    wfh: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    totalLoggedDays: number;
  }>;
}

export function useGstReport(params: { from?: string; to?: string; branchId?: string | null; financialYear?: string }) {
  return useQuery({
    queryKey: ["report-gst", params],
    queryFn: async () =>
      (await apiClient.get<GstSummaryReport>("/api/reports/gst-summary", { from: params.from, to: params.to, branchId: params.branchId || undefined, financialYear: params.financialYear && params.financialYear !== "ALL" ? params.financialYear : undefined })).data,
  });
}

export function useAgingReport(branchId?: string | null) {
  return useQuery({
    queryKey: ["report-aging", branchId],
    queryFn: async () =>
      (await apiClient.get<ReceivablesAgingReport>("/api/reports/receivables-aging", { branchId: branchId || undefined })).data,
  });
}

export function useSalesFunnelReport(params: { from?: string; to?: string; branchId?: string | null; financialYear?: string }) {
  return useQuery({
    queryKey: ["report-funnel", params],
    queryFn: async () =>
      (await apiClient.get<SalesFunnelReport>("/api/reports/sales-funnel", { from: params.from, to: params.to, branchId: params.branchId || undefined, financialYear: params.financialYear && params.financialYear !== "ALL" ? params.financialYear : undefined })).data,
  });
}

export function useCommissionsReport(params: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ["report-commissions", params],
    queryFn: async () =>
      (await apiClient.get<CommissionsPayoutReport>("/api/reports/commissions-payout", { from: params.from, to: params.to })).data,
  });
}

export function useAttendanceMonthlyReport(params: { month: number; year: number; branchId?: string | null }) {
  return useQuery({
    queryKey: ["report-attendance", params],
    queryFn: async () =>
      (await apiClient.get<AttendanceMonthlyReport>("/api/reports/attendance-monthly", { month: params.month, year: params.year, branchId: params.branchId || undefined })).data,
  });
}

export interface ProjectFinancialRow {
  id: string;
  projectCode: string;
  title: string;
  status: string;
  progressPercent: number;
  startDate: string | null;
  deadlineDate: string | null;
  branchName: string;
  clientId: string;
  clientName: string;
  clientPhone: string | null;
  invoicedAmount: number;
  collectedAmount: number;
  dueAmount: number;
  expenseAmount: number;
  commissionAmount: number;
  netProfit: number;
  invoiceCount: number;
  expenseCount: number;
  teamCount: number;
  invoices: Array<{
    id: string;
    invoiceNo: string;
    invoiceDate: string;
    dueDate: string | null;
    billingType: string;
    grandTotal: number;
    amountPaid: number;
    balanceDue: number;
    status: string;
  }>;
  expenses: Array<{
    id: string;
    expenseCode: string;
    title: string;
    categoryName: string;
    expenseDate: string;
    paymentMode: string;
    vendorName: string | null;
    amount: number;
    approvalStatus: string;
  }>;
  commissions: Array<{
    id: string;
    userName: string;
    roleLabel: string;
    earnedAmount: number;
    status: string;
  }>;
  team: Array<{ name: string; role: string }>;
}

export interface ProjectFinancialsReport {
  summary: {
    totalProjects: number;
    totalInvoiced: number;
    totalCollected: number;
    totalDue: number;
    totalExpenses: number;
    totalCommissions: number;
    totalNetProfit: number;
    dueProjectsCount: number;
  };
  rows: ProjectFinancialRow[];
}

export interface ExpensesAnalyticsReport {
  summary: {
    totalCount: number;
    totalAmount: number;
    gstInputTotal: number;
    projectLinkedAmount: number;
    retainerLinkedAmount: number;
    generalCompanyAmount: number;
  };
  byCategory: Array<{ categoryName: string; count: number; totalAmount: number; gstInputAmount: number; sharePercent: number }>;
  byProject: Array<{ projectId: string; projectCode: string; title: string; clientName: string; count: number; totalAmount: number }>;
  items: Array<{
    id: string;
    expenseCode: string;
    title: string;
    categoryName: string;
    branchName: string;
    scope: "PROJECT" | "ENGAGEMENT" | "COMPANY";
    projectId: string | null;
    projectCode: string | null;
    projectTitle: string | null;
    engagementId: string | null;
    engagementCode: string | null;
    clientName: string | null;
    vendorName: string | null;
    paymentMode: string;
    expenseDate: string;
    amount: number;
    gstInputAmount: number;
    approvalStatus: string;
    billFileUrl: string | null;
    loggedBy: string;
  }>;
}

export function useProjectFinancialsReport(params: { from?: string; to?: string; branchId?: string | null; financialYear?: string }) {
  return useQuery({
    queryKey: ["report-projects-financials", params],
    queryFn: async () =>
      (await apiClient.get<ProjectFinancialsReport>("/api/reports/projects-financials", { from: params.from, to: params.to, branchId: params.branchId || undefined, financialYear: params.financialYear && params.financialYear !== "ALL" ? params.financialYear : undefined })).data,
  });
}

export function useExpensesAnalyticsReport(params: { from?: string; to?: string; branchId?: string | null; financialYear?: string }) {
  return useQuery({
    queryKey: ["report-expenses-analytics", params],
    queryFn: async () =>
      (await apiClient.get<ExpensesAnalyticsReport>("/api/reports/expenses-analytics", { from: params.from, to: params.to, branchId: params.branchId || undefined, financialYear: params.financialYear && params.financialYear !== "ALL" ? params.financialYear : undefined })).data,
  });
}
