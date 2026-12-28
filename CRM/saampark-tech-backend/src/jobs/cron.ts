import fs from "fs";
import path from "path";
import cron from "node-cron";
import { EmailPurpose, EngagementStatus } from "@prisma/client";
import { env } from "../config/env";
import { getAllActivePools, warmupActiveTenantPools } from "../core/tenant-manager/poolManager";
import { processDueReminders } from "../core/reminders/reminder.service";
import { startOfDayIst } from "../shared/date";
import { dispatchMultiChannelMessage } from "../shared/comms";
import { sendDailyMorningUtilityTemplates } from "../core/whatsapp/whatsappPanelSync.service";

async function cleanupExpiredTicketFiles(db: ReturnType<typeof getAllActivePools>[number]["prisma"]) {
  const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const oldMessages = await db.supportTicketMessage.findMany({
    where: { createdAt: { lt: cutoff } },
    select: { id: true, attachmentsJson: true },
    take: 250,
  });

  const uploadRoot = path.resolve(process.cwd(), env.UPLOAD_ROOT);
  for (const msg of oldMessages) {
    if (!Array.isArray(msg.attachmentsJson) || msg.attachmentsJson.length === 0) continue;
    const atts = msg.attachmentsJson as Array<{ url?: string; fileName?: string; expired?: boolean; [k: string]: unknown }>;
    let changed = false;
    const nextAtts = atts.map((att) => {
      if (att.expired || !att.url) return att;
      changed = true;
      const rel = String(att.url).replace(/^\/?uploads\/?/, "");
      const diskPath = path.resolve(uploadRoot, rel);
      if (diskPath.startsWith(uploadRoot) && fs.existsSync(diskPath)) {
        try { fs.unlinkSync(diskPath); } catch { /* ignore */ }
      }
      return {
        ...att,
        url: "",
        expired: true,
        expiredAt: new Date().toISOString(),
        expiredNotice: "Attachment auto-deleted after 2-month retention policy",
      };
    });
    if (changed) {
      await db.supportTicketMessage.update({ where: { id: msg.id }, data: { attachmentsJson: nextAtts as never } });
    }
  }
}

async function sendClientBirthdayWishes(db: ReturnType<typeof getAllActivePools>[number]["prisma"]) {
  const istNow = new Date(Date.now() + 5.5 * 3600 * 1000);
  const targetDay = istNow.getUTCDate();
  const targetMonth = istNow.getUTCMonth();
  const currentYear = istNow.getUTCFullYear();

  const settings = await db.companyGeneralSetting.findFirst();
  const companyName = settings?.companyName || "Saampark";

  const clients = await db.client.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      dateOfBirth: { not: null },
      OR: [{ birthdayLastSentYear: null }, { birthdayLastSentYear: { not: currentYear } }],
    },
    select: {
      id: true, branchId: true, subBranchId: true, companyName: true, primaryContact: true,
      proprietorName: true, email: true, whatsappPhone: true, phone: true, dateOfBirth: true,
    },
  });

  for (const c of clients) {
    if (!c.dateOfBirth) continue;
    const dob = new Date(c.dateOfBirth);
    if (dob.getUTCDate() !== targetDay || dob.getUTCMonth() !== targetMonth) continue;

    const personName = c.proprietorName || c.primaryContact || c.companyName;
    await dispatchMultiChannelMessage(db, {
      branchId: c.branchId,
      subBranchId: c.subBranchId,
      purpose: EmailPurpose.DEFAULT,
      toEmail: c.email,
      toPhone: c.whatsappPhone || c.phone,
      recipientName: personName,
      subject: `Happy Birthday, ${personName}! — Warm Wishes from ${companyName}`,
      htmlBody: `<div style="font-family:sans-serif;padding:16px;border:1px solid #e2e8f0;border-radius:8px;max-width:540px;"><h2 style="color:#1d4ed8;">Happy Birthday, ${personName}!</h2><p>Wishing you a joyful birthday and a prosperous year ahead from the entire team at <strong>${companyName}</strong>.</p><p>Thank you for being a valued partner with us!</p></div>`,
      textBody: `Happy Birthday ${personName}! Wishing you great health, happiness, and continued success from the entire team at ${companyName}.`,
      templateCode: "CLIENT_BIRTHDAY_WISH",
      entityType: "Client",
      entityId: c.id,
    });

    await db.client.update({ where: { id: c.id }, data: { birthdayLastSentYear: currentYear } });
  }
}

