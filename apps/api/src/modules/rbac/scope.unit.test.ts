import { describe, it, expect } from 'vitest';
import { scopeWhere, getEffectiveScope, intersectBranchFilter, getUserBranchWhere, UserContext } from './scope';
import { Permissions, Scopes } from '@hospital-crm/shared';

describe('RBAC scopeWhere & getEffectiveScope', () => {
  const baseTelecaller: UserContext = {
    id: 10,
    name: 'Rahul Telecaller',
    email: 'rahul@hospital.test',
    roleId: 5,
    roleCode: 'support_telecaller',
    branchIds: [1],
    teamCodes: ['support'],
    maskPhone: false,
    permissions: {
      [Permissions.LEAD_VIEW]: Scopes.OWN,
      [Permissions.CASE_VIEW]: Scopes.OWN,
      [Permissions.TASK_VIEW]: Scopes.OWN,
    },
    grants: [],
  };

  const baseAdmin: UserContext = {
    id: 2,
    name: 'System Admin',
    email: 'admin@hospital.test',
    roleId: 2,
    roleCode: 'admin',
    branchIds: [1],
    teamCodes: ['support', 'admission', 'aftercare'],
    maskPhone: false,
    permissions: {
      [Permissions.USER_MANAGE]: Scopes.ALL,
      [Permissions.SETTINGS_MANAGE]: Scopes.ALL,
    },
    grants: [],
  };

  const baseOwner: UserContext = {
    id: 1,
    name: 'Director Owner',
    email: 'owner@hospital.test',
    roleId: 1,
    roleCode: 'owner',
    branchIds: [1],
    teamCodes: ['support', 'admission', 'aftercare'],
    maskPhone: false,
    permissions: {
      [Permissions.LEAD_VIEW]: Scopes.ALL,
      [Permissions.CASE_VIEW]: Scopes.ALL,
    },
    grants: [],
  };

  it('owner has all scope and queries unarchived records without restriction', () => {
    const where = scopeWhere(baseOwner, 'lead');
    expect(where).toEqual({ archivedAt: null });
  });

  it('support telecaller has own scope and queries strictly by ownerId', () => {
    const where = scopeWhere(baseTelecaller, 'lead');
    expect(where).toEqual({
      ownerId: 10,
      archivedAt: null,
    });
  });

  it('admin has no lead permissions by default and queries match nothing (id: -1)', () => {
    expect(getEffectiveScope(baseAdmin, Permissions.LEAD_VIEW)).toBe('none');
    const where = scopeWhere(baseAdmin, 'lead');
    expect(where).toEqual({ id: -1 });
  });

  it('active permission grant elevates admin scope to branch level', () => {
    const adminWithActiveGrant: UserContext = {
      ...baseAdmin,
      grants: [
        {
          permission: Permissions.LEAD_VIEW,
          scope: Scopes.BRANCH,
          startsAt: new Date(Date.now() - 3600 * 1000), // 1 hour ago
          endsAt: new Date(Date.now() + 3600 * 1000), // 1 hour in future
        },
      ],
    };

    expect(getEffectiveScope(adminWithActiveGrant, Permissions.LEAD_VIEW)).toBe(Scopes.BRANCH);
    const where = scopeWhere(adminWithActiveGrant, 'lead');
    expect(where).toEqual({
      branchId: { in: [1] },
      archivedAt: null,
    });
  });

  it('expired permission grant does not elevate scope', () => {
    const adminWithExpiredGrant: UserContext = {
      ...baseAdmin,
      grants: [
        {
          permission: Permissions.LEAD_VIEW,
          scope: Scopes.BRANCH,
          startsAt: new Date(Date.now() - 7200 * 1000), // 2 hours ago
          endsAt: new Date(Date.now() - 3600 * 1000), // Expired 1 hour ago
        },
      ],
    };

    expect(getEffectiveScope(adminWithExpiredGrant, Permissions.LEAD_VIEW)).toBe('none');
    const where = scopeWhere(adminWithExpiredGrant, 'lead');
    expect(where).toEqual({ id: -1 });
  });

  it('team scope filters by branch and team ownership', () => {
    const manager: UserContext = {
      id: 4,
      name: 'Manager',
      email: 'manager@hospital.test',
      roleId: 4,
      roleCode: 'telecaller_manager',
      branchIds: [1],
      teamCodes: ['support'],
      maskPhone: false,
      permissions: {
        [Permissions.LEAD_VIEW]: Scopes.TEAM,
      },
      grants: [],
    };

    const where = scopeWhere(manager, 'lead');
    expect(where).toEqual({
      branchId: { in: [1] },
      owner: {
        userTeams: {
          some: {
            team: { code: { in: ['support'] } },
          },
        },
      },
      archivedAt: null,
    });
  });

  it('intersectBranchFilter prevents branch-scoped users from querying other branches', () => {
    const branchManager: UserContext = {
      ...baseAdmin,
      roleCode: 'center_head',
      branchIds: [1, 3],
      permissions: { [Permissions.LEAD_VIEW]: Scopes.BRANCH },
    };

    expect(intersectBranchFilter({ in: [1, 3] }, 3, branchManager, Permissions.LEAD_VIEW)).toBe(3);
    expect(intersectBranchFilter({ in: [1, 3] }, 2, branchManager, Permissions.LEAD_VIEW)).toBe(-1);
    expect(intersectBranchFilter({ in: [1, 3] }, undefined, branchManager, Permissions.LEAD_VIEW)).toEqual({ in: [1, 3] });
    expect(intersectBranchFilter(undefined, 2, baseOwner, Permissions.LEAD_VIEW)).toBe(2);
  });

  it('getUserBranchWhere restricts non-admin users to their assigned branches', () => {
    const branchStaff: UserContext = {
      ...baseTelecaller,
      roleCode: 'reception',
      branchIds: [2],
    };

    expect(getUserBranchWhere(branchStaff)).toEqual({ in: [2] });
    expect(getUserBranchWhere(branchStaff, 2)).toBe(2);
    expect(getUserBranchWhere(branchStaff, 1)).toBe(-1);
    expect(getUserBranchWhere(baseOwner)).toBeUndefined();
    expect(getUserBranchWhere(baseOwner, 2)).toBe(2);
  });

  it('order branch scope includes direct order.branchId', () => {
    const branchUser: UserContext = {
      ...baseTelecaller,
      roleCode: 'center_head',
      branchIds: [2],
      permissions: { [Permissions.ORDER_VIEW]: Scopes.BRANCH },
    };
    const where = scopeWhere(branchUser, 'order');
    expect(where).toEqual({
      OR: [
        { branchId: { in: [2] } },
        { lead: { branchId: { in: [2] } } },
        { createdBy: { userBranches: { some: { branchId: { in: [2] } } } } },
      ],
    });
  });
});
