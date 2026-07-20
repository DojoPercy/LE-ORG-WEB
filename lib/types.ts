export interface OrgUnit {
  id: string;
  name: string;
  type: string;
  description?: string | null;
  parentId?: string | null;
  ancestors?: string[];
  depth?: number;
  order?: number;
  status?: string;
  isActive?: boolean;
  memberCount?: number;
  descendantCount?: number;
  version?: number;
  leaderships?: { role: string; user?: { firstName: string; lastName: string } }[];
  _count?: { memberships?: number; children?: number; leaderships?: number };
}

export interface UnitPeople {
  leaders: {
    id: string;
    name: string;
    email?: string;
    role: string;
    unitId: string;
    unitName: string;
    unitType: string;
  }[];
  members: {
    id: string;
    name: string;
    email?: string;
    unitId: string;
    unitName: string;
    unitType: string;
  }[];
}

export interface AuditEntry {
  id: string;
  action: string;
  unitId: string;
  actorId?: string | null;
  correlationId: string;
  affectedCount: number;
  before?: unknown;
  after?: unknown;
  createdAt: string;
}

export interface UnitType {
  id: string;
  key: string;
  label: string;
  rank: number;
  allowedParentKeys: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}
