import { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "../../shared/errors";

export async function softDeleteEntity(
  db: PrismaClient,
  input: {
    moduleCode: string;
    entityType: "Lead" | "Client" | "Quotation" | "ServiceEngagement" | "Project" | "Invoice" | "Expense" | "LegalComplianceRecord";
    entityId: string;
    displayTitle: string;
    deletedById: string;
    snapshotJson?: Prisma.InputJsonValue;
  }
) {
  const now = new Date();
  await db.$transaction(async (tx) => {
    switch (input.entityType) {
      case "Lead": await tx.lead.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "Client": await tx.client.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "Quotation": await tx.quotation.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "ServiceEngagement": await tx.serviceEngagement.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "Project": await tx.project.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "Invoice": await tx.invoice.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "Expense": await tx.expense.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
      case "LegalComplianceRecord": await tx.legalComplianceRecord.update({ where: { id: input.entityId }, data: { deletedAt: now, deletedById: input.deletedById } }); break;
    }
    await tx.recycleBinEntry.upsert({
      where: { entityId: input.entityId },
      update: { deletedAt: now, deletedById: input.deletedById, restoredAt: null, snapshotJson: input.snapshotJson },
      create: {
        moduleCode: input.moduleCode,
        entityType: input.entityType,
        entityId: input.entityId,
        displayTitle: input.displayTitle,
        deletedById: input.deletedById,
        snapshotJson: input.snapshotJson,
      },
    });
  });
  return { deleted: true, entityId: input.entityId };
}

export async function archiveAndDeleteEntity(
  db: PrismaClient,
  input: {
    moduleCode: string;
    entityType: string;
    entityId: string;
    displayTitle: string;
    deletedById: string;
    snapshotJson: Prisma.InputJsonValue;
    deleteFn: (tx: Prisma.TransactionClient) => Promise<unknown>;
  }
) {
  const now = new Date();
  await db.$transaction(async (tx) => {
    await input.deleteFn(tx);
    await tx.recycleBinEntry.upsert({
      where: { entityId: input.entityId },
      update: {
        moduleCode: input.moduleCode,
        entityType: input.entityType,
        displayTitle: input.displayTitle,
        deletedAt: now,
        deletedById: input.deletedById,
        restoredAt: null,
        snapshotJson: input.snapshotJson,
      },
      create: {
        moduleCode: input.moduleCode,
        entityType: input.entityType,
        entityId: input.entityId,
        displayTitle: input.displayTitle,
        deletedById: input.deletedById,
        snapshotJson: input.snapshotJson,
      },
    });
  });
  return { deleted: true, entityId: input.entityId };
}

export async function restoreEntity(db: PrismaClient, entryId: string) {
  const entry = await db.recycleBinEntry.findUnique({ where: { id: entryId } });
  if (!entry) throw new AppError(404, "Recycle bin entry not found");
  const snap = (entry.snapshotJson && typeof entry.snapshotJson === "object" && !Array.isArray(entry.snapshotJson)
    ? (entry.snapshotJson as Record<string, unknown>)
    : null);

  await db.$transaction(async (tx) => {
    switch (entry.entityType) {
      case "Lead": await tx.lead.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "Client": await tx.client.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "Quotation": await tx.quotation.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "ServiceEngagement": await tx.serviceEngagement.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "Project": await tx.project.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "Invoice": await tx.invoice.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "Expense": await tx.expense.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "LegalComplianceRecord": await tx.legalComplianceRecord.update({ where: { id: entry.entityId }, data: { deletedAt: null, deletedById: null } }); break;
      case "FileAttachment":
        if (snap) await tx.fileAttachment.create({ data: snap as Prisma.FileAttachmentUncheckedCreateInput });
        break;
      case "WorkTimesheetLog":
        if (snap) await tx.workTimesheetLog.create({ data: snap as Prisma.WorkTimesheetLogUncheckedCreateInput });
        break;
      case "Task":
        if (snap) await tx.task.create({ data: snap as Prisma.TaskUncheckedCreateInput });
        break;
      case "ProjectMilestone":
        if (snap) await tx.projectMilestone.create({ data: snap as Prisma.ProjectMilestoneUncheckedCreateInput });
        break;
      case "ProjectAddon":
        if (snap) await tx.projectAddon.create({ data: snap as Prisma.ProjectAddonUncheckedCreateInput });
        break;
      case "ProfileTimelineNote":
        if (snap) await tx.profileTimelineNote.create({ data: snap as Prisma.ProfileTimelineNoteUncheckedCreateInput });
        break;
      case "EmployeeDocument":
        if (snap) await tx.employeeDocument.create({ data: snap as Prisma.EmployeeDocumentUncheckedCreateInput });
        break;
      case "ClientOwnLead":
        if (snap) await tx.clientOwnLead.create({ data: snap as Prisma.ClientOwnLeadUncheckedCreateInput });
        break;
      case "CycleDeliverable":
        if (snap) await tx.cycleDeliverable.create({ data: snap as Prisma.CycleDeliverableUncheckedCreateInput });
        break;
      case "DeliverableLog":
        if (snap) {
          await tx.deliverableLog.create({ data: snap as Prisma.DeliverableLogUncheckedCreateInput });
          const delId = String(snap.deliverableId || "");
          const qty = Number(snap.quantityLogged || 1);
          if (delId) {
            await tx.cycleDeliverable.update({ where: { id: delId }, data: { completedCount: { increment: qty } } }).catch(() => null);
          }
        }
        break;
      case "RecurringExpenseSchedule":
        if (snap) await tx.recurringExpenseSchedule.create({ data: snap as Prisma.RecurringExpenseScheduleUncheckedCreateInput });
        break;
      case "SecretVaultRecord":
        if (snap) await tx.secretVaultRecord.create({ data: snap as Prisma.SecretVaultRecordUncheckedCreateInput });
        break;
      case "UserEarningLedger":
        if (snap) await tx.userEarningLedger.create({ data: snap as Prisma.UserEarningLedgerUncheckedCreateInput });
        break;
    }
    await tx.recycleBinEntry.update({ where: { id: entryId }, data: { restoredAt: new Date() } });
  });
  return { restored: true, entityId: entry.entityId, entityType: entry.entityType };
}
