import { z } from "zod";
import { ApprovalStatus, AttendanceStatus, EarningStatus, EmailPurpose, EmployeeCategory, EmploymentStatus, GeofenceVerifyStatus, LedgerEntryType, PayrollStatus, PunchSource, PunchType, PunchWorkContext, VerifiableDocType } from "@prisma/client";
import { dispatchMultiChannelMessage } from "../../shared/comms";
import { asyncHandler } from "../../shared/asyncHandler";
import { sendSuccess } from "../../shared/response";
import { parsePagination, sendPaginated } from "../../shared/pagination";
import { AppError } from "../../shared/errors";
import { haversineDistanceMeters } from "../../shared/geo";
import { nextDocumentNumber, round2 } from "../../shared/finance";
import { getFinancialYear, startOfDayUtc } from "../../shared/date";
import { recordAutoExpense } from "../../shared/autoExpense";
import { buildVerifyUrl, generateQrDataUrl, registerPublicQrDocument } from "../../shared/qr";
import { assertBranchAccess, buildBranchScopeWhere } from "../../shared/middleware/branchScope";
import { hasModuleViewAll } from "../../shared/middleware/rbac";
import { toPublicUploadUrl } from "../../shared/middleware/upload";

// --- Biometric ADMS HTTP Push Protocol (/iclock/cdata) ---
export const listIclockCdata = asyncHandler(async (_req, res) => {
  res.status(200).send("OK");
});

export const createIclockCdata = asyncHandler(async (req, res) => {
  const sn = String(req.query.SN || "");
  const bodyText = typeof req.body === "string" ? req.body : JSON.stringify(req.body || "");
  if (sn) {
    await req.tenantDb.biometricDevice.updateMany({ where: { serialNumber: sn }, data: { lastSyncAt: new Date() } });
  }
  const lines = bodyText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const parts = line.split("\t");
    if (parts.length >= 2) {
      const pin = parts[0];
      const ts = new Date(parts[1]);
      if (!isNaN(ts.getTime())) {
        const emp = await req.tenantDb.employeeProfile.findUnique({ where: { biometricDevicePin: pin } });
        await req.tenantDb.attendancePunchLog.create({
          data: {
            employeeId: emp?.id ?? null,
            biometricDevicePin: pin,
            deviceSerial: sn || null,
            punchSource: PunchSource.BIOMETRIC,
            platform: "BIOMETRIC_TERMINAL",
            punchTime: ts,
            geofenceStatus: GeofenceVerifyStatus.NOT_REQUIRED,
            rawPayload: line.slice(0, 500),
          },
        });
        if (emp) {
          const day = startOfDayUtc(ts);
          await req.tenantDb.dailyAttendance.upsert({
            where: { employeeId_attendanceDate: { employeeId: emp.id, attendanceDate: day } },
            update: { lastOutTime: ts, status: AttendanceStatus.PRESENT },
            create: { employeeId: emp.id, attendanceDate: day, firstInTime: ts, lastOutTime: ts, status: AttendanceStatus.PRESENT },
          });
        }
      }
    }
  }
  return res.status(200).send("OK");
});

// --- Org Masters ---
export const listDepartments = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.department.findMany({ include: { designations: true }, orderBy: { name: "asc" } }));
});

export const createDepartments = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.department.create({ data: req.body }), "Department created", 201);
});

export const createDesignations = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.designation.create({ data: req.body }), "Designation created", 201);
});

export const listShifts = asyncHandler(async (req, res) => sendSuccess(res, await req.tenantDb.shiftMaster.findMany()));

export const createShifts = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.shiftMaster.create({ data: req.body }), "Shift created", 201);
});

export const listHolidays = asyncHandler(async (req, res) => sendSuccess(res, await req.tenantDb.holidayCalendar.findMany({ orderBy: { holidayDate: "asc" } })));

export const createHolidays = asyncHandler(async (req, res) => {
  return sendSuccess(res, await req.tenantDb.holidayCalendar.create({
    data: { ...req.body, holidayDate: new Date(req.body.holidayDate) },
  }), "Holiday added", 201);
});

// --- Employees (3 categories: FIXED_SALARY, COMMISSION_BASED, SALES_FIELD) ---
export const listEmployees = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const branchWhere = await buildBranchScopeWhere(req);
  const where = {
    ...branchWhere,
    ...(req.query.employeeCategory ? { employeeCategory: String(req.query.employeeCategory) as EmployeeCategory } : {}),
    ...(p.search ? { OR: [{ employeeCode: { contains: p.search } }, { biometricDevicePin: { contains: p.search } }, { user: { fullName: { contains: p.search } } }, { user: { email: { contains: p.search } } }, { branch: { name: { contains: p.search } } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    req.tenantDb.employeeProfile.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true } },
        branch: { select: { id: true, name: true, branchCode: true } },
        subBranch: { select: { id: true, name: true, subBranchCode: true } },
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true } },
        shift: true,
      },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.take,
    }),
    req.tenantDb.employeeProfile.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const createEmployees = asyncHandler(async (req, res) => {
  const { syncBranchAccess, ...b } = req.body;
  await assertBranchAccess(req, b.branchId, b.subBranchId);
  const employeeCode = await nextDocumentNumber(req.tenantDb, { docType: "EMPLOYEE", prefix: "EMP", financialYear: getFinancialYear(), branchId: b.branchId });

  const defaults = {
    hasFixedSalary: b.hasFixedSalary ?? (b.employeeCategory === "FIXED_SALARY"),
    hasCommission: b.hasCommission ?? (b.employeeCategory !== "FIXED_SALARY"),
    requireSelfieAttendance: b.requireSelfieAttendance ?? (b.workMode !== "WORK_FROM_HOME"),
    requireOfficeGeofence: b.requireOfficeGeofence ?? (b.employeeCategory === "FIXED_SALARY" && b.workMode === "OFFICE"),
    allowFieldStartPunch: b.allowFieldStartPunch ?? (b.employeeCategory === "SALES_FIELD"),
    enableRouteTracking: b.enableRouteTracking ?? (b.employeeCategory === "SALES_FIELD"),
  };

  const emp = await req.tenantDb.employeeProfile.create({
    data: { ...b, ...defaults, employeeCode, dateOfJoining: new Date(b.dateOfJoining) },
  });

  if (syncBranchAccess) {
    const scopeKey = `${b.branchId}:${b.subBranchId ?? "ALL"}`;
    await req.tenantDb.userBranchAccess.upsert({
      where: { userId_scopeKey: { userId: b.userId, scopeKey } },
      update: { isDefault: true },
      create: {
        userId: b.userId,
        branchId: b.branchId,
        subBranchId: b.subBranchId ?? null,
        scopeKey,
        isDefault: true,
      },
    });
  }

  // Auto-spawn onboarding checklist from matching OnboardingTemplate
  const tpl =
    (await req.tenantDb.onboardingTemplate.findFirst({
      where: { employeeCategory: b.employeeCategory, isActive: true },
      include: { items: true },
    })) ??
    (await req.tenantDb.onboardingTemplate.findFirst({ where: { isDefault: true, isActive: true }, include: { items: true } }));

  if (tpl?.items.length) {
    for (const item of tpl.items) {
      const due = new Date(emp.dateOfJoining.getTime() + item.dueOffsetDays * 86400000);
      await req.tenantDb.employeeOnboardingTask.create({
        data: {
          employeeId: emp.id,
          title: item.title,
          description: item.description,
          ownerRoleLabel: item.ownerRoleLabel,
          isMandatory: item.isMandatory,
          dueDate: due,
        },
      });
    }
  }

  return sendSuccess(res, emp, "Employee profile & onboarding tasks created", 201);
});