async function autoStopOverdueServicesAndNotify(
  db: ReturnType<typeof getAllActivePools>[number]["prisma"],
  today: Date
) {
  const overdueEngagements = await db.serviceEngagement.findMany({
    where: {
      deletedAt: null,
      status: EngagementStatus.ACTIVE,
      OR: [
        { serviceEndDate: { lt: today } },
        { installments: { some: { status: { in: ["DUE", "PARTIAL"] }, dueDate: { lt: today } } } },
        { invoices: { some: { deletedAt: null, status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] }, balanceDue: { gt: 0 }, dueDate: { lt: today } } } },
      ],
    },
    include: {
      client: { select: { id: true, companyName: true, primaryContact: true, email: true, phone: true, whatsappPhone: true } },
      service: { select: { name: true } },
      plan: { select: { name: true } },
      installments: { where: { status: { in: ["DUE", "PARTIAL"] }, dueDate: { lt: today } }, orderBy: { dueDate: "asc" }, take: 1 },
      invoices: { where: { deletedAt: null, balanceDue: { gt: 0 }, dueDate: { lt: today } }, orderBy: { dueDate: "asc" }, take: 1 },
    },
  });

  for (const eng of overdueEngagements) {
    await db.serviceEngagement.update({
      where: { id: eng.id },
      data: { status: EngagementStatus.PAUSED },
    });

    const dueInv = eng.invoices[0];
    const dueInst = eng.installments[0];
    const dueDateStr = (dueInv?.dueDate || dueInst?.dueDate || eng.serviceEndDate || today).toISOString().slice(0, 10);
    const amountDue = dueInv
      ? Number(dueInv.balanceDue)
      : dueInst
        ? Math.max(0, Number(dueInst.totalAmount) - Number(dueInst.paidAmount))
        : Number(eng.unitCyclePrice || 0);
    const svcTitle = `${eng.service.name}${eng.plan ? ` (${eng.plan.name})` : ""}`;
    const recipientName = eng.client.primaryContact || eng.client.companyName;

    await dispatchMultiChannelMessage(db, {
      branchId: eng.branchId,
      subBranchId: eng.subBranchId,
      purpose: EmailPurpose.DEFAULT,
      toEmail: eng.client.email,
      toPhone: eng.client.whatsappPhone || eng.client.phone,
      recipientName,
      subject: `Service Stopped (Due Date Passed): ${svcTitle} — ${eng.engagementCode}`,
      htmlBody: `<p style="margin-top:0;">Dear <strong>${recipientName}</strong>,</p>
        <p>Your service <strong>${svcTitle}</strong> (<code>${eng.engagementCode}</code>) has been <strong>automatically stopped/paused</strong> because the due date (<strong>${dueDateStr}</strong>) has passed without renewal or payment settlement.</p>
        <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;padding:12px 16px;margin:14px 0;font-size:13px;">
          <div><b>Service:</b> ${svcTitle}</div>
          <div><b>Due Date Passed:</b> ${dueDateStr}</div>
          ${amountDue > 0 ? `<div><b>Pending Amount:</b> ₹${amountDue.toLocaleString("en-IN")}</div>` : ""}
        </div>
        <p>Please clear the pending dues or confirm renewal to reactivate your service immediately.</p>
        <div style="text-align:center;margin-top:16px;"><a href="https://crm.saamparktechnology.com/invoices" style="display:inline-block;background:#be123c;color:#ffffff;text-decoration:none;padding:11px 24px;border-radius:10px;font-weight:800;font-size:13px;">Pay / Renew Service →</a></div>`,
      textBody: `Service Stopped: Your ${svcTitle} (${eng.engagementCode}) has been paused because the due date (${dueDateStr}) passed.${amountDue > 0 ? ` Pending amount: Rs.${amountDue.toLocaleString("en-IN")}.` : ""} Clear dues or renew at https://crm.saamparktechnology.com/invoices to reactivate.`,
      templateCode: "REMINDER_SERVICE_STOPPED_OVERDUE",
      entityType: "ServiceEngagement",
      entityId: eng.id,
      templateName: "saampark_domain_renewal",
      templateParams: [recipientName, svcTitle, dueDateStr, amountDue.toLocaleString("en-IN"), "https://crm.saamparktechnology.com/invoices"],
    });
  }
}

