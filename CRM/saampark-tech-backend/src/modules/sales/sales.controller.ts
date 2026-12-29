import { BillingCycleUnit, BillingTaxType, EmailPurpose, LeadStatus, QuotationStatus, SalesDocType, VerifiableDocType } from "@prisma/client";
import { asyncHandler } from "../../shared/asyncHandler";
import { sendSuccess } from "../../shared/response";
import { buildDateRangeFilter, mergeDateRanges, parsePagination, pickOrderBy, sendPaginated } from "../../shared/pagination";
import { AppError } from "../../shared/errors";
import { applyHeaderDiscount, nextDocumentNumber, round2 } from "../../shared/finance";
import { getFinancialYear, parseFinancialYearRange } from "../../shared/date";
import { buildVerifyUrl, generateQrDataUrl, registerPublicQrDocument } from "../../shared/qr";
import { dispatchTenantEmail } from "../../shared/mailer";
import { generateQuotationPdfBuffer } from "../../shared/pdfGenerator";
import { assertBranchAccess, buildBranchScopeWhere } from "../../shared/middleware/branchScope";
import { hasModuleViewAll } from "../../shared/middleware/rbac";
import { softDeleteEntity } from "../../core/audit-files/recycleBin.service";

// --- Public Email Action Links (Client Accept / Revise / Reject from Email) ---
export const getPublicQuotations = asyncHandler(async (req, res) => {
  const q = await req.tenantDb.quotation.findUnique({
    where: { publicActionToken: req.params.token },
    include: { items: { include: { service: true, plan: true } }, comments: { orderBy: { createdAt: "asc" } }, billingProfile: true, client: true, lead: true },
  });
  if (!q) throw new AppError(404, "Quotation link invalid or expired");
  return sendSuccess(res, q);
});

export const respondPublicQuotations = asyncHandler(async (req, res) => {
  const q = await req.tenantDb.quotation.findUnique({
    where: { publicActionToken: req.params.token },
    include: { lead: true, client: true },
  });
  if (!q) throw new AppError(404, "Quotation link invalid");

  const statusMap = {
    ACCEPT: QuotationStatus.ACCEPTED,
    REQUEST_REVISION: QuotationStatus.REVISED,
    REJECT: QuotationStatus.REJECTED,
  } as const;
  const action = req.body.action as keyof typeof statusMap;
  const nextStatus = statusMap[action];

  const updated = await req.tenantDb.$transaction(async (tx) => {
    const saved = await tx.quotation.update({
      where: { id: q.id },
      data: {
        status: nextStatus,
        clientRemarks: req.body.remarks ?? q.clientRemarks,
        ...(action === "ACCEPT"
          ? { acceptedAt: new Date(), acceptedBySource: "EMAIL_LINK", acceptedByIp: req.ip ?? null }
          : {}),
      },
    });
    await tx.quotationComment.create({
      data: {
        quotationId: q.id,
        authorType: "CLIENT",
        authorName: req.body.authorName || q.client?.primaryContact || q.lead?.primaryContact || "Client",
        actionTaken: action,
        message: req.body.remarks || `Client chose ${action}`,
      },
    });
    if (action === "ACCEPT" && q.leadId && q.lead && q.lead.status !== LeadStatus.WON) {
      await tx.lead.update({
        where: { id: q.leadId },
        data: { status: LeadStatus.WON, isLocked: true, lockedReason: "Won: Client accepted quotation via email link", lockedAt: new Date() },
      });
      await tx.leadStageHistory.create({
        data: { leadId: q.leadId, fromStatus: q.lead.status, toStatus: LeadStatus.WON, remarks: `Accepted quotation ${q.quotationNo} via email` },
      });
    }
    return saved;
  });

  return sendSuccess(res, updated, `Quotation ${nextStatus.toLowerCase()}`);
});

