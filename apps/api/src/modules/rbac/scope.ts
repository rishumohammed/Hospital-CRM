import { PermissionCode, Permissions } from '@hospital-crm/shared';

export interface UserContext {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleCode: string;
  roleName?: string;
  role?: any;
  branchIds: number[];
  teamCodes: string[];
  maskPhone: boolean;
  permissions: Record<string, string>; // permissionCode -> scope ('own' | 'team' | 'branch' | 'all')
  grants: Array<{
    permission: string;
    scope: string;
    startsAt: Date;
    endsAt: Date;
  }>;
}

export type ResourceType =
  | 'lead'
  | 'product_lead'
  | 'product'
  | 'product_category'
  | 'product_campaign'
  | 'product_relation'
  | 'case'
  | 'task'
  | 'interaction'
  | 'appointment'
  | 'escalation'
  | 'audit'
  | 'report'
  | 'schedule'
  | 'visit'
  | 'checkin'
  | 'handover'
  | 'order'
  | 'product_customer';

const SCOPE_HIERARCHY: Record<string, number> = {
  none: 0,
  own: 1,
  team: 2,
  branch: 3,
  all: 4,
};

/**
 * Returns the effective scope for a given permission code, taking into account
 * role permissions and active temporary permission grants.
 */
export function getEffectiveScope(user: UserContext, permission: string): string {
  const roleCode = String(user.roleCode || (user as any).role?.code || (user as any).role || '').toLowerCase();
  if (roleCode === 'owner' || roleCode === 'super_admin') {
    return 'all';
  }

  let baseScope = user.permissions[permission] || 'none';
  let bestLevel = SCOPE_HIERARCHY[baseScope] || 0;

  const now = new Date();
  if (user.grants && user.grants.length > 0) {
    for (const grant of user.grants) {
      if (
        grant.permission === permission &&
        new Date(grant.startsAt) <= now &&
        now <= new Date(grant.endsAt)
      ) {
        const grantLevel = SCOPE_HIERARCHY[grant.scope] || 0;
        if (grantLevel > bestLevel) {
          bestLevel = grantLevel;
          baseScope = grant.scope;
        }
      }
    }
  }

  return baseScope;
}

/**
 * Checks if the user has any non-none scope for a permission
 */
export function hasPermission(user: UserContext, permission: string): boolean {
  return getEffectiveScope(user, permission) !== 'none';
}

/**
 * Safely intersects a client-requested branchId filter with an existing
 * scopeWhere branchId constraint so a branch-restricted user cannot bypass
 * isolation by passing ?branchId=<other>.
 */
export function intersectBranchFilter(
  existingBranchWhere: any,
  requestedBranchId: number | undefined,
  user: Pick<UserContext, 'roleCode' | 'branchIds' | 'permissions' | 'grants'>,
  permission?: string | string[]
): any {
  if (!requestedBranchId) {
    return existingBranchWhere;
  }

  if (
    existingBranchWhere &&
    typeof existingBranchWhere === 'object' &&
    Array.isArray(existingBranchWhere.in)
  ) {
    return existingBranchWhere.in.includes(requestedBranchId) ? requestedBranchId : -1;
  }

  if (typeof existingBranchWhere === 'number') {
    return existingBranchWhere === requestedBranchId ? requestedBranchId : -1;
  }

  const perms = Array.isArray(permission) ? permission : permission ? [permission] : [];
  const isAllScope =
    ['owner', 'super_admin'].includes(String(user.roleCode || '').toLowerCase()) ||
    perms.some((p) => getEffectiveScope(user as UserContext, p) === 'all');

  if (isAllScope) {
    return requestedBranchId;
  }

  if (user.branchIds && user.branchIds.length > 0) {
    return user.branchIds.includes(requestedBranchId) ? requestedBranchId : -1;
  }

  return requestedBranchId;
}

/**
 * Returns a Prisma branchId filter for modules that do not use scopeWhere.
 * Admins/owners/auditors can filter by any branch or view all; branch-assigned
 * users are restricted to their assigned branchIds.
 */