export function startCronJobs() {
  void warmupActiveTenantPools().then((count) => {
    console.log(`[CRON] Warmed up ${count} active tenant pool(s).`);
  });

  cron.schedule("0 * * * *", async () => {
    await warmupActiveTenantPools();
    const pools = getAllActivePools();
    const now = new Date();
    const today = startOfDayIst(now);

    for (const pool of pools) {
      const db = pool.prisma;
      try {
        await db.whatsAppMessage.deleteMany({ where: { expiresAt: { lte: now } } });
        await db.salesRoutePing.deleteMany({ where: { expiresAt: { lte: now } } });

        await db.lead.updateMany({
          where: { deletedAt: null, isLocked: false, status: { notIn: ["WON", "LOST"] }, reminderDate: { lt: today } },
          data: { isLocked: true, lockedReason: "Overdue: Follow-up date exceeded without updates. Request Admin unlock permission.", lockedAt: now },
        });

        await db.quotation.updateMany({
          where: { deletedAt: null, status: { in: ["DRAFT", "SENT", "REVISED"] }, validUntil: { lt: today } },
          data: { status: "EXPIRED" },
        });

        await db.serviceEngagement.updateMany({
          where: { deletedAt: null, status: "PENDING_START", serviceStartDate: { lte: now } },
          data: { status: "ACTIVE" },
        });
      } catch (err) {
        console.error(`[CRON ERROR] ${pool.info.code}:`, err);
      }
    }
  });

  // Daily 08:00 AM IST (02:30 UTC) — Good Morning Utility Template (once daily)
  cron.schedule("30 2 * * *", async () => {
    await warmupActiveTenantPools();
    const pools = getAllActivePools();
    for (const pool of pools) {
      try {
        const res = await sendDailyMorningUtilityTemplates(pool.prisma);
        console.log(`[CRON 08:00 AM IST] Morning utility (${res.templateName}) for ${pool.info.code}: ${res.sent}/${res.total} sent`);
      } catch (err) {
        console.error(`[CRON MORNING UTILITY ERROR] ${pool.info.code}:`, err);
      }
    }
  });

  // Daily 09:00 AM IST (03:30 UTC) — Once-daily reminders, overdue notices, auto-stop & birthday wishes
  cron.schedule("30 3 * * *", async () => {
    await warmupActiveTenantPools();
    const pools = getAllActivePools();
    const now = new Date();
    const today = startOfDayIst(now);
    for (const pool of pools) {
      const db = pool.prisma;
      try {
        const newlyOverdueInvoices = await db.invoice.findMany({
          where: { deletedAt: null, status: { in: ["UNPAID", "PARTIALLY_PAID"] }, balanceDue: { gt: 0 }, dueDate: { lt: today } },
          include: { client: { select: { companyName: true, primaryContact: true, email: true, phone: true, whatsappPhone: true } } },
        });
        if (newlyOverdueInvoices.length > 0) {
          await db.invoice.updateMany({
            where: { id: { in: newlyOverdueInvoices.map((i) => i.id) } },
            data: { status: "OVERDUE" },
          });
          for (const inv of newlyOverdueInvoices) {
            const recipientName = inv.client.primaryContact || inv.client.companyName;
            const dueStr = inv.dueDate ? inv.dueDate.toISOString().slice(0, 10) : today.toISOString().slice(0, 10);
            const bal = Number(inv.balanceDue).toLocaleString("en-IN");
            await dispatchMultiChannelMessage(db, {
              branchId: inv.branchId,
              subBranchId: inv.subBranchId,
              purpose: EmailPurpose.DEFAULT,
              toEmail: inv.client.email,
              toPhone: inv.client.whatsappPhone || inv.client.phone,
              recipientName,
              subject: `Overdue Payment Notice: ${inv.invoiceNo} — ₹${bal} Due`,
              htmlBody: `<p>Dear <strong>${recipientName}</strong>,</p><p>Invoice <strong>${inv.invoiceNo}</strong> has crossed its due date (<strong>${dueStr}</strong>) and is now marked <strong>OVERDUE</strong>.</p><p>Balance Due: <b style="color:#be123c;">₹${bal}</b></p><p>Please settle the invoice at the earliest to avoid service interruption.</p>`,
              textBody: `Overdue Notice: Invoice ${inv.invoiceNo} (Due ${dueStr}) has a pending balance of Rs.${bal}. Please pay at https://crm.saamparktechnology.com/invoices`,
              templateCode: "INVOICE_OVERDUE_REMINDER",
              entityType: "Invoice",
              entityId: inv.id,
              templateName: "saampark_payment_reminder",
              templateParams: [recipientName, inv.invoiceNo, bal, dueStr, "https://crm.saamparktechnology.com/invoices"],
            });
          }
        }

        await autoStopOverdueServicesAndNotify(db, today);
        await processDueReminders(db);
        await sendClientBirthdayWishes(db);
      } catch (err) {
        console.error(`[CRON DAILY REMINDER ERROR] ${pool.info.code}:`, err);
      }
    }
  });

  cron.schedule("30 18 * * *", async () => {
    await warmupActiveTenantPools();
    const pools = getAllActivePools();
    for (const pool of pools) {
      try {
        await pool.prisma.fieldShiftSession.updateMany({
          where: { status: "ACTIVE" },
          data: { status: "AUTO_CLOSED", endedAt: new Date(), notes: "Auto-closed at midnight cron" },
        });
        await cleanupExpiredTicketFiles(pool.prisma);
      } catch (err) {
        console.error(`[CRON MIDNIGHT ERROR] ${pool.info.code}:`, err);
      }
    }
  });



  console.log("[CRON] Scheduled tenant warmup, overdue locks, 60-day ticket file cleanup, birthday wishes & reminder dispatcher.");
}
