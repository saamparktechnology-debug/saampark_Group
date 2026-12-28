import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireAdminOrSuperAdmin } from "../../shared/middleware/auth";
import { requirePermission } from "../../shared/middleware/rbac";
import { validateBody } from "../../shared/middleware/validate";
import * as documentsController from "./documents.controller";

const router = Router();

// --- Public Universal QR Verification Endpoint (No Login Required) ---
router.get("/public/verify", documentsController.listPublicVerify);
router.get("/public/verify/document", documentsController.getPublicVerifyDocument);

router.use(requireAuth);

// --- Full-Time Employee ID Cards ---
router.get("/id-cards", requirePermission("ID_CARDS", "canView"), documentsController.listIdCards);

router.get("/id-cards/:id", requirePermission("ID_CARDS", "canView"), documentsController.getIdCards);

const idCardDesignSchema = z.object({
  cardOrientation: z.enum(["VERTICAL", "HORIZONTAL"]).optional(),
  accentColorHex: z.string().optional(),
  headerTitle: z.string().optional(),
  headerSubtitle: z.string().optional(),
  footerNote: z.string().optional(),
  customLogoUrl: z.string().optional().nullable(),
  authorizedSignatory: z.string().optional(),
  signatureImageUrl: z.string().optional().nullable(),
  emergencyHelpline: z.string().optional().nullable(),
  backInstructions: z.string().optional(),
  backAddress: z.string().optional(),
  customFields: z.array(z.object({
    label: z.string(),
    value: z.string(),
    side: z.enum(["FRONT", "BACK"]).default("FRONT"),
  })).optional(),
  showBloodGroup: z.boolean().optional(),
  showDepartment: z.boolean().optional(),
  showValidUntil: z.boolean().optional(),
  showQrCode: z.boolean().optional(),
}).optional();

router.post("/id-cards/issue", requirePermission("ID_CARDS", "canCreate"), validateBody(z.object({
  employeeId: z.string().min(1),
  templateId: z.string().uuid().optional(),
  validUntil: z.string().optional().nullable(),
  holderPhotoUrl: z.string().optional().nullable(),
  designationLabel: z.string().optional(),
  departmentLabel: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  designConfig: idCardDesignSchema,
  allowNonFullTimeOverride: z.boolean().default(true),
})), documentsController.issueIdCards);

router.patch("/id-cards/:id", requirePermission("ID_CARDS", "canEdit"), validateBody(z.object({
  validUntil: z.string().optional().nullable(),
  holderPhotoUrl: z.string().optional().nullable(),
  designationLabel: z.string().optional(),
  departmentLabel: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  designConfig: idCardDesignSchema,
})), documentsController.updateIdCards);

router.post("/id-cards/:id/revoke", requirePermission("ID_CARDS", "canDelete"), validateBody(z.object({ reason: z.string().min(3) })), documentsController.revokeIdCards);

// --- Client Service / Product Delivery Certificates (Printable Decorated + Live QR) ---
router.get("/certificates", requirePermission("CERTIFICATES", "canView"), documentsController.listCertificates);

router.get("/certificates/:id", requirePermission("CERTIFICATES", "canView"), documentsController.getCertificatesById);

router.post("/certificates/issue", requirePermission("CERTIFICATES", "canCreate"), validateBody(z.object({
  clientId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  engagementId: z.string().uuid().optional().nullable(),
  certificateTitle: z.string().min(3),
  awardedForSummary: z.string().min(5),
  validUntil: z.string().optional().nullable(),
})), documentsController.issueCertificates);

router.post("/certificates/:id/revoke", requirePermission("CERTIFICATES", "canDelete"), validateBody(z.object({
  reason: z.string().min(3),
})), documentsController.revokeCertificates);

router.get("/letters", documentsController.listLetters);

router.get("/letters/:id", documentsController.getLettersById);

router.post("/letters", requirePermission("CERTIFICATES", "canCreate"), validateBody(z.object({
  branchId: z.string().uuid(),
  letterType: z.string().min(2),
  recipientType: z.enum(["EMPLOYEE", "CLIENT"]),
  recipientId: z.string().uuid(),
  recipientName: z.string().min(2),
  subject: z.string().min(2),
  bodyHtml: z.string().min(5),
})), documentsController.createLetters);

// --- QR Scan Logs ---
router.get("/qr-logs", requirePermission("QR_VERIFICATION", "canView"), documentsController.listQrLogs);

export default router;
