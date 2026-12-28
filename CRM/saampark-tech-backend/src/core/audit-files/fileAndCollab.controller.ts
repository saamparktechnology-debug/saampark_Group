import { asyncHandler } from "../../shared/asyncHandler";
import { sendSuccess } from "../../shared/response";
import { parsePagination, sendPaginated } from "../../shared/pagination";
import { toPublicUploadUrl } from "../../shared/middleware/upload";
import { assertModulePermission } from "../../shared/middleware/rbac";
import { archiveAndDeleteEntity, restoreEntity } from "./recycleBin.service";

function resolveEntityModuleCode(entityType?: string | null): string {
  switch (String(entityType || "").toUpperCase()) {
    case "PROJECT": return "PROJECTS";
    case "SERVICEENGAGEMENT":
    case "ENGAGEMENT": return "SUBSCRIPTIONS";
    case "CLIENT": return "CLIENTS";
    case "LEAD": return "LEADS";
    case "INVOICE": return "INVOICES";
    case "QUOTATION": return "QUOTATIONS";
    case "LEGALRECORD":
    case "LEGAL": return "LEGAL_SERVICES";
    default: return "COLLABORATION";
  }
}

// --- File Attachments (Multer /uploads/attachments/...) ---
export const uploadFiles = asyncHandler(async (req, res) => {
    const entityType = String(req.body.entityType || "General");
    await assertModulePermission(req, resolveEntityModuleCode(entityType), "canCreate");
    const file = req.file;
    if (!file) return res.status(400).json({ success: false, message: "No file uploaded" });
    const record = await req.tenantDb.fileAttachment.create({
      data: {
        uploadedById: req.user!.sub,
        entityType,
        entityId: String(req.body.entityId || "global"),
        fileName: file.originalname,
        fileUrl: toPublicUploadUrl("attachments", file.filename),
        mimeType: file.mimetype,
        fileSizeKb: Math.ceil(file.size / 1024),
      },
    });
    return sendSuccess(res, record, "File uploaded", 201);
  });

export const listFiles = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const where = { ...(req.query.entityType ? { entityType: String(req.query.entityType) } : {}), ...(req.query.entityId ? { entityId: String(req.query.entityId) } : {}) };
  const [rows, total] = await Promise.all([
    req.tenantDb.fileAttachment.findMany({ where, include: { uploadedBy: { select: { id: true, fullName: true, avatarUrl: true } } }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.fileAttachment.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const deleteFiles = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.fileAttachment.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, message: "Attachment not found" });
  const moduleCode = resolveEntityModuleCode(existing.entityType);
  await assertModulePermission(req, moduleCode, "canDelete");
  await archiveAndDeleteEntity(req.tenantDb, {
    moduleCode,
    entityType: "FileAttachment",
    entityId: existing.id,
    displayTitle: `${existing.fileName} (${existing.entityType})`,
    deletedById: req.user!.sub,
    snapshotJson: JSON.parse(JSON.stringify(existing)),
    deleteFn: (tx) => tx.fileAttachment.delete({ where: { id: existing.id } }),
  });
  return sendSuccess(res, { deleted: true }, "Attachment moved to Recycle Bin");
});

// --- Project & Digital Marketing Timesheets ---
export const listTimesheets = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 20 });
  const where = { ...(req.query.projectId ? { projectId: String(req.query.projectId) } : {}), ...(req.query.engagementId ? { engagementId: String(req.query.engagementId) } : {}), ...(req.query.userId ? { userId: String(req.query.userId) } : {}) };
  const [rows, total] = await Promise.all([
    req.tenantDb.workTimesheetLog.findMany({ where, include: { user: { select: { id: true, fullName: true, avatarUrl: true } } }, orderBy: [{ workDate: "desc" }, { createdAt: "desc" }], skip: p.skip, take: p.take }),
    req.tenantDb.workTimesheetLog.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const createTimesheets = asyncHandler(async (req, res) => {
  const mod = req.body.projectId ? "PROJECTS" : req.body.engagementId ? "SUBSCRIPTIONS" : "COLLABORATION";
  await assertModulePermission(req, mod, "canCreate");
  let branchId: string | undefined = req.body.branchId;
  if (!branchId && req.body.projectId) {
    const p = await req.tenantDb.project.findUnique({ where: { id: req.body.projectId }, select: { branchId: true } });
    branchId = p?.branchId;
  }
  if (!branchId && req.body.engagementId) {
    const e = await req.tenantDb.serviceEngagement.findUnique({ where: { id: req.body.engagementId }, select: { branchId: true } });
    branchId = e?.branchId;
  }
  if (!branchId) {
    const hq = await req.tenantDb.branch.findFirst({ where: { isActive: true }, select: { id: true } });
    branchId = hq?.id;
  }
  if (!branchId) return res.status(400).json({ success: false, message: "Branch required" });

  const row = await req.tenantDb.workTimesheetLog.create({
    data: {
      branchId,
      projectId: req.body.projectId ?? null,
      engagementId: req.body.engagementId ?? null,
      userId: req.user!.sub,
      workDate: new Date(req.body.workDate),
      hours: req.body.hours,
      description: req.body.description,
      isBillable: req.body.isBillable,
    },
    include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
  });
  return sendSuccess(res, row, "Timesheet logged", 201);
});

export const deleteTimesheets = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.workTimesheetLog.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ success: false, message: "Timesheet not found" });
  const mod = existing.projectId ? "PROJECTS" : existing.engagementId ? "SUBSCRIPTIONS" : "COLLABORATION";
  await assertModulePermission(req, mod, "canDelete");
  await archiveAndDeleteEntity(req.tenantDb, {
    moduleCode: mod,
    entityType: "WorkTimesheetLog",
    entityId: existing.id,
    displayTitle: `${existing.hours}h — ${existing.description.slice(0, 60)}`,
    deletedById: req.user!.sub,
    snapshotJson: JSON.parse(JSON.stringify(existing)),
    deleteFn: (tx) => tx.workTimesheetLog.delete({ where: { id: existing.id } }),
  });
  return sendSuccess(res, { deleted: true }, "Timesheet moved to Recycle Bin");
});

