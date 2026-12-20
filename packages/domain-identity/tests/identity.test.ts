import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFixtures, createTestDatabase, type Fixtures, type TestDatabase } from '@eds/db/testing';
import {
  AccessDeniedError,
  loadIdentity,
  memberCan,
  requireBusinessAccess,
  requireStaff,
  staffCan,
} from '../src/index.ts';

describe('role model', () => {
  it('orders staff roles', () => {
    expect(staffCan('support', 'admin.access')).toBe(true);
    expect(staffCan('support', 'impersonation.edit')).toBe(false);
    expect(staffCan('admin', 'pricing.draft')).toBe(true);
    expect(staffCan('admin', 'pricing.approve')).toBe(false);
    expect(staffCan('super_admin', 'pricing.publish')).toBe(true);
    expect(staffCan(null, 'admin.access')).toBe(false);
  });

  it('orders membership roles', () => {
    expect(memberCan('viewer', 'business.view')).toBe(true);
    expect(memberCan('viewer', 'content.edit')).toBe(false);
    expect(memberCan('editor', 'content.edit')).toBe(true);
    expect(memberCan('editor', 'billing.purchase')).toBe(false);
    expect(memberCan('owner', 'team.manage')).toBe(true);
  });
});

describe('loadIdentity', () => {
  let t: TestDatabase;
  let f: Fixtures;

  beforeAll(async () => {
    t = await createTestDatabase();
    f = await createFixtures(t);
  });

  afterAll(async () => {
    await t?.close();
  });

  it('describes a customer and their businesses', async () => {
    const identity = await t.asUser(f.tenantA.editor, (tx) => loadIdentity(tx, f.tenantA.editor));
    expect(identity.staffRole).toBeNull();
    expect(identity.isStaffAccount).toBe(false);
    expect(identity.memberships).toEqual([
      expect.objectContaining({ businessId: f.tenantA.businessId, role: 'editor', slug: 'business-a' }),
    ]);
    expect(requireBusinessAccess(identity, f.tenantA.businessId, 'content.edit').role).toBe('editor');
    expect(() => requireBusinessAccess(identity, f.tenantA.businessId, 'team.manage')).toThrow(AccessDeniedError);
    expect(() => requireBusinessAccess(identity, f.tenantB.businessId, 'business.view')).toThrow(AccessDeniedError);
    expect(() => requireStaff(identity, 'admin.access')).toThrow(AccessDeniedError);
  });

  it('gives staff their role only after MFA', async () => {
    const passwordOnly = await t.asUser(f.staff.admin, (tx) => loadIdentity(tx, f.staff.admin), 'aal1');
    expect(passwordOnly).toMatchObject({ staffRole: null, isStaffAccount: true, mfaRequired: true });
    expect(() => requireStaff(passwordOnly, 'admin.access')).toThrow(AccessDeniedError);

    const verified = await t.asUser(f.staff.admin, (tx) => loadIdentity(tx, f.staff.admin), 'aal2');
    expect(verified.staffRole).toBe('admin');
    expect(requireStaff(verified, 'pricing.draft')).toBe('admin');
    expect(() => requireStaff(verified, 'pricing.publish')).toThrow(AccessDeniedError);
  });

  it('cannot be used to read someone else’s identity', async () => {
    const probe = await t.asUser(f.outsider, (tx) => loadIdentity(tx, f.tenantA.owner));
    expect(probe.memberships).toEqual([]);
  });
});
