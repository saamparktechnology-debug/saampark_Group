import { z } from "zod";
import { round2 } from "../../shared/finance";

export interface InvoicePaymentSplit {
  installmentNo: number;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: "UNPAID" | "PARTIAL" | "PAID";
  notes?: string | null;
}

export function allocatePaidToSplits(rawSchedule: unknown, totalPaid: number): InvoicePaymentSplit[] | null {
  if (!Array.isArray(rawSchedule) || rawSchedule.length === 0) return null;
  let remaining = round2(Math.max(0, totalPaid));
  return rawSchedule.map((entry, idx) => {
    const item = entry as Partial<InvoicePaymentSplit>;
    const amt = round2(Number(item.amount || 0));
    const paid = round2(Math.min(amt, remaining));
    remaining = round2(Math.max(0, remaining - paid));
    const status: "UNPAID" | "PARTIAL" | "PAID" =
      paid >= amt - 0.01 && amt > 0 ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID";
    return {
      installmentNo: Number(item.installmentNo || idx + 1),
      label: String(item.label || `Installment #${idx + 1}`),
      dueDate: String(item.dueDate || ""),
      amount: amt,
      paidAmount: paid,
      status,
      notes: item.notes ?? null,
    };
  });
}

export const PROJECT_CATEGORY_SLUGS = new Set([
  "website-development",
  "software-development",
  "android-ios-application",
]);

export const SUBSCRIPTION_DM_CATEGORY_SLUGS = new Set([
  "digital-marketing",
  "domain-service",
  "cloud-service",
  "maintenance-service",
  "cloud-and-maintenance-service",
]);

export const LEGAL_CATEGORY_SLUGS = new Set(["legal-compliance-services"]);

export const PROJECT_KEYWORD_RE = /\b(website|web\s*app|web\s*dev|software|mobile\s*app|android|ios|erp|crm|portal|ecommerce|e-commerce)\b/i;

export const DM_KEYWORD_RE = /\b(digital\s*marketing|seo|smm|meta\s*ads|google\s*ads|reel|social\s*media|retainer|hosting|domain|cloud|maintenance|amc)\b/i;

export const LEGAL_KEYWORD_RE = /\b(itr|gst\s*filing|trade\s*license|trademark|roc|fssai|msme|udyam|incorporation|audit)\b/i;

// --- Record Single OR Multi-Row Split Payment Receipts (Auto-updates Invoice, Split Schedule, Bank Ledgers, QR, Project & Referral Commissions!) ---
export const receiptSplitRowSchema = z.object({
  amount: z.coerce.number().positive(),
  paymentMode: z.string().min(2),
  transactionId: z.string().optional(),
  chequeNo: z.string().optional(),
  bankName: z.string().optional(),
  financialAccountId: z.string().uuid().optional().nullable(),
  notes: z.string().optional(),
});

export const DM_PACKAGE_PRESETS: Array<{
  key: string;
  label: string;
  items: Array<{ title: string; targetCount: number; unitLabel: string }>;
}> = [
  {
    key: "package 01",
    label: "Package 01 – Start",
    items: [
      { title: "Premium Social Media Posts", targetCount: 8, unitLabel: "Posts" },
      { title: "AI Reel", targetCount: 1, unitLabel: "Reel" },
      { title: "Story Designs", targetCount: 5, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
    ],
  },
  {
    key: "package 02",
    label: "Package 02 – Grow",
    items: [
      { title: "Premium Social Media Posts", targetCount: 12, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 3, unitLabel: "Reels" },
      { title: "Story Designs", targetCount: 12, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook & Instagram Management", targetCount: 1, unitLabel: "Month" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 03",
    label: "Package 03 – Boost",
    items: [
      { title: "Premium Social Media Posts", targetCount: 16, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 4, unitLabel: "Reels" },
      { title: "AI / Promotional Video (30 Sec)", targetCount: 1, unitLabel: "Video" },
      { title: "Story Designs", targetCount: 16, unitLabel: "Stories" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 04",
    label: "Package 04 – Business Pro",
    items: [
      { title: "Premium Social Media Posts", targetCount: 20, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
      { title: "AI / Promotional Videos (30-60 Sec)", targetCount: 2, unitLabel: "Videos" },
      { title: "Story Updates", targetCount: 20, unitLabel: "Stories" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 05",
    label: "Package 05 – Business Plus",
    items: [
      { title: "Premium Social Media Posts", targetCount: 24, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 6, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 06",
    label: "Package 06 – Business Elite",
    items: [
      { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 8, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 1, unitLabel: "Post" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 07",
    label: "Package 07 – Enterprise",
    items: [
      { title: "Premium Social Media Posts", targetCount: 30, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 10, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 3, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Posts", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 08",
    label: "Package 08 – Enterprise Plus",
    items: [
      { title: "Premium Social Media Posts", targetCount: 35, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 12, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
  {
    key: "package 09",
    label: "Package 09 – Ultimate Growth",
    items: [
      { title: "Premium Social Media Posts", targetCount: 40, unitLabel: "Posts" },
      { title: "AI Reels", targetCount: 14, unitLabel: "Reels" },
      { title: "Daily Story Updates", targetCount: 4, unitLabel: "Daily" },
      { title: "AI / Promotional Videos", targetCount: 2, unitLabel: "Videos" },
      { title: "Festive Post", targetCount: 2, unitLabel: "Posts" },
      { title: "Page Setup", targetCount: 1, unitLabel: "Setup" },
      { title: "Facebook Cover Page", targetCount: 1, unitLabel: "Design" },
      { title: "Content Writing", targetCount: 1, unitLabel: "Month" },
      { title: "Hashtag Research", targetCount: 1, unitLabel: "Month" },
    ],
  },
];

export function matchDmPackagePreset(description?: string | null) {
  if (!description) return null;
  const low = description.toLowerCase();
  return DM_PACKAGE_PRESETS.find((p) => low.includes(p.key)) ?? null;
}