// --- 5m Geofence + Live Selfie Attendance Punch (Website & Mobile App) ---
export const punchAttendance = asyncHandler(async (req, res) => {
  let emp = await req.tenantDb.employeeProfile.findUnique({
    where: { userId: req.user!.sub },
    include: { branch: true, subBranch: true, shift: true },
  });
  if (!emp && !req.user!.linkedClientId) {
    const access = await req.tenantDb.userBranchAccess.findFirst({
      where: { userId: req.user!.sub },
      select: { branchId: true, subBranchId: true },
    });
    const fallbackBranch = access?.branchId
      ? { id: access.branchId }
      : await req.tenantDb.branch.findFirst({ where: { isActive: true }, select: { id: true } });
    if (fallbackBranch) {
      const code = `EMP-${req.user!.sub.slice(0, 6).toUpperCase()}`;
      emp = await req.tenantDb.employeeProfile.create({
        data: {
          userId: req.user!.sub,
          employeeCode: code,
          branchId: fallbackBranch.id,
          subBranchId: access?.subBranchId ?? null,
          dateOfJoining: new Date(),
          requireSelfieAttendance: false,
          requireOfficeGeofence: false,
        },
        include: { branch: true, subBranch: true, shift: true },
      });
    }
  }
  if (!emp) throw new AppError(404, "Employee profile not linked to this login");

  const punchType = (req.body.punchType as PunchType) || PunchType.CHECK_IN;
  const workContext = (req.body.workContext as PunchWorkContext) || (emp.workMode === "WORK_FROM_HOME" ? PunchWorkContext.REMOTE_WFH : PunchWorkContext.OFFICE);
  const platform = String(req.body.platform || "WEB");
  const lat = req.body.latitude !== undefined ? Number(req.body.latitude) : null;
  const lng = req.body.longitude !== undefined ? Number(req.body.longitude) : null;
  const accuracy = req.body.accuracyMeters !== undefined ? Number(req.body.accuracyMeters) : null;
  const isMockLocation = String(req.body.isMockLocation) === "true";

  if (emp.requireSelfieAttendance && !req.file) {
    throw new AppError(400, "Live camera selfie is required for attendance punch", "SELFIE_REQUIRED");
  }
  const selfieUrl = req.file ? toPublicUploadUrl("attendance", req.file.filename) : null;

  let distanceFromOfficeM: number | null = null;
  let isWithinGeofence: boolean | null = null;
  let geofenceStatus: GeofenceVerifyStatus = GeofenceVerifyStatus.NOT_REQUIRED;

  if (workContext === PunchWorkContext.OFFICE && emp.requireOfficeGeofence) {
    if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) {
      throw new AppError(400, "GPS location (latitude & longitude) is required for office premise check", "GPS_REQUIRED");
    }
    const useSub = emp.subBranch && !emp.subBranch.useParentGeofence && emp.subBranch.latitude && emp.subBranch.longitude;
    const officeLat = useSub ? Number(emp.subBranch!.latitude) : emp.branch.latitude ? Number(emp.branch.latitude) : null;
    const officeLng = useSub ? Number(emp.subBranch!.longitude) : emp.branch.longitude ? Number(emp.branch.longitude) : null;
    const radius = emp.customGeofenceRadiusM ?? (useSub ? emp.subBranch!.geofenceRadiusMeters : emp.branch.geofenceRadiusMeters);
    const strict = useSub ? emp.subBranch!.enforceStrictGeofence : emp.branch.enforceStrictGeofence;

    if (officeLat !== null && officeLng !== null) {
      distanceFromOfficeM = haversineDistanceMeters(lat, lng, officeLat, officeLng);
      isWithinGeofence = !isMockLocation && distanceFromOfficeM <= radius;
      if (isWithinGeofence) {
        geofenceStatus = GeofenceVerifyStatus.VERIFIED;
      } else {
        geofenceStatus = strict ? GeofenceVerifyStatus.REJECTED_OUT_OF_RANGE : GeofenceVerifyStatus.PENDING_ADMIN_REVIEW;
      }
    }
  }

  const now = new Date();
  const punch = await req.tenantDb.attendancePunchLog.create({
    data: {
      employeeId: emp.id,
      punchType,
      workContext,
      punchSource: platform === "WEB" ? PunchSource.WEB_SELFIE : PunchSource.MOBILE_GPS,
      platform,
      punchTime: now,
      latitude: lat,
      longitude: lng,
      accuracyMeters: accuracy,
      distanceFromOfficeM,
      isWithinGeofence,
      isMockLocation,
      geofenceStatus,
      selfieUrl,
      ipAddress: req.ip ?? null,
    },
  });

  if (geofenceStatus === GeofenceVerifyStatus.REJECTED_OUT_OF_RANGE) {
    throw new AppError(
      403,
      isMockLocation
        ? "Mock GPS detected. Attendance rejected."
        : `Outside allowed office premise range (${distanceFromOfficeM}m away). Move within allowed range or ask Admin for regularization.`,
      "OUT_OF_GEOFENCE",
      { punchId: punch.id, distanceFromOfficeM, accuracyMeters: accuracy }
    );
  }

  if (geofenceStatus !== GeofenceVerifyStatus.PENDING_ADMIN_REVIEW) {
    const day = startOfDayUtc(now);
    const dailyStatus = workContext === PunchWorkContext.REMOTE_WFH ? AttendanceStatus.WORK_FROM_HOME : AttendanceStatus.PRESENT;
    await req.tenantDb.dailyAttendance.upsert({
      where: { employeeId_attendanceDate: { employeeId: emp.id, attendanceDate: day } },
      update: punchType === PunchType.CHECK_OUT ? { lastOutTime: now } : { status: dailyStatus },
      create: { employeeId: emp.id, attendanceDate: day, firstInTime: now, lastOutTime: punchType === PunchType.CHECK_OUT ? now : null, status: dailyStatus },
    });
  }

  return sendSuccess(res, punch, `Attendance punch saved (${geofenceStatus})`, 201);
});