export const listQuotations = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15, defaultSortBy: "createdAt" });
  const branchWhere = req.user!.linkedClientId ? {} : await buildBranchScopeWhere(req);
  const fyRange = parseFinancialYearRange(req.query.financialYear ? String(req.query.financialYear) : null);
  const dateRange = mergeDateRanges(fyRange, buildDateRangeFilter(p));
  const isAdmin = await hasModuleViewAll(req, "QUOTATIONS");
  const u = req.user!.sub;
  const staffQuotationScope =
    !isAdmin && !req.user!.linkedClientId
      ? {
          AND: [
            {
              OR: [
                { createdById: u },
                { lead: { OR: [{ ownerId: u }, { assignedToId: u }, { telecallerId: u }] } },
              ],
            },
          ],
        }
      : {};
  const where = {
    deletedAt: null,
    ...(req.user!.linkedClientId ? { clientId: req.user!.linkedClientId } : {}),
    ...branchWhere,
    ...staffQuotationScope,
    ...(req.query.docType ? { docType: String(req.query.docType) as SalesDocType } : {}),
    ...(req.query.status ? { status: String(req.query.status) as QuotationStatus } : {}),
    ...(dateRange ? { createdAt: dateRange } : {}),
    ...(p.search
      ? {
          OR: [
            { quotationNo: { contains: p.search } },
            { client: { companyName: { contains: p.search } } },
            { lead: { businessName: { contains: p.search } } },
          ],
        }
      : {}),
  };
  const orderBy = pickOrderBy(p, ["createdAt", "quotationNo", "validUntil", "grandTotal", "status"], { createdAt: "desc" });
  const [rows, total] = await Promise.all([
    req.tenantDb.quotation.findMany({
      where,
      include: {
        items: { include: { service: { select: { name: true } }, plan: { select: { name: true } } } },
        client: { select: { id: true, companyName: true, email: true } },
        lead: { select: { id: true, businessName: true, email: true } },
        invoices: { select: { id: true, invoiceNo: true, status: true } },
        comments: { orderBy: { createdAt: "desc" } },
      },
      orderBy,
      skip: p.skip,
      take: p.take,
    }),
    req.tenantDb.quotation.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const getQuotationsById = asyncHandler(async (req, res) => {
  const q = await req.tenantDb.quotation.findUnique({
    where: { id: req.params.id },
    include: {
      items: { include: { service: { include: { category: { select: { name: true } } } }, plan: true } },
      branch: true,
      subBranch: true,
      billingProfile: true,
      client: true,
      lead: true,
      invoices: { select: { id: true, invoiceNo: true, status: true } },
      comments: { orderBy: { createdAt: "asc" } },
      createdBy: { select: { id: true, fullName: true } },
    },
  });
  if (!q || q.deletedAt) throw new AppError(404, "Quotation not found");
  if (req.user!.linkedClientId && q.clientId !== req.user!.linkedClientId) {
    throw new AppError(403, "Access denied to this quotation");
  }
  if (!req.user!.linkedClientId) await assertBranchAccess(req, q.branchId, q.subBranchId);
  const verifyUrl = await buildVerifyUrl(req.tenantDb, q.docType, q.quotationNo, q.publicVerifyToken);
  const qrDataUrl = await generateQrDataUrl(verifyUrl);
  return sendSuccess(res, { ...q, verifyUrl, qrDataUrl });
});

export const createQuotations = asyncHandler(async (req, res) => {
  const { items, ...header } = req.body;
  await assertBranchAccess(req, header.branchId, header.subBranchId);
  let subtotal = 0;
  let taxAmount = 0;

  const computedItems = items.map((it: {
    serviceId?: string | null; planId?: string | null; description: string; billingCycle: BillingCycleUnit;
    durationCycles: number; advanceCycles: number; unitPrice: number; setupFee: number;
    discountAmount: number; gstRate: number; customTasksJson?: Array<Record<string, unknown>>;
  }) => {
    const gross = round2(it.unitPrice * it.durationCycles + it.setupFee - it.discountAmount);
    const rate = header.billingType === BillingTaxType.NON_GST ? 0 : it.gstRate;
    const itemTax = round2((Math.max(0, gross) * rate) / 100);
    subtotal = round2(subtotal + Math.max(0, gross));
    taxAmount = round2(taxAmount + itemTax);
    return {
      ...it,
      serviceId: it.serviceId || null,
      planId: it.planId || null,
      gstRate: rate,
      lineTotal: round2(Math.max(0, gross) + itemTax),
    };
  });

  const discAmt = applyHeaderDiscount(subtotal, header.discountType, header.discountValue);
  const grandTotal = round2(subtotal - discAmt + taxAmount);
  const prefix = header.docType === SalesDocType.ESTIMATE ? "EST" : "QTN";
  const quotationNo = await nextDocumentNumber(req.tenantDb, { docType: header.docType, prefix, financialYear: getFinancialYear(), branchId: header.branchId, subBranchId: header.subBranchId });

  // Check Super Admin Approval threshold on discount percentage
  const discPct = subtotal > 0 ? (discAmt / subtotal) * 100 : 0;
  const rule = await req.tenantDb.approvalRule.findUnique({ where: { actionCode: "QUOTATION_DISCOUNT" } });
  const needsApproval = rule?.isActive && rule.thresholdAmount && discPct > Number(rule.thresholdAmount) && !req.user!.isSuperAdmin;

  const linkedInv = header.invoiceId
    ? await req.tenantDb.invoice.findUnique({ where: { id: header.invoiceId }, select: { id: true, invoiceNo: true, clientId: true } })
    : null;

  const created = await req.tenantDb.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        docType: header.docType,
        billingType: header.billingType,
        quotationNo,
        branchId: header.branchId,
        subBranchId: header.subBranchId ?? null,
        billingProfileId: header.billingProfileId ?? null,
        leadId: header.leadId ?? null,
        clientId: header.clientId ?? linkedInv?.clientId ?? null,
        createdById: req.user!.sub,
        validUntil: new Date(header.validUntil),
        subtotal,
        discountType: header.discountType,
        discountValue: header.discountValue,
        discountAmount: discAmt,
        taxAmount,
        grandTotal,
        status: needsApproval ? QuotationStatus.PENDING_APPROVAL : linkedInv ? QuotationStatus.ACCEPTED : QuotationStatus.DRAFT,
        ...(linkedInv ? { acceptedAt: new Date(), acceptedBySource: `ISSUED_AGAINST_${linkedInv.invoiceNo}` } : {}),
        termsNotes: header.termsNotes || (linkedInv ? `Issued against Invoice ${linkedInv.invoiceNo}` : undefined),
        proposalMetaJson: header.proposalMetaJson ?? undefined,
        items: { create: computedItems },
      },
      include: { items: true },
    });
    if (linkedInv) {
      await tx.invoice.update({ where: { id: linkedInv.id }, data: { quotationId: q.id } });
    }
    return q;
  });

  await registerPublicQrDocument(req.tenantDb, {
    docType: header.docType === SalesDocType.ESTIMATE ? VerifiableDocType.ESTIMATE : VerifiableDocType.QUOTATION,
    documentNumber: created.quotationNo,
    verifyToken: created.publicVerifyToken,
    entityId: created.id,
    branchId: created.branchId,
    holderName: created.leadId ? "Prospect" : "Client",
    issuedDate: created.createdAt,
    isValid: true,
    statusLabel: created.status,
    metaSummaryJson: { grandTotal: Number(created.grandTotal), billingType: created.billingType },
  });

  if (needsApproval) {
    await req.tenantDb.approvalRequest.create({
      data: {
        actionCode: "QUOTATION_DISCOUNT",
        entityType: "Quotation",
        entityId: created.id,
        requestedById: req.user!.sub,
        requestSummary: `${created.quotationNo} discount ${discPct.toFixed(1)}% exceeds threshold`,
      },
    });
  }

  const verifyUrl = await buildVerifyUrl(req.tenantDb, header.docType, created.quotationNo, created.publicVerifyToken);
  const qrDataUrl = await generateQrDataUrl(verifyUrl);
  return sendSuccess(res, { ...created, verifyUrl, qrDataUrl }, `${header.docType} created`, 201);
});

