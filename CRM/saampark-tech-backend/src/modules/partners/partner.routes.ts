import { Router } from "express";
import { z } from "zod";
import { CommissionBasis, PayoutType, ReferralScope } from "@prisma/client";
import { requireAuth } from "../../shared/middleware/auth";
import { requirePermission } from "../../shared/middleware/rbac";
import { validateBody } from "../../shared/middleware/validate";
import * as partnerController from "./partner.controller";

const router = Router();

router.use(requireAuth);

router.get("/", requirePermission("PARTNERS", "canView"), partnerController.listAll);

router.post("/", requirePermission("PARTNERS", "canCreate"), validateBody(z.object({
  userId: z.string().uuid(),
  branchId: z.string().uuid().optional().nullable(),
  companyOrAgencyName: z.string().optional(),
  defaultBasis: z.nativeEnum(CommissionBasis).default(CommissionBasis.GRAND_TOTAL),
  defaultPayoutType: z.nativeEnum(PayoutType).default(PayoutType.PERCENTAGE),
  defaultRateValue: z.coerce.number().min(0).default(0),
  defaultScope: z.nativeEnum(ReferralScope).default(ReferralScope.FIRST_INVOICE_ONLY),
  panNumber: z.string().optional(),
  gstin: z.string().optional(),
  bankName: z.string().optional(),
  accountHolderName: z.string().optional(),
  bankAccountNo: z.string().optional(),
  bankIfsc: z.string().optional(),
  upiId: z.string().optional(),
})), partnerController.create);

// Partner/User Referral Dashboard (works for dedicated Partners AND any user who refers deals!)
router.get("/my-referrals", partnerController.listMyReferrals);

// Super Admin approves / marks PAID any UserEarningLedger payout (Project, Recurring DM, or Referral)
router.get("/earnings", requirePermission("PARTNERS", "canView"), partnerController.listEarnings);

router.post("/earnings/:id/payout", requirePermission("PARTNERS", "canApprove"), validateBody(z.object({
  status: z.enum(["ELIGIBLE", "APPROVED", "PAID", "CANCELLED"]),
  payoutMode: z.string().optional(),
  payoutReference: z.string().optional(),
  financialAccountId: z.string().uuid().optional().nullable(),
  remarks: z.string().optional(),
  overrideKycBlock: z.boolean().optional(),
})), partnerController.payoutEarnings);

export default router;
