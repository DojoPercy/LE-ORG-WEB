import type { OrgUnit } from "./types";

export interface TreeRow {
  unit: OrgUnit;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

const ROOT = "__root__";

export function buildChildrenMap(units: OrgUnit[]): Map<string, OrgUnit[]> {
  const ids = new Set(units.map((u) => u.id));
  const map = new Map<string, OrgUnit[]>();
  for (const u of units) {
    const key = u.parentId && ids.has(u.parentId) ? u.parentId : ROOT;
    (map.get(key) ?? map.set(key, []).get(key)!).push(u);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
  }
  return map;
}

export function flatten(units: OrgUnit[], expanded: Set<string>, query = ""): TreeRow[] {
  const childrenMap = buildChildrenMap(units);
  const roots = childrenMap.get(ROOT) ?? [];
  const q = query.trim().toLowerCase();

  let showSet: Set<string> | null = null;
  if (q) {
    const idSet = new Set(units.map((u) => u.id));
    showSet = new Set<string>();
    for (const u of units) {
      if (u.name.toLowerCase().includes(q) || u.type.toLowerCase().includes(q)) {
        showSet.add(u.id);
        for (const a of u.ancestors ?? []) if (idSet.has(a)) showSet.add(a);
      }
    }
  }

  const rows: TreeRow[] = [];
  const walk = (unit: OrgUnit, depth: number) => {
    if (showSet && !showSet.has(unit.id)) return;
    const kids = childrenMap.get(unit.id) ?? [];
    const isExpanded = q ? true : expanded.has(unit.id);
    rows.push({ unit, depth, hasChildren: kids.length > 0, expanded: isExpanded });
    if (kids.length > 0 && isExpanded) for (const k of kids) walk(k, depth + 1);
  };
  for (const r of roots) walk(r, 0);
  return rows;
}

/** True if `id` matches `query` by name or type. */
export function matches(unit: OrgUnit, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return unit.name.toLowerCase().includes(q) || unit.type.toLowerCase().includes(q);
}

/**
 * Can `dragId` be dropped onto `targetId` (making target the new parent)?
 * Mirrors the server invariants so the UI refuses invalid drops before the call:
 * not onto itself, not into its own descendant, and not a no-op onto the current parent.
 */
export function isValidDrop(units: OrgUnit[], dragId: string, targetId: string | null): boolean {
  if (dragId === targetId) return false;
  const byId = new Map(units.map((u) => [u.id, u]));
  const drag = byId.get(dragId);
  if (!drag) return false;
  if ((drag.parentId ?? null) === (targetId ?? null)) return false; // no-op
  if (targetId) {
    const target = byId.get(targetId);
    if (!target) return false;
    // target must not be the drag node's descendant
    if ((target.ancestors ?? []).includes(dragId)) return false;
    if (!target.isActive) return false; // cannot nest under archived
  }
  return true;
}

export function breadcrumb(units: OrgUnit[], unitId: string): OrgUnit[] {
  const byId = new Map(units.map((u) => [u.id, u]));
  const unit = byId.get(unitId);
  if (!unit) return [];
  const chain = (unit.ancestors ?? []).map((a) => byId.get(a)).filter((u): u is OrgUnit => !!u);
  return [...chain, unit];
}

export function childrenOf(units: OrgUnit[], parentId: string): OrgUnit[] {
  return units
    .filter((u) => u.parentId === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
}