// Send Proposal Email with Accept / Negotiate Action Link + PDF
export const sendQuotations = asyncHandler(async (req, res) => {
  const q = await req.tenantDb.quotation.findUnique({
    where: { id: req.params.id },
    include: { client: true, lead: true, items: true, branch: true },
  });
  if (!q) throw new AppError(404, "Quotation not found");
  const email = q.client?.email || q.lead?.email;
  if (!email) throw new AppError(400, "No recipient email on linked lead/client");

  const settings = await req.tenantDb.companyGeneralSetting.findFirst().catch(() => null);
  const rawBase = settings?.publicVerifyBaseUrl?.replace(/\/public\/verify.*$/, "") || "";
  const actionBase =
    rawBase && !rawBase.includes("localhost") ? rawBase : "https://crm.saamparktechnology.com";
  const proposalLink = `${actionBase}/proposals/${q.publicActionToken}`;

  const pdfBuffer = await generateQuotationPdfBuffer({
    companyName: settings?.companyName || "Saampark Technology & Research Private Limited",
    companyAddress: settings?.tagline || q.branch?.city || null,
    branchName: q.branch?.name,
    branchCode: q.branch?.branchCode,
    quotationNo: q.quotationNo,
    docType: q.docType,
    status: q.status,
    createdAt: q.createdAt,
    validUntil: q.validUntil,
    clientName: q.client?.companyName || q.lead?.businessName || "Valued Client",
    clientContact: q.client?.primaryContact || q.lead?.primaryContact,
    clientEmail: email,
    clientPhone: q.client?.phone || q.lead?.phone,
    items: q.items,
    subtotal: q.subtotal,
    discountAmount: q.discountAmount,
    taxAmount: q.taxAmount,
    grandTotal: q.grandTotal,
    termsNotes: q.termsNotes,
    proposalUrl: proposalLink,
  });

  const qItemRows = q.items
    .map(
      (it, idx) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#64748b;">${idx + 1}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${it.description}</td>
          <td align="center" style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#475569;">${it.durationCycles ?? 1}x ${it.billingCycle || ""}</td>
          <td align="right" style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#1e1b4b;">₹${Number(it.lineTotal).toLocaleString("en-IN")}</td>
        </tr>`
    )
    .join("");

  const mail = await dispatchTenantEmail(req.tenantDb, {
    branchId: q.branchId,
    subBranchId: q.subBranchId,
    purpose: EmailPurpose.SALES_QUOTATION,
    to: email,
    recipientName: q.client?.primaryContact || q.lead?.primaryContact,
    subject: `Proposal ${q.quotationNo} — ₹${Number(q.grandTotal).toLocaleString("en-IN")}`,
    html: `<p style="margin-top:0;">Dear <strong>${q.client?.primaryContact || q.lead?.primaryContact || "Client"}</strong>,</p>
      <p>Thank you for your interest. Please review your customized proposal <strong>${q.quotationNo}</strong> (Executive A4 PDF attached):</p>
      <div style="margin:16px 0;padding:18px 20px;background:linear-gradient(135deg,#eef2ff 0%,#f5f3ff 100%);border:1px solid #c7d2fe;border-bottom:4px solid #6d28d9;border-radius:14px;text-align:center;box-shadow:0 10px 24px rgba(109,40,217,0.10);">
        <div style="font-size:11px;color:#5b21b6;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Quoted Investment (${q.billingType})</div>
        <div style="font-size:28px;font-weight:900;color:#1e1b4b;margin-top:4px;">₹${Number(q.grandTotal).toLocaleString("en-IN")}</div>
        <div style="font-size:12px;color:#4338ca;margin-top:4px;">Proposal No: <b>${q.quotationNo}</b> • Valid Until: <b>${String(q.validUntil).slice(0, 10)}</b></div>
      </div>
      ${qItemRows ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:12.5px;margin-bottom:14px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;"><tr style="background:#312e81;color:#ffffff;"><th align="left" style="padding:8px 10px;">#</th><th align="left" style="padding:8px 10px;">Service / Scope</th><th align="center" style="padding:8px 10px;">Cycle</th><th align="right" style="padding:8px 10px;">Total</th></tr>${qItemRows}</table>` : ""}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 14px;font-size:12.5px;margin-bottom:16px;">
        <tr><td style="padding:3px 0;color:#64748b;">Subtotal</td><td align="right" style="font-weight:700;">₹${Number(q.subtotal).toLocaleString("en-IN")}</td></tr>
        ${Number(q.discountAmount || 0) > 0 ? `<tr><td style="padding:3px 0;color:#059669;">Discount</td><td align="right" style="font-weight:700;color:#059669;">- ₹${Number(q.discountAmount).toLocaleString("en-IN")}</td></tr>` : ""}
        ${Number(q.taxAmount || 0) > 0 ? `<tr><td style="padding:3px 0;color:#64748b;">GST / Tax</td><td align="right" style="font-weight:700;">₹${Number(q.taxAmount).toLocaleString("en-IN")}</td></tr>` : ""}
      </table>
      ${q.termsNotes ? `<p style="font-size:12px;color:#475569;background:#f8fafc;padding:10px 12px;border-left:3px solid #6d28d9;border-radius:6px;"><b>Terms:</b> ${q.termsNotes}</p>` : ""}
      <div style="text-align:center;margin-top:18px;">
        <a href="${proposalLink}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:10px;font-weight:800;font-size:13.5px;border-bottom:4px solid #4c1d95;box-shadow:0 8px 18px rgba(109,40,217,0.28);">View, Accept or Request Revision →</a>
      </div>`,
    templateCode: "PROPOSAL_SENT",
    entityType: "Quotation",
    entityId: q.id,
    sentByUserId: req.user!.sub,
    attachments: [
      {
        filename: `${q.quotationNo.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });

  await req.tenantDb.quotation.update({ where: { id: q.id }, data: { status: QuotationStatus.SENT } });
  if (q.leadId && q.lead && q.lead.status !== LeadStatus.WON) {
    await req.tenantDb.lead.update({ where: { id: q.leadId }, data: { status: LeadStatus.PROPOSAL_SENT } });
    await req.tenantDb.leadStageHistory.create({
      data: { leadId: q.leadId, fromStatus: q.lead.status, toStatus: LeadStatus.PROPOSAL_SENT, changedById: req.user!.sub, remarks: `Sent ${q.quotationNo}` },
    });
  }
  return sendSuccess(res, { mail, proposalLink }, "Proposal emailed with PDF");
});

// Client Portal Accept / Comment on Quotation
export const createQuotationsPortalAction = asyncHandler(async (req, res) => {
  const q = await req.tenantDb.quotation.findUnique({ where: { id: req.params.id } });
  if (!q) throw new AppError(404, "Quotation not found");
  if (req.user!.linkedClientId && q.clientId !== req.user!.linkedClientId) {
    throw new AppError(403, "Access denied to this quotation");
  }
  const comment = await req.tenantDb.quotationComment.create({
    data: {
      quotationId: q.id,
      authorType: req.user!.linkedClientId ? "CLIENT" : "STAFF",
      authorName: req.user!.fullName,
      authorUserId: req.user!.sub,
      actionTaken: req.body.action,
      message: req.body.message,
    },
  });
  if (req.body.action === "ACCEPTED") {
    await req.tenantDb.quotation.update({
      where: { id: q.id },
      data: { status: QuotationStatus.ACCEPTED, acceptedAt: new Date(), acceptedBySource: "CLIENT_PORTAL", acceptedByIp: req.ip ?? null },
    });
  } else if (req.body.action === "REQUEST_REVISION") {
    await req.tenantDb.quotation.update({ where: { id: q.id }, data: { status: QuotationStatus.REVISED } });
  } else if (req.body.action === "REJECTED") {
    await req.tenantDb.quotation.update({ where: { id: q.id }, data: { status: QuotationStatus.REJECTED } });
  }
  return sendSuccess(res, comment, "Quotation response recorded");
});

export const updateQuotations = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.quotation.findUnique({ where: { id: req.params.id }, include: { items: true } });
  if (!existing || existing.deletedAt) throw new AppError(404, "Quotation not found");
  await assertBranchAccess(req, existing.branchId, existing.subBranchId);

  const b = req.body;
  const effBillingType = b.billingType ?? existing.billingType;
  const effDiscType = b.discountType ?? existing.discountType;
  const effDiscVal = b.discountValue !== undefined ? Number(b.discountValue) : Number(existing.discountValue);

  let subtotal = Number(existing.subtotal);
  let taxAmount = Number(existing.taxAmount);
  let computedItems: Array<Record<string, unknown>> | null = null;

  if (Array.isArray(b.items)) {
    subtotal = 0;
    taxAmount = 0;
    computedItems = b.items.map((it: {
      serviceId?: string | null; planId?: string | null; description: string; billingCycle: BillingCycleUnit;
      durationCycles: number; advanceCycles: number; unitPrice: number; setupFee: number;
      discountAmount: number; gstRate: number;
    }) => {
      const gross = round2(it.unitPrice * it.durationCycles + it.setupFee - it.discountAmount);
      const rate = effBillingType === BillingTaxType.NON_GST ? 0 : it.gstRate;
      const itemTax = round2((Math.max(0, gross) * rate) / 100);
      subtotal = round2(subtotal + Math.max(0, gross));
      taxAmount = round2(taxAmount + itemTax);
      return { ...it, serviceId: it.serviceId || null, planId: it.planId || null, gstRate: rate, lineTotal: round2(Math.max(0, gross) + itemTax) };
    });
  }

  const discAmt = applyHeaderDiscount(subtotal, effDiscType, effDiscVal);
  const grandTotal = round2(subtotal - discAmt + taxAmount);

  const updated = await req.tenantDb.$transaction(async (tx) => {
    if (computedItems) {
      await tx.quotationItem.deleteMany({ where: { quotationId: existing.id } });
    }
    const q = await tx.quotation.update({
      where: { id: existing.id },
      data: {
        billingType: effBillingType,
        ...(b.validUntil ? { validUntil: new Date(b.validUntil) } : {}),
        discountType: effDiscType,
        discountValue: effDiscVal,
        ...(b.proposalMetaJson !== undefined ? { proposalMetaJson: b.proposalMetaJson } : {}),
        discountAmount: discAmt,
        subtotal,
        taxAmount,
        grandTotal,
        ...(b.termsNotes !== undefined ? { termsNotes: b.termsNotes } : {}),
        ...(b.status ? { status: b.status } : {}),
        ...(computedItems ? { items: { create: computedItems as never } } : {}),
      },
      include: { items: true },
    });
    await tx.publicQrDocument.updateMany({
      where: { verifyToken: existing.publicVerifyToken },
      data: { statusLabel: q.status, metaSummaryJson: { grandTotal: Number(q.grandTotal), billingType: q.billingType } },
    });
    return q;
  });

  return sendSuccess(res, updated, "Quotation revised & updated");
});

export const deleteQuotations = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.quotation.findUnique({ where: { id: req.params.id } });
  if (!existing || existing.deletedAt) throw new AppError(404, "Quotation not found");
  await assertBranchAccess(req, existing.branchId, existing.subBranchId);
  return sendSuccess(
    res,
    await softDeleteEntity(req.tenantDb, {
      moduleCode: "QUOTATIONS",
      entityType: "Quotation",
      entityId: existing.id,
      displayTitle: `${existing.quotationNo} (${existing.docType})`,
      deletedById: req.user!.sub,
    }),
    "Quotation moved to Recycle Bin"
  );
});
