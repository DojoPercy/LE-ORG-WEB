"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { OrgUnit, UnitPeople, AuditEntry } from "@/lib/types";
import { typeMeta } from "@/lib/type-meta";

const ACTION_LABELS: Record<string, string> = {
  UNIT_CREATED: "Created",
  UNIT_MOVED: "Moved",
  UNIT_MERGED: "Merged in",
  UNIT_SPLIT: "Split",
  UNIT_ARCHIVED: "Archived",
  UNIT_RESTORED: "Restored",
  UNIT_REORDERED: "Reordered",
  MEMBER_TRANSFERRED: "Members transferred",
};

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex-1 text-center">
      <div className="text-xl font-extrabold tabular-nums">{value}</div>
      <div className="text-[11px] text-[color:var(--ink-3)] mt-0.5">{label}</div>
    </div>
  );
}

export function Inspector({
  unit,
  onChanged,
  onMerge,
  onSplit,
  onCreateChild,
  onError,
}: {
  unit: OrgUnit | null;
  onChanged: () => void;
  onMerge: (u: OrgUnit) => void;
  onSplit: (u: OrgUnit) => void;
  onCreateChild: (u: OrgUnit) => void;
  onError: (msg: string) => void;
}) {
  const [people, setPeople] = useState<UnitPeople | null>(null);
  const [audit, setAudit] = useState<AuditEntry[] | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!unit) return;
    setPeople(null);
    setAudit(null);
    setRenaming(false);
    setName(unit.name);
    try {
      const [p, a] = await Promise.all([api.getPeople(unit.id), api.getAudit(unit.id)]);
      setPeople(p);
      setAudit(a);
    } catch {
      setPeople({ leaders: [], members: [] });
      setAudit([]);
    }
  }, [unit?.id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!unit) {
    return (
      <div className="h-full grid place-items-center text-center px-8">
        <div>
          <div className="text-4xl mb-2">⧉</div>
          <p className="text-sm text-[color:var(--ink-3)]">Select a unit to inspect and manage it.</p>
        </div>
      </div>
    );
  }

  const meta = typeMeta(unit.type);
  const archived = unit.status === "ARCHIVED" || unit.isActive === false;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-[color:var(--line)]">
        <div className="flex items-center gap-2 mb-2">
          <span className="w-3 h-3 rounded-full" style={{ background: meta.dot }} />
          <span className="text-[10px] font-mono uppercase tracking-wide px-1.5 py-0.5 rounded" style={{ background: meta.chipBg, color: meta.chipText }}>
            {meta.label}
          </span>
          {archived && <span className="text-[10px] font-mono uppercase text-[color:var(--ink-3)]">archived</span>}
          <span className="ml-auto text-[11px] font-mono text-[color:var(--ink-3)]">v{unit.version ?? 0}</span>
        </div>
        {renaming ? (
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              className="flex-1 rounded-lg border border-[color:var(--line)] px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
            <button
              onClick={() => run(() => api.rename(unit.id, name.trim(), unit.version)).then(() => setRenaming(false))}
              disabled={busy || !name.trim()}
              className="rounded-lg bg-primary text-white text-xs font-semibold px-3 disabled:opacity-60"
            >
              Save
            </button>
            <button onClick={() => setRenaming(false)} className="rounded-lg border border-[color:var(--line)] text-xs px-3">
              Cancel
            </button>
          </div>
        ) : (
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            {unit.name}
            <button onClick={() => setRenaming(true)} className="text-[color:var(--ink-3)] hover:text-primary text-sm" title="Rename">
              ✎
            </button>
          </h2>
        )}
      </div>

      {/* Stats */}
      <div className="flex px-5 py-4 border-b border-[color:var(--line)]">
        <Stat value={unit.memberCount ?? 0} label="Members" />
        <div className="w-px bg-[color:var(--line)]" />
        <Stat value={unit.descendantCount ?? 0} label="Sub-units" />
        <div className="w-px bg-[color:var(--line)]" />
        <Stat value={(unit.depth ?? 0) + 1} label="Level" />
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Leaders */}
        <div className="p-5 border-b border-[color:var(--line)]">
          <div className="text-[11px] font-mono uppercase tracking-wide text-[color:var(--ink-3)] mb-2">Leadership</div>
          {people === null ? (
            <div className="text-xs text-[color:var(--ink-3)]">Loading…</div>
          ) : people.leaders.length === 0 ? (
            <div className="text-xs text-amber-600">⚠ No leader assigned</div>
          ) : (
            people.leaders.slice(0, 10).map((l) => (
              <div key={`${l.id}-${l.role}-${l.unitId}`} className="flex items-center gap-2 py-1">
                <div className="w-7 h-7 rounded-full bg-primary/10 grid place-items-center text-[10px] font-bold text-primary">
                  {l.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{l.name}</div>
                  <div className="text-[11px] text-[color:var(--ink-3)] truncate">{l.role} · {l.unitName}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Audit */}
        <div className="p-5">
          <div className="text-[11px] font-mono uppercase tracking-wide text-[color:var(--ink-3)] mb-2">Change history</div>
          {audit === null ? (
            <div className="text-xs text-[color:var(--ink-3)]">Loading…</div>
          ) : audit.length === 0 ? (
            <div className="text-xs text-[color:var(--ink-3)]">No changes recorded.</div>
          ) : (
            <ol className="relative border-l border-[color:var(--line)] pl-4 space-y-2">
              {audit.slice(0, 20).map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[21px] top-1 w-2 h-2 rounded-full bg-primary" />
                  <div className="text-sm font-medium">{ACTION_LABELS[a.action] ?? a.action}</div>
                  <div className="text-[11px] text-[color:var(--ink-3)] tabular-nums">
                    {new Date(a.createdAt).toLocaleString()}
                    {a.affectedCount > 1 ? ` · ${a.affectedCount} affected` : ""}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-[color:var(--line)] grid grid-cols-2 gap-2">
        <button onClick={() => onCreateChild(unit)} disabled={busy || archived} className="rounded-lg border border-[color:var(--line)] text-sm font-medium py-2 hover:bg-[color:var(--surface-2)] disabled:opacity-50">
          ＋ Add child
        </button>
        <button onClick={() => onSplit(unit)} disabled={busy || archived} className="rounded-lg border border-[color:var(--line)] text-sm font-medium py-2 hover:bg-[color:var(--surface-2)] disabled:opacity-50">
          ⤨ Split
        </button>
        <button onClick={() => onMerge(unit)} disabled={busy || archived} className="rounded-lg border border-[color:var(--line)] text-sm font-medium py-2 hover:bg-[color:var(--surface-2)] disabled:opacity-50">
          ⤪ Merge into…
        </button>
        <button onClick={() => run(() => api.clone(unit.id, { withMembers: false }))} disabled={busy || archived} className="rounded-lg border border-[color:var(--line)] text-sm font-medium py-2 hover:bg-[color:var(--surface-2)] disabled:opacity-50">
          ⧉ Clone
        </button>
        <button
          onClick={() =>
            run(() => (archived ? api.restore(unit.id) : api.archive(unit.id)))
          }
          disabled={busy}
          className={`col-span-2 rounded-lg text-sm font-semibold py-2 ${archived ? "bg-green-600 text-white" : "border border-red-200 text-red-600 hover:bg-red-50"}`}
        >
          {archived ? "Restore unit" : "Archive unit"}
        </button>
      </div>
    </div>
  );
}