// --- Calendar Events ---
export const listEvents = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const where = { userId: req.user!.sub };
  const [rows, total] = await Promise.all([
    req.tenantDb.calendarEvent.findMany({ where, orderBy: { startAt: "asc" }, skip: p.skip, take: p.take }),
    req.tenantDb.calendarEvent.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const createEvents = asyncHandler(async (req, res) => {
  const row = await req.tenantDb.calendarEvent.create({
    data: {
      userId: req.user!.sub,
      title: req.body.title,
      description: req.body.description,
      eventType: req.body.eventType,
      startAt: new Date(req.body.startAt),
      endAt: req.body.endAt ? new Date(req.body.endAt) : null,
      relatedType: req.body.relatedType,
      relatedId: req.body.relatedId,
    },
  });
  return sendSuccess(res, row, "Event created", 201);
});

// --- Personal Notes ---
export const listNotes = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const where = { userId: req.user!.sub };
  const [rows, total] = await Promise.all([
    req.tenantDb.userNote.findMany({ where, orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }], skip: p.skip, take: p.take }),
    req.tenantDb.userNote.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const createNotes = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.userNote.create({ data: { userId: req.user!.sub, ...req.body } }), "Note saved", 201);
});

// --- Internal Team Messages ---
export const listMessages = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 20 });
  const peerId = req.query.peerId ? String(req.query.peerId) : undefined;
  const where = peerId
    ? { OR: [{ senderId: req.user!.sub, receiverId: peerId }, { senderId: peerId, receiverId: req.user!.sub }] }
    : { OR: [{ senderId: req.user!.sub }, { receiverId: req.user!.sub }] };
  const [rows, total] = await Promise.all([
    req.tenantDb.internalMessage.findMany({ where, orderBy: { sentAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.internalMessage.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const createMessages = asyncHandler(async (req, res) => {
  const msg = await req.tenantDb.internalMessage.create({
    data: { senderId: req.user!.sub, receiverId: req.body.receiverId, body: req.body.body },
  });
  return sendSuccess(res, msg, "Message sent", 201);
});

// --- Activity Logs ---
export const listActivityLogs = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 20 });
  const where = {
    ...(req.query.moduleCode ? { moduleCode: String(req.query.moduleCode) } : {}),
    ...(req.query.entityId ? { entityId: String(req.query.entityId) } : {}),
    ...(p.search ? { OR: [{ moduleCode: { contains: p.search } }, { action: { contains: p.search } }, { description: { contains: p.search } }] } : {}),
  };
  const [items, total] = await Promise.all([
    req.tenantDb.activityLog.findMany({ where, include: { user: { select: { id: true, fullName: true, email: true } } }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.activityLog.count({ where }),
  ]);
  return sendPaginated(res, items, total, p, undefined, "Activity logs fetched");
});

// --- Recycle Bin ---
export const listRecycleBin = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const where = {
    restoredAt: null,
    ...(req.query.moduleCode ? { moduleCode: String(req.query.moduleCode) } : {}),
    ...(p.search ? { OR: [{ moduleCode: { contains: p.search } }, { displayTitle: { contains: p.search } }] } : {}),
  };
  const [rows, total, distinctMods] = await Promise.all([
    req.tenantDb.recycleBinEntry.findMany({ where, orderBy: { deletedAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.recycleBinEntry.count({ where }),
    req.tenantDb.recycleBinEntry.findMany({
      where: { restoredAt: null },
      select: { moduleCode: true },
      distinct: ["moduleCode"],
      orderBy: { moduleCode: "asc" },
    }),
  ]);
  const userIds = Array.from(new Set(rows.map((r) => r.deletedById).filter(Boolean)));
  const users = userIds.length > 0
    ? await req.tenantDb.tenantUserRef.findMany({
        where: { id: { in: userIds } },
        select: { id: true, fullName: true, email: true, avatarUrl: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));
  const enriched = rows.map((r) => ({
    ...r,
    deletedBy: userMap.get(r.deletedById) || null,
  }));
  return sendPaginated(res, enriched, total, p, {
    summary: { modules: distinctMods.map((m) => m.moduleCode) },
  });
});

export const restoreRecycleBin = asyncHandler(async (req, res) => {
  return sendSuccess(res, await restoreEntity(req.tenantDb, req.params.id), "Record restored");
});

export const deleteRecycleBinPurge = asyncHandler(async (req, res) => {
  await req.tenantDb.recycleBinEntry.delete({ where: { id: req.params.id } });
  return sendSuccess(res, { purged: true }, "Recycle bin index entry purged");
});
