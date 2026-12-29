import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors";
import { getPresetMatrixForRole } from "../../core/rbac/rolePresets";

export type PermissionAction = "canView" | "canCreate" | "canEdit" | "canDelete" | "canApprove" | "canViewAll";

/**
 * Returns true when the current user is allowed to view ALL records of `moduleCode`
 * (SuperAdmin/Admin, or explicitly granted `canViewAll` via Role Permission or User Override).
 */
export async function hasModuleViewAll(req: Request, moduleCode: string): Promise<boolean> {
  if (!req.user) return false;
  const slug = String(req.user.activeRoleSlug || "").toLowerCase();
  if (req.user.isSuperAdmin || slug === "super-admin" || slug === "admin" || slug === "branch-admin") {
    return true;
  }
  if (req.user.linkedClientId) return false;

  const userOverride = await req.tenantDb.tenantUserPermissionOverride.findUnique({
    where: { userId_moduleCode: { userId: req.user.sub, moduleCode } },
    select: { canViewAll: true },
  });
  if (userOverride && userOverride.canViewAll !== null && userOverride.canViewAll !== undefined) {
    return Boolean(userOverride.canViewAll);
  }

  if (req.user.activeRoleId) {
    const rolePerm = await req.tenantDb.tenantRolePermission.findUnique({
      where: { masterRoleId_moduleCode: { masterRoleId: req.user.activeRoleId, moduleCode } },
      select: { canViewAll: true },
    });
    if (rolePerm && rolePerm.canViewAll !== undefined) {
      return Boolean(rolePerm.canViewAll);
    }
  }

  const preset = getPresetMatrixForRole(req.user.activeRoleSlug).find((m) => m.moduleCode === moduleCode);
  return Boolean(preset?.canViewAll);
}

export async function assertModulePermission(
  req: Request,
  moduleCode: string,
  action: PermissionAction,
  options?: { allowClientPortal?: boolean }
): Promise<void> {
  if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");

  // Super Admin always holds unrestricted tenant permissions
  if (req.user.isSuperAdmin || req.user.activeRoleSlug === "super-admin") return;

  // Client Portal users are explicitly row-scoped to linkedClientId on client-safe endpoints
  if (options?.allowClientPortal && req.user.linkedClientId) return;

  // 1. Check per-user explicit override FIRST (supports Force Grant & Force Revoke!)
  const userOverride = await req.tenantDb.tenantUserPermissionOverride.findUnique({
    where: {
      userId_moduleCode: {
        userId: req.user.sub,
        moduleCode,
      },
    },
  });
  if (userOverride && userOverride[action] !== null && userOverride[action] !== undefined) {
    if (userOverride[action]) return;
    throw new AppError(403, `Custom access policy restricts '${action}' on '${moduleCode}'`, "PERMISSION_DENIED");
  }

  // 2. Check TenantRolePermission saved in DB
  const rolePerm = await req.tenantDb.tenantRolePermission.findUnique({
    where: {
      masterRoleId_moduleCode: {
        masterRoleId: req.user.activeRoleId,
        moduleCode,
      },
    },
  });
  if (rolePerm) {
    if (rolePerm[action]) return;
    throw new AppError(403, `Missing '${action}' permission for module '${moduleCode}'`, "PERMISSION_DENIED");
  }

  // 3. Fallback to built-in fixed Role Preset for this roleSlug (e.g. admin, developer, digital-marketer)
  const preset = getPresetMatrixForRole(req.user.activeRoleSlug).find((m) => m.moduleCode === moduleCode);
  if (preset && preset[action]) return;

  throw new AppError(403, `Missing '${action}' permission for module '${moduleCode}'`, "PERMISSION_DENIED");
}

export function requirePermission(
  moduleCode: string,
  action: PermissionAction,
  options?: { allowClientPortal?: boolean }
) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      await assertModulePermission(req, moduleCode, action, options);
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
