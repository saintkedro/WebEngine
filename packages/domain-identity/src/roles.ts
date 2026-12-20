// Role model (docs/16). The database enforces access with RLS; these checks give
// the application the same answers up front so it can hide what a user cannot
// do and fail early with a clear error. They never replace the database checks.

export const STAFF_ROLES = ['support', 'operator', 'admin', 'super_admin'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const MEMBERSHIP_ROLES = ['viewer', 'editor', 'owner'] as const;
export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

export function staffRoleAtLeast(role: StaffRole | null | undefined, min: StaffRole): boolean {
  return role != null && STAFF_ROLES.indexOf(role) >= STAFF_ROLES.indexOf(min);
}

export function membershipRoleAtLeast(role: MembershipRole | null | undefined, min: MembershipRole): boolean {
  return role != null && MEMBERSHIP_ROLES.indexOf(role) >= MEMBERSHIP_ROLES.indexOf(min);
}

/** What EDS staff can do in EDS Admin, by minimum role. */
export const STAFF_CAPABILITIES = {
  'admin.access': 'support',
  'customers.view': 'support',
  'impersonation.read_only': 'support',
  'production.manage': 'operator',
  'impersonation.edit': 'admin',
  'catalogue.manage': 'admin',
  'pricing.draft': 'admin',
  'pricing.approve': 'super_admin',
  'pricing.publish': 'super_admin',
  'audit.view': 'admin',
  'staff.manage': 'super_admin',
  'settings.manage': 'super_admin',
} as const satisfies Record<string, StaffRole>;
export type StaffCapability = keyof typeof STAFF_CAPABILITIES;

/** What business members can do in the Website Manager, by minimum membership role. */
export const BUSINESS_CAPABILITIES = {
  'business.view': 'viewer',
  'business.edit_profile': 'editor',
  'content.edit': 'editor',
  'team.manage': 'owner',
  'billing.view': 'owner',
  'billing.purchase': 'owner',
  'audit.view': 'owner',
} as const satisfies Record<string, MembershipRole>;
export type BusinessCapability = keyof typeof BUSINESS_CAPABILITIES;

export function staffCan(role: StaffRole | null | undefined, capability: StaffCapability): boolean {
  return staffRoleAtLeast(role, STAFF_CAPABILITIES[capability]);
}

export function memberCan(role: MembershipRole | null | undefined, capability: BusinessCapability): boolean {
  return membershipRoleAtLeast(role, BUSINESS_CAPABILITIES[capability]);
}
