import { Router } from "express";
import { z } from "zod";
import { BillingCycleUnit, BillingTaxType, DiscountType, QuotationStatus, SalesDocType } from "@prisma/client";
import { requireAuth, requireAdminOrSuperAdmin } from "../../shared/middleware/auth";
import { requirePermission } from "../../shared/middleware/rbac";
import { validateBody } from "../../shared/middleware/validate";
import * as salesController from "./sales.controller";

const router = Router();
const optUuid = z.preprocess((v) => (v === "" ? null : v), z.string().uuid().optional().nullable());

// --- Public Email Action Links (Client Accept / Revise / Reject from Email) ---
router.get("/public/quotations/:token", salesController.getPublicQuotations);

router.post("/public/quotations/:token/respond", validateBody(z.object({
  action: z.enum(["ACCEPT", "REQUEST_REVISION", "REJECT"]),
  remarks: z.string().optional(),
  authorName: z.string().optional(),
})), salesController.respondPublicQuotations);

router.use(requireAuth);

router.get("/quotations", requirePermission("QUOTATIONS", "canView", { allowClientPortal: true }), salesController.listQuotations);

router.get("/quotations/:id", salesController.getQuotationsById);

router.post("/quotations", requirePermission("QUOTATIONS", "canCreate"), validateBody(z.object({
  docType: z.nativeEnum(SalesDocType).default(SalesDocType.QUOTATION),
  billingType: z.nativeEnum(BillingTaxType).default(BillingTaxType.GST),
  branchId: z.string().uuid(),
  subBranchId: optUuid,
  billingProfileId: optUuid,
  leadId: optUuid,
  clientId: optUuid,
  invoiceId: optUuid,
  validUntil: z.string(),
  discountType: z.nativeEnum(DiscountType).default(DiscountType.FLAT),
  discountValue: z.coerce.number().min(0).default(0),
  termsNotes: z.string().optional(),
  proposalMetaJson: z.record(z.unknown()).optional().nullable(),
  items: z.array(z.object({
    serviceId: optUuid,
    planId: optUuid,
    description: z.string().min(2),
    billingCycle: z.nativeEnum(BillingCycleUnit).default(BillingCycleUnit.ONE_TIME),
    durationCycles: z.coerce.number().int().positive().default(1),
    advanceCycles: z.coerce.number().int().min(0).default(0),
    unitPrice: z.coerce.number().min(0),
    setupFee: z.coerce.number().min(0).default(0),
    discountAmount: z.coerce.number().min(0).default(0),
    gstRate: z.coerce.number().min(0).max(28).default(18),
    customTasksJson: z.array(z.record(z.unknown())).optional(),
  })).min(1),
})), salesController.createQuotations);

// Send Proposal Email with Accept / Negotiate Action Link
router.post("/quotations/:id/send", requirePermission("QUOTATIONS", "canEdit"), salesController.sendQuotations);

// Client Portal Accept / Comment on Quotation
router.post("/quotations/:id/portal-action", validateBody(z.object({
  action: z.enum(["COMMENT", "REQUEST_REVISION", "ACCEPTED", "REJECTED"]),
  message: z.string().min(1),
})), salesController.createQuotationsPortalAction);

router.patch("/quotations/:id", requirePermission("QUOTATIONS", "canEdit"), validateBody(z.object({
  billingType: z.nativeEnum(BillingTaxType).optional(),
  validUntil: z.string().optional(),
  discountType: z.nativeEnum(DiscountType).optional(),
  discountValue: z.coerce.number().min(0).optional(),
  termsNotes: z.string().optional().nullable(),
  proposalMetaJson: z.record(z.unknown()).optional().nullable(),
  status: z.nativeEnum(QuotationStatus).optional(),
  items: z.array(z.object({
    serviceId: optUuid,
    planId: optUuid,
    description: z.string().min(2),
    billingCycle: z.nativeEnum(BillingCycleUnit).default(BillingCycleUnit.ONE_TIME),
    durationCycles: z.coerce.number().int().positive().default(1),
    advanceCycles: z.coerce.number().int().min(0).default(0),
    unitPrice: z.coerce.number().min(0),
    setupFee: z.coerce.number().min(0).default(0),
    discountAmount: z.coerce.number().min(0).default(0),
    gstRate: z.coerce.number().min(0).max(28).default(18),
  })).min(1).optional(),
})), salesController.updateQuotations);

router.delete("/quotations/:id", requirePermission("QUOTATIONS", "canDelete"), salesController.deleteQuotations);

export default router;
