import type { OrgUnit, UnitPeople, AuditEntry, UnitType } from "./types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://churchappurl-production.up.railway.app";

const TOKEN_KEY = "orgos_admin_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

/** Raised on optimistic-concurrency conflicts (HTTP 409). */
export class ConflictError extends Error {}
export class AuthError extends Error {}

async function request<T>(
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message =
      (data && (data.message || data.error)) || `Request failed: ${res.status}`;
    const msg = Array.isArray(message) ? message.join(", ") : message;
    if (res.status === 401) throw new AuthError(msg);
    if (res.status === 409) throw new ConflictError(msg);
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    const res = await request<{ token: string }>("/users/login", {
      method: "POST",
      body: { Email: email, Password: password },
    });
    setToken(res.token);
    return res;
  },

  // Reads
  listUnits: () => request<OrgUnit[]>("/organizational-units"),
  getNode: (id: string) => request<OrgUnit>(`/organizational-units/${id}`),
  getPeople: (id: string) => request<UnitPeople>(`/organizational-units/${id}/members-leaders`),
  getAudit: (id: string) => request<AuditEntry[]>(`/organizational-units/${id}/audit`),
  listTypes: () => request<UnitType[]>("/organizational-units/types").catch(() => [] as UnitType[]),

  // Structural mutations
  create: (body: { name: string; type: string; parentId?: string | null }) =>
    request<OrgUnit>("/organizational-units", { method: "POST", body }),
  rename: (id: string, name: string, version?: number) =>
    request<OrgUnit>(`/organizational-units/${id}`, { method: "PATCH", body: { name, version } }),
  move: (id: string, newParentId: string | null, expectedVersion?: number) =>
    request<OrgUnit>(`/organizational-units/${id}/move`, { method: "POST", body: { newParentId, expectedVersion } }),
  reorder: (id: string, orderedChildIds: string[]) =>
    request<OrgUnit[]>(`/organizational-units/${id}/reorder`, { method: "POST", body: { orderedChildIds } }),
  archive: (id: string) => request<OrgUnit>(`/organizational-units/${id}/archive`, { method: "POST", body: {} }),
  restore: (id: string) => request<OrgUnit>(`/organizational-units/${id}/restore`, { method: "POST", body: {} }),
  clone: (id: string, body: { newParentId?: string | null; withMembers?: boolean }) =>
    request<OrgUnit>(`/organizational-units/${id}/clone`, { method: "POST", body }),
  merge: (sourceId: string, targetId: string) =>
    request<OrgUnit>(`/organizational-units/${sourceId}/merge`, { method: "POST", body: { targetId } }),
  split: (
    sourceId: string,
    body: { name: string; type?: string; memberIds?: string[]; leaderIds?: string[]; childUnitIds?: string[] },
  ) => request<OrgUnit>(`/organizational-units/${sourceId}/split`, { method: "POST", body }),
  transferMembers: (userIds: string[], toUnitId: string, fromUnitId?: string) =>
    request<{ transferred: number }>("/organizational-units/members/transfer", {
      method: "POST",
      body: { userIds, toUnitId, fromUnitId },
    }),
};

export { BASE_URL };
