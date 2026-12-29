import { useTenantStore } from "@/store/useTenantStore";

export interface StaffUserOptionSource {
  id: string;
  fullName: string;
  email?: string | null;
  isSuperAdmin?: boolean;
  isActive?: boolean;
  linkedClientId?: string | null;
  roleName?: string | null;
  employeeProfile?: {
    department?: { name?: string | null } | null;
    designation?: { title?: string | null } | null;
  } | null;
}

export function getStaffRoleLabel(u: StaffUserOptionSource): string | undefined {
  const dept = u.employeeProfile?.department?.name;
  const desig = u.roleName || u.employeeProfile?.designation?.title;
  if (dept && desig && dept.toLowerCase() !== desig.toLowerCase()) {
    return `${dept} • ${desig}`;
  }
  return desig || dept || (u.isSuperAdmin ? "Super Admin" : undefined);
}

export function toStaffDropdownOptions(users: StaffUserOptionSource[]) {
  const { user, activeRole } = useTenantStore.getState();
  const roleSlug = String(activeRole?.slug || "").toLowerCase();
  const isAdmin =
    Boolean(user?.isSuperAdmin) ||
    roleSlug === "super-admin" ||
    roleSlug === "admin" ||
    roleSlug === "branch-admin";

  // Never show client portal accounts or inactive users in staff assignment dropdowns.
  // For non-admin team members, only allow assigning to themselves.
  const filtered = users.filter((u) => {
    if (u.linkedClientId) return false;
    if (u.isActive === false) return false;
    if (!isAdmin && user?.id && u.id !== user.id) return false;
    return true;
  });

  return filtered.map((u) => ({
    value: u.id,
    label: u.fullName,
    badge: getStaffRoleLabel(u),
    subtitle: u.email || undefined,
  }));
}