export const listAttendanceDaily = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  const isAdmin = req.user!.isSuperAdmin || ["super-admin", "admin", "hr-manager"].includes(req.user!.activeRoleSlug);
  const branchWhere = isAdmin ? await buildBranchScopeWhere(req) : {};
  const where = isAdmin
    ? { ...(req.query.employeeId ? { employeeId: String(req.query.employeeId) } : {}), ...(Object.keys(branchWhere).length > 0 ? { employee: { ...branchWhere } } : {}) }
    : { employeeId: emp?.id ?? "none" };
  const [rows, total] = await Promise.all([
    req.tenantDb.dailyAttendance.findMany({ where, include: { employee: { include: { user: { select: { fullName: true } } } } }, orderBy: { attendanceDate: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.dailyAttendance.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

// --- Leaves ---
export const updateEmployees = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.employeeProfile.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError(404, "Employee not found");
  await assertBranchAccess(req, req.body.branchId ?? existing.branchId, req.body.subBranchId ?? existing.subBranchId);
  const updated = await req.tenantDb.employeeProfile.update({
    where: { id: existing.id },
    data: { ...req.body, ...(req.body.biometricDevicePin !== undefined ? { biometricDevicePin: req.body.biometricDevicePin || null } : {}) },
    include: { user: { select: { fullName: true, email: true } }, branch: { select: { name: true } }, shift: true },
  });
  return sendSuccess(res, updated, "Employee profile updated");
});

export const listAttendanceRegularizations = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const isAdmin = req.user!.isSuperAdmin || ["super-admin", "admin", "hr-manager"].includes(req.user!.activeRoleSlug);
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  const where = isAdmin ? {} : { employeeId: emp?.id ?? "none" };
  const [rows, total] = await Promise.all([
    req.tenantDb.attendanceRegularization.findMany({ where, include: { employee: { include: { user: { select: { fullName: true } } } }, reviewedBy: { select: { fullName: true } } }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.attendanceRegularization.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const regularizeAttendance = asyncHandler(async (req, res) => {
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!emp) throw new AppError(404, "Employee profile not found");
  const dateObj = new Date(req.body.attendanceDate);
  const buildDt = (t?: string | null) => (!t ? null : t.includes("T") ? new Date(t) : new Date(`${req.body.attendanceDate.slice(0, 10)}T${t}:00`));
  const created = await req.tenantDb.attendanceRegularization.create({
    data: { employeeId: emp.id, attendanceDate: startOfDayUtc(dateObj), requestedInTime: buildDt(req.body.requestedInTime), requestedOutTime: buildDt(req.body.requestedOutTime), reason: req.body.reason, status: "PENDING" },
  });
  return sendSuccess(res, created, "Regularization request submitted for Admin/HR review", 201);
});

export const reviewAttendanceRegularize = asyncHandler(async (req, res) => {
  const reg = await req.tenantDb.attendanceRegularization.findUnique({ where: { id: req.params.id } });
  if (!reg) throw new AppError(404, "Regularization request not found");
  const updated = await req.tenantDb.$transaction(async (tx) => {
    const r = await tx.attendanceRegularization.update({ where: { id: reg.id }, data: { status: req.body.status, reviewedById: req.user!.sub, reviewedAt: new Date() } });
    if (req.body.status === "APPROVED") {
      const workedMins = reg.requestedInTime && reg.requestedOutTime ? Math.max(0, Math.round((reg.requestedOutTime.getTime() - reg.requestedInTime.getTime()) / 60000)) : 480;
      await tx.dailyAttendance.upsert({
        where: { employeeId_attendanceDate: { employeeId: reg.employeeId, attendanceDate: reg.attendanceDate } },
        update: { ...(reg.requestedInTime ? { firstInTime: reg.requestedInTime } : {}), ...(reg.requestedOutTime ? { lastOutTime: reg.requestedOutTime } : {}), workedMinutes: workedMins, status: AttendanceStatus.PRESENT, isRegularized: true, remarks: `Regularized: ${reg.reason}` },
        create: { employeeId: reg.employeeId, attendanceDate: reg.attendanceDate, firstInTime: reg.requestedInTime, lastOutTime: reg.requestedOutTime, workedMinutes: workedMins, status: AttendanceStatus.PRESENT, isRegularized: true, remarks: `Regularized: ${reg.reason}` },
      });
    }
    return r;
  });
  return sendSuccess(res, updated, `Regularization ${req.body.status.toLowerCase()}`);
});

export const listLeaveTypes = asyncHandler(async (req, res) => sendSuccess(res, await req.tenantDb.leaveTypeMaster.findMany()));

export const listLeaves = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  const isAdmin = req.user!.isSuperAdmin || ["super-admin", "admin", "hr-manager"].includes(req.user!.activeRoleSlug);
  const where = isAdmin ? {} : { employeeId: emp?.id ?? "none" };
  const [rows, total] = await Promise.all([
    req.tenantDb.leaveRequest.findMany({ where, include: { employee: { include: { user: { select: { fullName: true } } } }, leaveType: true }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.leaveRequest.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const listPayrollRuns = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const isAdmin = await hasModuleViewAll(req, "PAYROLL");
  const runWhere = isAdmin
    ? {}
    : { payslips: { some: { employee: { userId: req.user!.sub } } } };
  const [runs, total, settings] = await Promise.all([
    req.tenantDb.payrollRun.findMany({
      where: runWhere,
      include: {
        branch: { select: { name: true } },
        _count: { select: { payslips: true } },
        payslips: {
          ...(isAdmin ? {} : { where: { employee: { userId: req.user!.sub } } }),
          select: {
            grossEarnings: true,
            totalDeductions: true,
            netPayable: true,
            employee: { select: { kycStatus: true, employeeCode: true, user: { select: { fullName: true } } } },
          },
        },
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      skip: p.skip,
      take: p.take,
    }),
    req.tenantDb.payrollRun.count({ where: runWhere }),
    req.tenantDb.companyGeneralSetting.findFirst({ select: { kycPayoutPolicy: true } }),
  ]);
  const enriched = runs.map((r) => {
    const unverified = r.payslips.filter((ps) => ps.employee.kycStatus !== "VERIFIED").map((ps) => `${ps.employee.user.fullName} (${ps.employee.employeeCode})`);
    const selfTotals = isAdmin
      ? {}
      : {
          _count: { payslips: r.payslips.length },
          totalGross: r.payslips.reduce((s, ps) => s + Number(ps.grossEarnings || 0), 0),
          totalDeduction: r.payslips.reduce((s, ps) => s + Number(ps.totalDeductions || 0), 0),
          totalNetPay: r.payslips.reduce((s, ps) => s + Number(ps.netPayable || 0), 0),
        };
    const { payslips: _drop, ...rest } = r;
    return {
      ...rest,
      ...selfTotals,
      kycPayoutPolicy: settings?.kycPayoutPolicy ?? "HARD_BLOCK",
      unverifiedKycCount: isAdmin ? unverified.length : 0,
      unverifiedEmployees: isAdmin ? unverified : [],
    };
  });
  return sendPaginated(res, enriched, total, p);
});

export const applyLeaves = asyncHandler(async (req, res) => {
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!emp) throw new AppError(404, "Employee profile not found");
  const lr = await req.tenantDb.leaveRequest.create({
    data: { employeeId: emp.id, ...req.body, fromDate: new Date(req.body.fromDate), toDate: new Date(req.body.toDate) },
  });
  return sendSuccess(res, lr, "Leave request submitted", 201);
});

export const reviewLeaves = asyncHandler(async (req, res) => {
  const lr = await req.tenantDb.leaveRequest.update({
    where: { id: req.params.id },
    data: { status: req.body.status, reviewedById: req.user!.sub, reviewedAt: new Date() },
  });
  if (req.body.status === "APPROVED") {
    const year = lr.fromDate.getFullYear();
    await req.tenantDb.employeeLeaveBalance.updateMany({
      where: { employeeId: lr.employeeId, leaveTypeId: lr.leaveTypeId, year },
      data: { used: { increment: lr.totalDays }, balance: { decrement: lr.totalDays } },
    });
  }
  return sendSuccess(res, lr, `Leave ${req.body.status.toLowerCase()}`);
});

// --- Salary Structures & Advance Loans ---
export const createSalaryStructures = asyncHandler(async (req, res) => {
  const saved = await req.tenantDb.$transaction(async (tx) => {
    await tx.salaryStructure.updateMany({ where: { employeeId: req.body.employeeId, isCurrent: true }, data: { isCurrent: false } });
    return tx.salaryStructure.create({ data: { ...req.body, effectiveFrom: new Date(req.body.effectiveFrom), isCurrent: true } });
  });
  return sendSuccess(res, saved, "Salary structure saved", 201);
});

export const listAdvances = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 15 });
  const isAdmin = req.user!.isSuperAdmin || ["super-admin", "admin", "hr-manager"].includes(req.user!.activeRoleSlug);
  const emp = await req.tenantDb.employeeProfile.findUnique({ where: { userId: req.user!.sub } });
  const where = isAdmin ? {} : { employeeId: emp?.id ?? "none" };
  const [rows, total] = await Promise.all([
    req.tenantDb.employeeAdvanceLoan.findMany({ where, include: { employee: { include: { user: { select: { fullName: true } } } } }, orderBy: { issuedDate: "desc" }, skip: p.skip, take: p.take }),
    req.tenantDb.employeeAdvanceLoan.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const getPayrollRunsPayslips = asyncHandler(async (req, res) => {
  const p = parsePagination(req, { defaultLimit: 20 });
  const isAdmin = await hasModuleViewAll(req, "PAYROLL");
  const where = {
    payrollRunId: req.params.id,
    ...(!isAdmin ? { employee: { userId: req.user!.sub } } : {}),
  };
  const [rows, total] = await Promise.all([
    req.tenantDb.payslip.findMany({
      where,
      include: { employee: { select: { id: true, employeeCode: true, kycStatus: true, bankVerified: true, user: { select: { id: true, fullName: true, email: true, emailVerifiedAt: true, phoneVerifiedAt: true } } } } },
      orderBy: { payslipNo: "asc" },
      skip: p.skip,
      take: p.take,
    }),
    req.tenantDb.payslip.count({ where }),
  ]);
  return sendPaginated(res, rows, total, p);
});

export const getEarningsSummary = asyncHandler(async (req, res) => {
  const isAdmin = await hasModuleViewAll(req, "PAYROLL");
  const requestedUserId = isAdmin && req.query.userId ? String(req.query.userId) : req.user!.sub;
  const userFilter = isAdmin && !req.query.userId ? {} : { userId: requestedUserId };

  const [earnings, payslips, withdrawalRequests] = await Promise.all([
    req.tenantDb.userEarningLedger.findMany({
      where: { ...userFilter, status: { not: "CANCELLED" } },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true } },
        project: { select: { id: true, projectCode: true, title: true, status: true, client: { select: { companyName: true } } } },
        engagement: { select: { id: true, engagementCode: true, unitCyclePrice: true, service: { select: { name: true } }, client: { select: { companyName: true } } } },
        cycle: { select: { id: true, cycleNumber: true, cycleLabel: true } },
        invoice: { select: { id: true, invoiceNo: true, subtotal: true, grandTotal: true, amountPaid: true, balanceDue: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 400,
    }),
    req.tenantDb.payslip.findMany({
      where: isAdmin && !req.query.userId ? {} : { employee: { userId: requestedUserId } },
      include: {
        payrollRun: { select: { month: true, year: true, status: true } },
        employee: { select: { employeeCode: true, userId: true, user: { select: { id: true, fullName: true, email: true, phone: true } } } },
      },
      orderBy: [{ payrollRun: { year: "desc" } }, { payrollRun: { month: "desc" } }],
      take: 150,
    }),
    req.tenantDb.approvalRequest.findMany({
      where: {
        actionCode: "PAYOUT_WITHDRAWAL",
        ...(isAdmin && !req.query.userId ? {} : { requestedById: requestedUserId }),
      },
      include: {
        requestedBy: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true } },
        reviewedBy: { select: { id: true, fullName: true } },
      },
      orderBy: { requestedAt: "desc" },
      take: 100,
    }),
  ]);

  const staffUsers =
    isAdmin && !req.query.userId
      ? await req.tenantDb.tenantUserRef.findMany({
          where: { isActive: true, linkedClientId: null },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            avatarUrl: true,
            isSuperAdmin: true,
            employeeProfile: {
              select: {
                id: true,
                employeeCode: true,
                kycStatus: true,
                designation: { select: { title: true } },
                department: { select: { name: true } },
              },
            },
          },
          orderBy: { fullName: "asc" },
        })
      : [];

  const salaryPaidTotal = round2(payslips.filter((ps) => ps.paymentStatus === "PAID").reduce((s, ps) => s + Number(ps.netPayable || 0), 0));
  const salaryPendingTotal = round2(payslips.filter((ps) => ps.paymentStatus !== "PAID").reduce((s, ps) => s + Number(ps.netPayable || 0), 0));
  const commissionEarnedTotal = round2(earnings.reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const commissionEligibleTotal = round2(earnings.filter((e) => e.status === "ELIGIBLE" || e.status === "APPROVED").reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const commissionAwaitingPaymentTotal = round2(earnings.filter((e) => e.status === "AWAITING_CLIENT_PAYMENT" || e.status === "PENDING_COMPLETION").reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const commissionPaidTotal = round2(earnings.filter((e) => e.status === "PAID").reduce((s, e) => s + Number(e.earnedAmount || 0), 0));

  const teamMembers = staffUsers.map((u) => {
    const uEarnings = earnings.filter((e) => e.userId === u.id);
    const uPayslips = payslips.filter((ps) => ps.employee.userId === u.id);
    const uPendingWithdrawals = withdrawalRequests.filter((w) => w.requestedById === u.id && w.status === "PENDING");
    const pendingWithdrawalAmount = round2(
      uPendingWithdrawals.reduce((s, w) => s + Number((w.payloadSnapshot as Record<string, unknown> | null)?.amount || 0), 0)
    );
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
      role: u.employeeProfile?.designation?.title || (u.isSuperAdmin ? "Super Admin" : "Team Member"),
      department: u.employeeProfile?.department?.name || null,
      employeeCode: u.employeeProfile?.employeeCode || null,
      kycStatus: u.employeeProfile?.kycStatus || "NOT_STARTED",
      salaryPaidTotal: round2(uPayslips.filter((ps) => ps.paymentStatus === "PAID").reduce((s, ps) => s + Number(ps.netPayable || 0), 0)),
      salaryPendingTotal: round2(uPayslips.filter((ps) => ps.paymentStatus !== "PAID").reduce((s, ps) => s + Number(ps.netPayable || 0), 0)),
      commissionEligibleTotal: round2(uEarnings.filter((e) => e.status === "ELIGIBLE" || e.status === "APPROVED").reduce((s, e) => s + Number(e.earnedAmount || 0), 0)),
      commissionAwaitingTotal: round2(uEarnings.filter((e) => e.status === "AWAITING_CLIENT_PAYMENT" || e.status === "PENDING_COMPLETION").reduce((s, e) => s + Number(e.earnedAmount || 0), 0)),
      commissionPaidTotal: round2(uEarnings.filter((e) => e.status === "PAID").reduce((s, e) => s + Number(e.earnedAmount || 0), 0)),
      commissionCount: uEarnings.length,
      payslipCount: uPayslips.length,
      pendingWithdrawalCount: uPendingWithdrawals.length,
      pendingWithdrawalAmount,
    };
  });

  return sendSuccess(res, {
    isAdmin,
    salaryPaidTotal,
    salaryPendingTotal,
    commissionEarnedTotal,
    commissionEligibleTotal,
    commissionAwaitingPaymentTotal,
    commissionPaidTotal,
    earnings,
    payslips,
    withdrawalRequests,
    teamMembers,
  });
});

export const requestPayoutWithdrawal = asyncHandler(async (req, res) => {
  const b = z.object({
    amount: z.coerce.number().positive(),
    payoutMode: z.string().default("UPI"),
    accountDetails: z.string().optional(),
    note: z.string().optional(),
  }).parse(req.body);

  const userId = req.user!.sub;
  const [eligibleRows, pendingReqs, user] = await Promise.all([
    req.tenantDb.userEarningLedger.findMany({
      where: { userId, status: { in: [EarningStatus.ELIGIBLE, EarningStatus.APPROVED] } },
      orderBy: { createdAt: "asc" },
    }),
    req.tenantDb.approvalRequest.findMany({
      where: { actionCode: "PAYOUT_WITHDRAWAL", requestedById: userId, status: ApprovalStatus.PENDING },
    }),
    req.tenantDb.tenantUserRef.findUnique({ where: { id: userId }, select: { id: true, fullName: true, email: true, phone: true } }),
  ]);

  const totalEligible = round2(eligibleRows.reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const alreadyRequested = round2(pendingReqs.reduce((s, r) => s + Number((r.payloadSnapshot as Record<string, unknown> | null)?.amount || 0), 0));
  const available = round2(Math.max(0, totalEligible - alreadyRequested));

  if (available <= 0) {
    throw new AppError(400, "No unlocked commission balance available to withdraw", "NO_ELIGIBLE_BALANCE");
  }
  if (b.amount > available + 0.01) {
    throw new AppError(400, `Requested ₹${b.amount} exceeds available unlocked balance ₹${available}`, "EXCEEDS_ELIGIBLE_BALANCE");
  }

  const created = await req.tenantDb.approvalRequest.create({
    data: {
      actionCode: "PAYOUT_WITHDRAWAL",
      entityType: "TenantUserRef",
      entityId: userId,
      requestedById: userId,
      requestSummary: `${user?.fullName || "Team Member"} requested ₹${round2(b.amount).toLocaleString("en-IN")} withdrawal via ${b.payoutMode}`,
      payloadSnapshot: {
        amount: round2(b.amount),
        payoutMode: b.payoutMode,
        accountDetails: b.accountDetails || "",
        note: b.note || "",
        earningIds: eligibleRows.map((e) => e.id),
      },
      status: ApprovalStatus.PENDING,
    },
  });

  return sendSuccess(res, created, "Withdrawal request submitted to Admin", 201);
});

export const payTeamMember = asyncHandler(async (req, res) => {
  const b = z.object({
    earningIds: z.array(z.string().uuid()).optional(),
    payslipIds: z.array(z.string().uuid()).optional(),
    payoutMode: z.string().default("UPI"),
    payoutReference: z.string().optional(),
    financialAccountId: z.string().uuid().optional().nullable(),
    withdrawalRequestId: z.string().uuid().optional().nullable(),
    remarks: z.string().optional(),
    sendNotification: z.boolean().default(true),
  }).parse(req.body);

  const member = await req.tenantDb.tenantUserRef.findUnique({
    where: { id: req.params.userId },
    select: { id: true, fullName: true, email: true, phone: true, employeeProfile: { select: { branchId: true } } },
  });
  if (!member) throw new AppError(404, "Team member not found");
  const memberBranchId = member.employeeProfile?.branchId ?? null;

  const result = await req.tenantDb.$transaction(async (tx) => {
    const earningsToPay = await tx.userEarningLedger.findMany({
      where: {
        userId: member.id,
        ...(b.earningIds?.length ? { id: { in: b.earningIds } } : {}),
        status: { in: [EarningStatus.ELIGIBLE, EarningStatus.APPROVED] },
      },
    });
    const payslipsToPay = b.payslipIds?.length
      ? await tx.payslip.findMany({
          where: { id: { in: b.payslipIds }, employee: { userId: member.id }, paymentStatus: { not: "PAID" } },
        })
      : [];

    if (earningsToPay.length === 0 && payslipsToPay.length === 0) {
      throw new AppError(400, "No eligible commissions or pending payslips selected to pay", "NOTHING_TO_PAY");
    }

    const commTotal = round2(earningsToPay.reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
    const salTotal = round2(payslipsToPay.reduce((s, ps) => s + Number(ps.netPayable || 0), 0));
    const grandPaid = round2(commTotal + salTotal);
    const now = new Date();

    if (earningsToPay.length > 0) {
      await tx.userEarningLedger.updateMany({
        where: { id: { in: earningsToPay.map((e) => e.id) } },
        data: {
          status: EarningStatus.PAID,
          approvedById: req.user!.sub,
          paidAt: now,
          payoutMode: b.payoutMode,
          payoutReference: b.payoutReference || null,
          remarks: b.remarks || undefined,
        },
      });
    }

    if (payslipsToPay.length > 0) {
      await tx.payslip.updateMany({
        where: { id: { in: payslipsToPay.map((ps) => ps.id) } },
        data: { paymentStatus: "PAID", paidAt: now },
      });
    }

    if (b.financialAccountId && grandPaid > 0) {
      const acc = await tx.financialAccount.findUnique({ where: { id: b.financialAccountId } });
      if (acc) {
        const balanceAfter = round2(Number(acc.currentBalance) - grandPaid);
        await tx.financialAccount.update({ where: { id: acc.id }, data: { currentBalance: balanceAfter } });
        await tx.accountTransaction.create({
          data: {
            accountId: acc.id,
            entryType: LedgerEntryType.DEBIT,
            amount: grandPaid,
            balanceAfter,
            referenceType: "MemberPayout",
            referenceId: member.id,
            paymentMode: b.payoutMode,
            transactionRef: b.payoutReference || null,
            remarks: `Payout to ${member.fullName}: Commissions ₹${commTotal}, Salary ₹${salTotal}`,
          },
        });
      }
    }

    if (commTotal > 0) {
      await recordAutoExpense(tx, {
        branchId: memberBranchId,
        categoryName: "Developer & Commission Payouts",
        title: `Commission Payout — ${member.fullName}`,
        amount: commTotal,
        paymentMode: b.payoutMode,
        vendorName: member.fullName,
        approvedById: req.user!.sub,
        notes: b.remarks || `Paid ${earningsToPay.length} commission item(s)${b.payoutReference ? ` (Ref: ${b.payoutReference})` : ""}`,
      });
    }

    await tx.approvalRequest.updateMany({
      where: {
        actionCode: "PAYOUT_WITHDRAWAL",
        requestedById: member.id,
        status: ApprovalStatus.PENDING,
        ...(b.withdrawalRequestId ? { id: b.withdrawalRequestId } : {}),
      },
      data: {
        status: ApprovalStatus.APPROVED,
        reviewedById: req.user!.sub,
        reviewedAt: now,
        reviewerRemarks: b.remarks || `Paid ₹${grandPaid} via ${b.payoutMode}${b.payoutReference ? ` (${b.payoutReference})` : ""}`,
      },
    });

    return { commTotal, salTotal, grandPaid, earningsCount: earningsToPay.length, payslipsCount: payslipsToPay.length };
  });

  if (b.sendNotification && (member.email || member.phone)) {
    const amtStr = result.grandPaid.toLocaleString("en-IN");
    const refStr = b.payoutReference ? ` (Ref: ${b.payoutReference})` : "";
    await dispatchMultiChannelMessage(req.tenantDb, {
      branchId: memberBranchId,
      purpose: EmailPurpose.DEFAULT,
      toEmail: member.email,
      toPhone: member.phone,
      recipientName: member.fullName,
      subject: `Payout Credited: ₹${amtStr} — Saampark Payroll`,
      htmlBody: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 10px;color:#059669;">Payout &amp; Payslip Credited</h2>
        <p>Dear <strong>${member.fullName}</strong>,</p>
        <p>Your payout of <strong style="font-size:18px;color:#0f172a;">₹${amtStr}</strong> has been processed via <b>${b.payoutMode}</b>${refStr}.</p>
        <div style="background:#f8fafc;padding:12px 14px;border-radius:8px;margin:12px 0;font-size:13px;">
          <div><b>Commissions Paid:</b> ₹${result.commTotal.toLocaleString("en-IN")} (${result.earningsCount} item(s))</div>
          <div><b>Salary Payslips Paid:</b> ₹${result.salTotal.toLocaleString("en-IN")} (${result.payslipsCount} item(s))</div>
          ${b.remarks ? `<div><b>Remarks:</b> ${b.remarks}</div>` : ""}
        </div>
        <p style="font-size:12px;color:#64748b;">You can view your full payslip &amp; commission history inside your CRM Payroll panel.</p>
      </div>`,
      textBody: `Dear *${member.fullName}*,\n\nYour payout of *₹${amtStr}* has been credited via *${b.payoutMode}*${refStr}.\n• Commissions: ₹${result.commTotal.toLocaleString("en-IN")} (${result.earningsCount} item(s))\n• Salary: ₹${result.salTotal.toLocaleString("en-IN")}${b.remarks ? `\n• Note: ${b.remarks}` : ""}\n\nCheck your full payslip history in the CRM Payroll panel.`,
      templateCode: "PAYROLL_MEMBER_PAYOUT",
      entityType: "TenantUserRef",
      entityId: member.id,
    });
  }

  return sendSuccess(res, result, `Paid ₹${result.grandPaid.toLocaleString("en-IN")} to ${member.fullName}`);
});

export const sendMemberPayslipHistory = asyncHandler(async (req, res) => {
  const member = await req.tenantDb.tenantUserRef.findUnique({
    where: { id: req.params.userId },
    select: { id: true, fullName: true, email: true, phone: true, employeeProfile: { select: { branchId: true } } },
  });
  if (!member) throw new AppError(404, "Team member not found");

  const [earnings, payslips] = await Promise.all([
    req.tenantDb.userEarningLedger.findMany({
      where: { userId: member.id, status: { not: EarningStatus.CANCELLED } },
      include: { project: { select: { title: true } }, engagement: { select: { engagementCode: true, service: { select: { name: true } } } }, cycle: { select: { cycleNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    req.tenantDb.payslip.findMany({
      where: { employee: { userId: member.id } },
      include: { payrollRun: { select: { month: true, year: true } } },
      orderBy: [{ payrollRun: { year: "desc" } }, { payrollRun: { month: "desc" } }],
      take: 12,
    }),
  ]);

  const paidComm = round2(earnings.filter((e) => e.status === "PAID").reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const eligibleComm = round2(earnings.filter((e) => e.status === "ELIGIBLE" || e.status === "APPROVED").reduce((s, e) => s + Number(e.earnedAmount || 0), 0));
  const paidSal = round2(payslips.filter((p) => p.paymentStatus === "PAID").reduce((s, p) => s + Number(p.netPayable || 0), 0));

  const rowsHtml = [
    ...payslips.map((p) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">Salary (${p.payrollRun.month}/${p.payrollRun.year})</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">₹${Number(p.netPayable).toLocaleString("en-IN")}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${p.paymentStatus}</td></tr>`),
    ...earnings.slice(0, 15).map((e) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${e.project?.title || (e.engagement ? `${e.engagement.service.name} C#${e.cycle?.cycleNumber || "-"}` : e.roleLabel)}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">₹${Number(e.earnedAmount).toLocaleString("en-IN")}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${e.status}</td></tr>`),
  ].join("");

  const recentWaLines = earnings.slice(0, 6).map((e) => `• ${e.project?.title || e.engagement?.engagementCode || e.roleLabel}: ₹${Number(e.earnedAmount).toLocaleString("en-IN")} (${e.status})`).join("\n");

  const sent = await dispatchMultiChannelMessage(req.tenantDb, {
    branchId: member.employeeProfile?.branchId ?? null,
    purpose: EmailPurpose.DEFAULT,
    toEmail: member.email,
    toPhone: member.phone,
    recipientName: member.fullName,
    subject: `Payslip & Payout Statement — ${member.fullName}`,
    htmlBody: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="margin:0 0 8px;color:#0f172a;">Payslip &amp; Commission Statement</h2>
      <p>Dear <strong>${member.fullName}</strong>, here is your latest payroll &amp; commission summary:</p>
      <div style="display:flex;gap:12px;margin:12px 0;font-size:13px;">
        <div><b>Salary Paid:</b> ₹${paidSal.toLocaleString("en-IN")}</div>
        <div><b>Commissions Paid:</b> ₹${paidComm.toLocaleString("en-IN")}</div>
        <div><b>Unlocked Balance:</b> ₹${eligibleComm.toLocaleString("en-IN")}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:10px;">
        <thead><tr style="background:#f8fafc;"><th style="padding:6px 8px;text-align:left;">Item</th><th style="padding:6px 8px;text-align:left;">Amount</th><th style="padding:6px 8px;text-align:left;">Status</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="3" style="padding:8px;">No records yet</td></tr>'}</tbody>
      </table>
    </div>`,
    textBody: `*Payslip & Commission Statement — ${member.fullName}*\n• Salary Paid: ₹${paidSal.toLocaleString("en-IN")}\n• Commissions Paid: ₹${paidComm.toLocaleString("en-IN")}\n• Unlocked Balance: ₹${eligibleComm.toLocaleString("en-IN")}\n\n*Recent Entries:*\n${recentWaLines || "No entries yet"}`,
    templateCode: "PAYROLL_STATEMENT_HISTORY",
    entityType: "TenantUserRef",
    entityId: member.id,
  });

  return sendSuccess(res, sent, "Payslip history sent via Email & WhatsApp");
});

export const rejectWithdrawalRequest = asyncHandler(async (req, res) => {
  const { remarks } = z.object({ remarks: z.string().optional() }).parse(req.body || {});
  const existing = await req.tenantDb.approvalRequest.findUnique({
    where: { id: req.params.id },
    include: { requestedBy: { select: { id: true, fullName: true, email: true, phone: true } } },
  });
  if (!existing || existing.actionCode !== "PAYOUT_WITHDRAWAL") {
    throw new AppError(404, "Withdrawal request not found");
  }
  const updated = await req.tenantDb.approvalRequest.update({
    where: { id: existing.id },
    data: { status: ApprovalStatus.REJECTED, reviewedById: req.user!.sub, reviewedAt: new Date(), reviewerRemarks: remarks || "Rejected by Admin" },
  });

  const u = existing.requestedBy;
  if (u.email || u.phone) {
    void dispatchMultiChannelMessage(req.tenantDb, {
      toEmail: u.email,
      toPhone: u.phone,
      recipientName: u.fullName,
      subject: "Withdrawal Request Update — Saampark Payroll",
      htmlBody: `<p>Dear <b>${u.fullName}</b>,</p><p>Your payout withdrawal request was declined.${remarks ? ` Reason: <b>${remarks}</b>` : ""}</p>`,
      textBody: `Dear *${u.fullName}*, your payout withdrawal request was declined.${remarks ? ` Reason: ${remarks}` : ""}`,
      templateCode: "PAYROLL_WITHDRAWAL_REJECTED",
    });
  }

  return sendSuccess(res, updated, "Withdrawal request rejected");
});

export const createAdvances = asyncHandler(async (req, res) => {
  const emp = await req.tenantDb.employeeProfile.findUnique({
    where: { id: req.body.employeeId },
    include: { user: { select: { fullName: true } } },
  });
  if (!emp) throw new AppError(404, "Employee not found");

  const autoApprove = Boolean(req.user!.isSuperAdmin);
  const loan = await req.tenantDb.employeeAdvanceLoan.create({
    data: {
      employeeId: req.body.employeeId,
      principalAmount: req.body.principalAmount,
      monthlyEmiDeduction: req.body.monthlyEmiDeduction,
      remainingBalance: req.body.principalAmount,
      issuedDate: new Date(),
      reason: req.body.reason,
      status: autoApprove ? "ACTIVE" : "PENDING_APPROVAL",
    },
  });

  if (!autoApprove) {
    await req.tenantDb.approvalRequest.create({
      data: {
        actionCode: "SALARY_ADVANCE",
        entityType: "EmployeeAdvanceLoan",
        entityId: loan.id,
        requestedById: req.user!.sub,
        requestSummary: `Advance ₹${req.body.principalAmount} (EMI ₹${req.body.monthlyEmiDeduction}/mo) for ${emp.user.fullName}`,
      },
    });
  }

  return sendSuccess(
    res,
    loan,
    autoApprove ? "Salary advance issued & activated for Payroll EMI" : "Salary advance submitted & queued for approval",
    201
  );
});

export const reviewAdvances = asyncHandler(async (req, res) => {
  const loan = await req.tenantDb.employeeAdvanceLoan.findUnique({ where: { id: req.params.id } });
  if (!loan) throw new AppError(404, "Advance loan not found");
  const updated = await req.tenantDb.$transaction(async (tx) => {
    const u = await tx.employeeAdvanceLoan.update({
      where: { id: loan.id },
      data: { status: req.body.status },
    });
    await tx.approvalRequest.updateMany({
      where: { entityType: "EmployeeAdvanceLoan", entityId: loan.id, status: "PENDING" },
      data: {
        status: req.body.status === "ACTIVE" ? "APPROVED" : "REJECTED",
        reviewedById: req.user!.sub,
        reviewedAt: new Date(),
        reviewerRemarks: req.body.remarks ?? `Reviewed in HR (${req.body.status})`,
      },
    });
    return u;
  });
  return sendSuccess(res, updated, `Advance loan marked ${req.body.status}`);
});

// --- Monthly Payroll Run (Filters hasFixedSalary = true + generates QR-verified Payslips!) ---
export const runPayroll = asyncHandler(async (req, res) => {
  const scopeKey = req.body.branchId ? `BRANCH:${req.body.branchId}` : "COMPANY";
  const employees = await req.tenantDb.employeeProfile.findMany({
    where: {
      hasFixedSalary: true,
      employmentStatus: EmploymentStatus.ACTIVE,
      ...(req.body.branchId ? { branchId: req.body.branchId } : {}),
    },
    include: {
      user: { select: { fullName: true } },
      salaryStructures: { where: { isCurrent: true }, take: 1 },
      advancesLoans: { where: { status: "ACTIVE" } },
      reimbursementClaims: { where: { status: "APPROVED", payoutPreference: "ADD_TO_PAYSLIP", linkedPayslipId: null } },
    },
  });

  const run = await req.tenantDb.payrollRun.upsert({
    where: { scopeKey_month_year: { scopeKey, month: req.body.month, year: req.body.year } },
    update: {},
    create: { scopeKey, month: req.body.month, year: req.body.year, branchId: req.body.branchId ?? null, status: PayrollStatus.DRAFT },
  });

  const daysInMonth = new Date(Date.UTC(req.body.year, req.body.month, 0)).getUTCDate();
  const monthStart = new Date(Date.UTC(req.body.year, req.body.month - 1, 1));
  const monthEnd = new Date(Date.UTC(req.body.year, req.body.month, 0, 23, 59, 59));

  let totalGross = 0, totalDeduction = 0, totalNet = 0;
  const payslips = [];
  for (const emp of employees) {
    const sal = emp.salaryStructures[0];
    if (!sal) continue;

    const [attRows, leaveRows] = await Promise.all([
      req.tenantDb.dailyAttendance.findMany({ where: { employeeId: emp.id, attendanceDate: { gte: monthStart, lte: monthEnd } } }),
      req.tenantDb.leaveRequest.findMany({ where: { employeeId: emp.id, status: "APPROVED", fromDate: { lte: monthEnd }, toDate: { gte: monthStart } }, include: { leaveType: { select: { isPaid: true } } } }),
    ]);

    const paidLeaveDays = round2(leaveRows.filter((l) => l.leaveType.isPaid).reduce((s, l) => s + Number(l.totalDays), 0));
    const explicitUnpaidLeaves = round2(leaveRows.filter((l) => !l.leaveType.isPaid).reduce((s, l) => s + Number(l.totalDays), 0));
    const absentFromAtt = round2(attRows.reduce((s, a) => s + (a.status === AttendanceStatus.ABSENT ? 1 : a.status === AttendanceStatus.HALF_DAY ? 0.5 : 0), 0));
    const unpaidLeaveDays = Math.min(daysInMonth, round2(Math.max(explicitUnpaidLeaves, absentFromAtt)));
    const presentDays = Math.max(0, round2(daysInMonth - unpaidLeaveDays - paidLeaveDays));

    const fixedMonthlyGross = round2(Number(sal.basicPay) + Number(sal.hra) + Number(sal.conveyance) + Number(sal.medicalAllowance) + Number(sal.specialAllowance));
    const lopDeduction = unpaidLeaveDays > 0 ? round2((fixedMonthlyGross / daysInMonth) * unpaidLeaveDays) : 0;

    const reimbTotal = emp.reimbursementClaims.reduce((s, r) => s + Number(r.amount), 0);
    const gross = round2(fixedMonthlyGross + reimbTotal);
    const emi = emp.advancesLoans.reduce((s, l) => s + Math.min(Number(l.monthlyEmiDeduction), Number(l.remainingBalance)), 0);
    const ded = round2(Number(sal.pfEmployee) + Number(sal.esicEmployee) + Number(sal.professionalTax) + Number(sal.tdsMonthly) + emi + lopDeduction);
    const net = round2(Math.max(0, gross - ded));

    const payslipNo = await nextDocumentNumber(req.tenantDb, { docType: "PAYSLIP", prefix: "PSL", financialYear: `${req.body.year}-${String(req.body.month).padStart(2, "0")}`, branchId: emp.branchId });
    const earningsBreakdown = { basic: Number(sal.basicPay), hra: Number(sal.hra), conveyance: Number(sal.conveyance), medical: Number(sal.medicalAllowance), special: Number(sal.specialAllowance), reimbursements: reimbTotal };
    const deductionsBreakdown = { pf: Number(sal.pfEmployee), esic: Number(sal.esicEmployee), pt: Number(sal.professionalTax), tds: Number(sal.tdsMonthly), loanEmi: emi, lopDeduction };

    const slip = await req.tenantDb.payslip.upsert({
      where: { payrollRunId_employeeId: { payrollRunId: run.id, employeeId: emp.id } },
      update: { workingDays: daysInMonth, presentDays, paidLeaveDays, unpaidLeaveDays, earningsBreakdown, deductionsBreakdown, grossEarnings: gross, totalDeductions: ded, netPayable: net },
      create: { payslipNo, payrollRunId: run.id, employeeId: emp.id, workingDays: daysInMonth, presentDays, paidLeaveDays, unpaidLeaveDays, earningsBreakdown, deductionsBreakdown, grossEarnings: gross, totalDeductions: ded, netPayable: net },
    });
    if (emp.reimbursementClaims.length > 0) {
      await req.tenantDb.reimbursementClaim.updateMany({
        where: { id: { in: emp.reimbursementClaims.map((r) => r.id) } },
        data: { linkedPayslipId: slip.id, status: "BUNDLED_IN_PAYSLIP" },
      });
    }
    await registerPublicQrDocument(req.tenantDb, {
      docType: VerifiableDocType.PAYSLIP,
      documentNumber: slip.payslipNo,
      verifyToken: slip.publicVerifyToken,
      entityId: slip.id,
      branchId: emp.branchId,
      holderName: emp.user.fullName,
      issuedDate: new Date(),
      isValid: true,
      statusLabel: `ISSUED ${req.body.month}/${req.body.year}`,
      metaSummaryJson: { netPayable: net, month: req.body.month, year: req.body.year },
    });
    totalGross = round2(totalGross + gross);
    totalDeduction = round2(totalDeduction + ded);
    totalNet = round2(totalNet + net);
    payslips.push(slip);
  }

  const updatedRun = await req.tenantDb.payrollRun.update({
    where: { id: run.id },
    data: { totalGross, totalDeduction, totalNetPay: totalNet, status: PayrollStatus.PENDING_APPROVAL },
  });

  await req.tenantDb.approvalRequest.create({
    data: {
      actionCode: "PAYROLL_RUN",
      entityType: "PayrollRun",
      entityId: updatedRun.id,
      requestedById: req.user!.sub,
      requestSummary: `Payroll ${req.body.month}/${req.body.year}: ${payslips.length} staff, Net ₹${totalNet}`,
    },
  });

  const sampleVerify = payslips[0] ? await buildVerifyUrl(req.tenantDb, "PAYSLIP", payslips[0].payslipNo, payslips[0].publicVerifyToken) : null;
  const qrPreview = sampleVerify ? await generateQrDataUrl(sampleVerify) : null;
  return sendSuccess(res, { run: updatedRun, payslipCount: payslips.length, qrPreview }, "Payroll run drafted & queued for Super Admin approval");
});

export const disbursePayroll = asyncHandler(async (req, res) => {
  const existing = await req.tenantDb.payrollRun.findUnique({
    where: { id: req.params.id },
    include: {
      payslips: {
        include: {
          employee: { select: { employeeCode: true, kycStatus: true, user: { select: { fullName: true } } } },
        },
      },
    },
  });
  if (!existing) throw new AppError(404, "Payroll run not found");
  if (existing.status === PayrollStatus.DISBURSED) throw new AppError(400, "Payroll already disbursed");

  const settings = await req.tenantDb.companyGeneralSetting.findFirst({ select: { kycPayoutPolicy: true } });
  const unverified = existing.payslips.filter((s) => s.employee.kycStatus !== "VERIFIED");
  const overrideKycBlock = Boolean(req.body?.overrideKycBlock);
  if (settings?.kycPayoutPolicy !== "SOFT_WARNING" && unverified.length > 0 && !overrideKycBlock) {
    const names = unverified.map((s) => `${s.employee.user.fullName} (${s.employee.employeeCode})`).join(", ");
    throw new AppError(
      400,
      `Payroll disbursement blocked by KYC Policy (HARD_BLOCK). Unverified KYC staff: ${names}. Verify their KYC first or switch policy in Settings.`,
      "KYC_VERIFICATION_REQUIRED"
    );
  }

  const updated = await req.tenantDb.$transaction(async (tx) => {
    const run = await tx.payrollRun.update({ where: { id: existing.id }, data: { status: PayrollStatus.DISBURSED } });
    await tx.payslip.updateMany({ where: { payrollRunId: existing.id }, data: { paymentStatus: "PAID", paidAt: new Date() } });
    await tx.approvalRequest.updateMany({
      where: { entityType: "PayrollRun", entityId: existing.id, status: "PENDING" },
      data: { status: "APPROVED", reviewedById: req.user!.sub, reviewedAt: new Date(), reviewerRemarks: "Approved & Disbursed by Super Admin" },
    });

    for (const slip of existing.payslips) {
      await tx.publicQrDocument.updateMany({
        where: { verifyToken: slip.publicVerifyToken },
        data: { statusLabel: `DISBURSED & PAID (${existing.month}/${existing.year})` },
      });
      const ded = (slip.deductionsBreakdown ?? {}) as Record<string, number>;
      let emiToApply = Number(ded.loanEmi || 0);
      if (emiToApply <= 0) continue;
      const loans = await tx.employeeAdvanceLoan.findMany({
        where: { employeeId: slip.employeeId, status: "ACTIVE" },
        orderBy: { issuedDate: "asc" },
      });
      for (const loan of loans) {
        if (emiToApply <= 0) break;
        const rem = Number(loan.remainingBalance);
        const deduct = Math.min(rem, Number(loan.monthlyEmiDeduction), emiToApply);
        const nextRem = round2(rem - deduct);
        emiToApply = round2(emiToApply - deduct);
        await tx.employeeAdvanceLoan.update({
          where: { id: loan.id },
          data: { remainingBalance: nextRem, status: nextRem <= 0 ? "CLOSED" : "ACTIVE" },
        });
      }
    }
    if (Number(existing.totalNetPay) > 0) {
      await recordAutoExpense(tx, {
        branchId: existing.branchId ?? null,
        categoryName: "Staff Payroll",
        title: `Monthly Payroll Disbursed (${existing.month}/${existing.year} — ${existing.payslips.length} staff)`,
        amount: Number(existing.totalNetPay),
        paymentMode: "BANK_TRANSFER",
        vendorName: "Staff Salaries",
        notes: `Auto-recorded on payroll disbursement (${existing.scopeKey})`,
        approvedById: req.user!.sub,
      });
    }
    return run;
  });
  return sendSuccess(res, updated, "Payroll marked disbursed & loan balances updated");
});