export function getUserBranchWhere(
  user: { roleCode?: string; role?: any; branchIds?: number[] },
  requestedBranchId?: number,
  allowAllRoles: string[] = ['owner', 'super_admin', 'admin', 'auditor']
): number | { in: number[] } | undefined {
  const roleCode = String(user.roleCode || user.role?.code || user.role || '').toLowerCase();
  if (allowAllRoles.includes(roleCode)) {
    return requestedBranchId || undefined;
  }

  if (user.branchIds && user.branchIds.length > 0) {
    if (requestedBranchId) {
      return user.branchIds.includes(requestedBranchId) ? requestedBranchId : -1;
    }
    return { in: user.branchIds };
  }

  return requestedBranchId || undefined;
}

/**
 * Generates the Prisma `where` clause for the given user, resource, and permission.
 * Never trusts client input for scoping.
 *
 * @param user Authenticated user context
 * @param resource CRM entity type
 * @param requestedPermission Specific permission code (defaults to resource view)
 * @returns Prisma where object
 */
export function scopeWhere(
  user: UserContext,
  resource: ResourceType,
  requestedPermission?: string | string[]
): Record<string, any> {
  let permission: string | string[] | undefined = requestedPermission;

  if (!permission) {
    switch (resource) {
      case 'product_lead':
        permission = Permissions.PRODUCT_LEAD_VIEW;
        break;
      case 'product':
        permission = Permissions.PRODUCT_VIEW;
        break;
      case 'product_category':
        permission = Permissions.PRODUCT_CATEGORY_MANAGE;
        break;
      case 'product_campaign':
        permission = Permissions.PRODUCT_CAMPAIGN_MANAGE;
        break;
      case 'lead':
        permission = Permissions.LEAD_VIEW;
        break;
      case 'case':
        permission = Permissions.CASE_VIEW;
        break;
      case 'task':
        permission = Permissions.TASK_VIEW;
        break;
      case 'interaction':
        permission = Permissions.INTERACTION_CREATE;
        break;
      case 'report':
        permission = Permissions.REPORT_VIEW;
        break;
      case 'audit':
        permission = Permissions.AUDIT_VIEW;
        break;
      case 'schedule':
        permission = Permissions.SCHEDULE_VIEW;
        break;
      case 'visit':
        permission = Permissions.VISIT_VIEW;
        break;
      case 'checkin':
        permission = Permissions.CHECKIN_CREATE;
        break;
      case 'handover':
        permission = Permissions.CASE_VIEW;
        break;
      case 'order':
        permission = Permissions.ORDER_VIEW;
        break;
      case 'product_customer':
        permission = Permissions.CUSTOMER_VIEW;
        break;
      default:
        permission = `${resource}.view`;
    }
  }

  let scope = 'none';
  if (Array.isArray(permission)) {
    let bestLevel = 0;
    for (const p of permission) {
      const s = getEffectiveScope(user, p);
      const lvl = SCOPE_HIERARCHY[s] || 0;
      if (lvl > bestLevel) {
        bestLevel = lvl;
        scope = s;
      }
    }
  } else {
    scope = getEffectiveScope(user, permission || `${resource}.view`);
  }

  // If no permission or scope is none, match nothing
  if (!scope || scope === 'none') {
    return { id: -1 };
  }

  // Handle 'all' scope
  if (scope === 'all') {
    if (resource === 'product') {
      const canViewDrafts =
        hasPermission(user, Permissions.PRODUCT_CREATE) ||
        hasPermission(user, Permissions.PRODUCT_EDIT) ||
        hasPermission(user, Permissions.PRODUCT_APPROVE);
      return canViewDrafts ? { archivedAt: null } : { status: 'approved', archivedAt: null };
    }
    if (resource === 'product_lead') {
      return { leadType: 'product', archivedAt: null };
    }
    if (resource === 'order' || resource === 'product_customer') {
      return {};
    }
    if (resource === 'task') {
      const canViewTreatment = hasPermission(user, Permissions.LEAD_VIEW) || hasPermission(user, Permissions.CASE_VIEW);
      const canViewProduct = hasPermission(user, Permissions.PRODUCT_LEAD_VIEW);
      const isProductRole = ['product_manager', 'product_sales_executive', 'product_caller'].includes(user.roleCode);

      if ((canViewProduct && !canViewTreatment) || isProductRole) {
        return {
          OR: [
            { lead: { leadType: 'product' } },
            { cadenceKey: { startsWith: 'product' } },
            { ownerId: user.id },
          ],
          archivedAt: null,
        };
      }
      return { archivedAt: null };
    }
    return resource === 'audit' || resource === 'handover' ? {} : { archivedAt: null };
  }

  // Handle 'branch' scope
  if (scope === 'branch') {
    const branches = user.branchIds.length > 0 ? user.branchIds : [-1];
    if (resource === 'task') {
      const canViewTreatment = hasPermission(user, Permissions.LEAD_VIEW) || hasPermission(user, Permissions.CASE_VIEW);
      const canViewProduct = hasPermission(user, Permissions.PRODUCT_LEAD_VIEW);
      const isProductRole = ['product_manager', 'product_sales_executive', 'product_caller'].includes(user.roleCode);

      if ((canViewProduct && !canViewTreatment) || isProductRole) {
        return {
          OR: [
            { lead: { branchId: { in: branches }, leadType: 'product' } },
            { cadenceKey: { startsWith: 'product' } },
            { ownerId: user.id },
          ],
          archivedAt: null,
        };
      }

      return {
        OR: [
          { lead: { branchId: { in: branches } } },
          { case: { branchId: { in: branches } } },
          { owner: { userBranches: { some: { branchId: { in: branches } } } } },
        ],
        archivedAt: null,
      };
    }
    if (resource === 'interaction') {
      return {
        OR: [
          { lead: { branchId: { in: branches } } },
          { case: { branchId: { in: branches } } },
          { user: { userBranches: { some: { branchId: { in: branches } } } } },
        ],
        archivedAt: null,
      };
    }
    if (resource === 'audit') {
      return {};
    }
    if (resource === 'schedule') {
      return {
        case: { branchId: { in: branches } },
      };
    }
    if (resource === 'visit') {
      return {
        case: { branchId: { in: branches } },
      };
    }
    if (resource === 'checkin') {
      return {
        case: { branchId: { in: branches } },
      };
    }
    if (resource === 'handover') {
      return {
        case: { branchId: { in: branches } },
      };
    }
    if (resource === 'product_lead') {
      return {
        branchId: { in: branches },
        leadType: 'product',
        archivedAt: null,
      };
    }
    if (resource === 'order') {
      return {
        OR: [
          { branchId: { in: branches } },
          { lead: { branchId: { in: branches } } },
          { createdBy: { userBranches: { some: { branchId: { in: branches } } } } },
        ],
      };
    }
    if (resource === 'product_customer') {
      return {};
    }
    return {
      branchId: { in: branches },
      archivedAt: null,
    };
  }

  // Handle 'team' scope
  if (scope === 'team') {
    const teams = user.teamCodes.length > 0 ? user.teamCodes : ['__none__'];
    const branches = user.branchIds.length > 0 ? user.branchIds : [-1];

    if (resource === 'product_lead') {
      return {
        branchId: { in: branches },
        owner: {
          userTeams: {
            some: {
              team: { code: { in: teams } },
            },
          },
        },
        leadType: 'product',
        archivedAt: null,
      };
    }

    if (resource === 'lead') {
      return {
        branchId: { in: branches },
        owner: {
          userTeams: {
            some: {
              team: { code: { in: teams } },
            },
          },
        },
        archivedAt: null,
      };
    }

    if (resource === 'case') {
      return {
        branchId: { in: branches },
        team: { in: teams },
        archivedAt: null,
      };
    }

    if (resource === 'task') {
      const canViewTreatment = hasPermission(user, Permissions.LEAD_VIEW) || hasPermission(user, Permissions.CASE_VIEW);
      const canViewProduct = hasPermission(user, Permissions.PRODUCT_LEAD_VIEW);
      const isProductRole = ['product_manager', 'product_sales_executive', 'product_caller'].includes(user.roleCode);

      if ((canViewProduct && !canViewTreatment) || isProductRole) {
        return {
          owner: {
            userTeams: {
              some: {
                team: { code: { in: teams } },
              },
            },
          },
          OR: [
            { lead: { leadType: 'product' } },
            { cadenceKey: { startsWith: 'product' } },
            { ownerId: user.id },
          ],
          archivedAt: null,
        };
      }

      return {
        owner: {
          userTeams: {
            some: {
              team: { code: { in: teams } },
            },
          },
        },
        archivedAt: null,
      };
    }

    if (resource === 'interaction') {
      return {
        user: {
          userTeams: {
            some: {
              team: { code: { in: teams } },
            },
          },
        },
        archivedAt: null,
      };
    }

    if (resource === 'schedule') {
      return {
        case: {
          branchId: { in: branches },
          team: { in: teams },
        },
      };
    }

    if (resource === 'visit') {
      return {
        case: {
          branchId: { in: branches },
          team: { in: teams },
        },
      };
    }

    if (resource === 'checkin') {
      return {
        case: {
          branchId: { in: branches },
          team: { in: teams },
        },
      };
    }

    if (resource === 'handover') {
      return {
        case: {
          branchId: { in: branches },
          team: { in: teams },
        },
      };
    }

    if (resource === 'order') {
      return {
        OR: [
          { createdBy: { userTeams: { some: { team: { code: { in: teams } } } } } },
          { lead: { owner: { userTeams: { some: { team: { code: { in: teams } } } } } } },
        ],
      };
    }

    if (resource === 'product_customer') {
      return {};
    }

    return { id: -1 };
  }

  // Handle 'own' scope
  if (scope === 'own') {
    if (resource === 'product_lead') {
      return {
        ownerId: user.id,
        leadType: 'product',
        archivedAt: null,
      };
    }

    if (resource === 'product') {
      return { status: 'approved', archivedAt: null };
    }

    if (resource === 'lead') {
      return {
        ownerId: user.id,
        archivedAt: null,
      };
    }

    if (resource === 'case') {
      // Treating doctors see cases where they are the treating doctor or owner
      if (user.roleCode === 'doctor') {
        return {
          OR: [
            { ownerId: user.id },
            { treatingDoctorId: user.id },
            { dutyDoctorId: user.id },
            { specialistDoctorId: user.id },
          ],
          archivedAt: null,
        };
      }
      return {
        ownerId: user.id,
        archivedAt: null,
      };
    }

    if (resource === 'task') {
      return {
        OR: [
          { ownerId: user.id },
          { lead: { ownerId: user.id } },
          { case: { ownerId: user.id } },
        ],
        archivedAt: null,
      };
    }

    if (resource === 'interaction') {
      return {
        userId: user.id,
        archivedAt: null,
      };
    }

    if (resource === 'escalation') {
      return {
        OR: [{ raisedBy: user.id }, { assignedDoctorId: user.id }],
      };
    }

    if (resource === 'schedule') {
      if (user.roleCode === 'doctor') {
        return {
          OR: [
            { doctorId: user.id },
            { case: { OR: [{ treatingDoctorId: user.id }, { dutyDoctorId: user.id }, { specialistDoctorId: user.id }] } },
          ],
        };
      }
      return {
        OR: [{ createdBy: user.id }, { case: { ownerId: user.id } }],
      };
    }

    if (resource === 'visit') {
      if (user.roleCode === 'doctor') {
        return {
          OR: [
            { schedule: { doctorId: user.id } },
            { case: { OR: [{ treatingDoctorId: user.id }, { dutyDoctorId: user.id }, { specialistDoctorId: user.id }] } },
          ],
        };
      }
      return {
        OR: [{ markedBy: user.id }, { case: { ownerId: user.id } }],
      };
    }

    if (resource === 'checkin') {
      if (user.roleCode === 'doctor') {
        return {
          case: { OR: [{ treatingDoctorId: user.id }, { dutyDoctorId: user.id }, { specialistDoctorId: user.id }] },
        };
      }
      return {
        OR: [{ userId: user.id }, { case: { ownerId: user.id } }],
      };
    }

    if (resource === 'handover') {
      return {
        OR: [{ fromUserId: user.id }, { toUserId: user.id }, { case: { ownerId: user.id } }],
      };
    }

    if (resource === 'order') {
      return {
        OR: [{ createdById: user.id }, { lead: { ownerId: user.id } }],
      };
    }

    if (resource === 'product_customer') {
      return {};
    }

    return { id: -1 };
  }

  return { id: -1 };
}
