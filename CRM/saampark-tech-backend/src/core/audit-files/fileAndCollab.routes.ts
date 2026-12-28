import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireAdminOrSuperAdmin } from "../../shared/middleware/auth";
import { requirePermission } from "../../shared/middleware/rbac";
import { validateBody } from "../../shared/middleware/validate";
import { createUploader } from "../../shared/middleware/upload";
import * as fileAndCollabController from "./fileAndCollab.controller";

const router = Router();

router.use(requireAuth);

const uploader = createUploader("attachments");

// --- File Attachments (Multer /uploads/attachments/...) ---
router.post("/files/upload", uploader.single("file"), fileAndCollabController.uploadFiles);

router.get("/files", fileAndCollabController.listFiles);

router.delete("/files/:id", fileAndCollabController.deleteFiles);

// --- Project & Digital Marketing Timesheets ---
router.get("/timesheets", fileAndCollabController.listTimesheets);

router.post("/timesheets", validateBody(z.object({
  branchId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional().nullable(),
  engagementId: z.string().uuid().optional().nullable(),
  workDate: z.string(),
  hours: z.coerce.number().positive().max(24),
  description: z.string().min(2),
  isBillable: z.boolean().default(true),
})), fileAndCollabController.createTimesheets);

router.delete("/timesheets/:id", fileAndCollabController.deleteTimesheets);

// --- Calendar Events ---
router.get("/events", fileAndCollabController.listEvents);

router.post("/events", requirePermission("COLLABORATION", "canCreate"), validateBody(z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  eventType: z.string().default("MEETING"),
  startAt: z.string(),
  endAt: z.string().optional(),
  relatedType: z.string().optional(),
  relatedId: z.string().optional(),
})), fileAndCollabController.createEvents);

// --- Personal Notes ---
router.get("/notes", fileAndCollabController.listNotes);

router.post("/notes", requirePermission("COLLABORATION", "canCreate"), validateBody(z.object({
  title: z.string().min(1),
  content: z.string(),
  colorTag: z.string().optional(),
  isPinned: z.boolean().default(false),
})), fileAndCollabController.createNotes);

// --- Internal Team Messages ---
router.get("/messages", fileAndCollabController.listMessages);

router.post("/messages", requirePermission("COLLABORATION", "canCreate"), validateBody(z.object({
  receiverId: z.string().uuid(),
  body: z.string().min(1),
})), fileAndCollabController.createMessages);

// --- Activity Logs ---
router.get("/activity-logs", requireAdminOrSuperAdmin, fileAndCollabController.listActivityLogs);

// --- Recycle Bin ---
router.get("/recycle-bin", requirePermission("RECYCLE_BIN", "canView"), fileAndCollabController.listRecycleBin);

router.post("/recycle-bin/:id/restore", requirePermission("RECYCLE_BIN", "canEdit"), fileAndCollabController.restoreRecycleBin);

router.delete("/recycle-bin/:id/purge", requirePermission("RECYCLE_BIN", "canDelete"), fileAndCollabController.deleteRecycleBinPurge);

export default router;
