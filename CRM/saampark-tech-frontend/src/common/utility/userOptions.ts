export interface StaffUserOptionSource {
  id: string;
  fullName: string;
  email?: string | null;
  isSuperAdmin?: boolean;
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
  return users.map((u) => ({
    value: u.id,
    label: u.fullName,
    badge: getStaffRoleLabel(u),
    subtitle: u.email || undefined,
  }));
}
