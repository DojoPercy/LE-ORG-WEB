"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { OrgUnit, UnitPeople } from "@/lib/types";
import { childrenOf } from "@/lib/tree";
import { typeMeta } from "@/lib/type-meta";

function Shell({ title, subtitle, onClose, children, footer }: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-[color:var(--surface)] rounded-2xl shadow-2xl border border-[color:var(--line)] max-h-[85vh] flex flex-col">
        <div className="p-5 border-b border-[color:var(--line)]">
          <h3 className="text-lg font-bold tracking-tight">{title}</h3>
          {subtitle && <p className="text-sm text-[color:var(--ink-2)] mt-0.5">{subtitle}</p>}
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        <div className="p-4 border-t border-[color:var(--line)] flex gap-2 justify-end">{footer}</div>
      </div>
    </div>
  );
}

const btnGhost = "rounded-full border border-[color:var(--line)] text-sm font-semibold px-4 py-2 hover:bg-[color:var(--surface-2)]";
const btnPrimary = "rounded-full bg-primary text-white text-sm font-semibold px-4 py-2 disabled:opacity-60";

// ── Create child ─────────────────────────────────────────────
export function CreateChildDialog({ parent, onClose, onDone, onError }: {
  parent: OrgUnit;
  onClose: () => void;
  onDone: () => void;
  onError: (m: string) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.create({ name: name.trim(), type: type.trim().toUpperCase(), parentId: parent.id });
      onDone();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell
      title="Add child unit"
      subtitle={`New unit under ${parent.name}`}
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy || !name.trim() || !type.trim()} onClick={submit}>Create</button>
        </>
      }
    >
      <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">Name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} autoFocus className="w-full rounded-xl border border-[color:var(--line)] px-3.5 py-2.5 text-sm mb-4 outline-none focus:border-primary-500" placeholder="e.g. Perfect Cell 3" />
      <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">Type key</label>
      <input value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-xl border border-[color:var(--line)] px-3.5 py-2.5 text-sm outline-none focus:border-primary-500 font-mono" placeholder="e.g. CELL" />
      <p className="text-[11px] text-[color:var(--ink-3)] mt-2">Placement is validated against the unit-type registry on the server.</p>
    </Shell>
  );
}

// ── Merge ────────────────────────────────────────────────────
export function MergeDialog({ source, units, onClose, onDone, onError }: {
  source: OrgUnit;
  units: OrgUnit[];
  onClose: () => void;
  onDone: () => void;
  onError: (m: string) => void;
}) {
  const [q, setQ] = useState("");
  const [targetId, setTargetId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const candidates = useMemo(
    () =>
      units.filter(
        (u) =>
          u.id !== source.id &&
          u.isActive !== false &&
          !(u.ancestors ?? []).includes(source.id) && // not a descendant of source
          (u.name.toLowerCase().includes(q.toLowerCase()) || u.type.toLowerCase().includes(q.toLowerCase())),
      ),
    [units, source, q],
  );

  const submit = async () => {
    if (!targetId) return;
    setBusy(true);
    try {
      await api.merge(source.id, targetId);
      onDone();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Merge failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell
      title={`Merge “${source.name}”`}
      subtitle="Its children, members and leaders move to the target; the source is tombstoned. This is audited."
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy || !targetId} onClick={submit}>
            Merge into selected
          </button>
        </>
      }
    >
      <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Search target unit…" className="w-full rounded-xl border border-[color:var(--line)] px-3.5 py-2.5 text-sm mb-3 outline-none focus:border-primary-500" />
      <div className="max-h-64 overflow-y-auto -mx-1">
        {candidates.slice(0, 50).map((u) => {
          const meta = typeMeta(u.type);
          return (
            <button
              key={u.id}
              onClick={() => setTargetId(u.id)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left ${targetId === u.id ? "bg-primary/10" : "hover:bg-[color:var(--surface-2)]"}`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: meta.dot }} />
              <span className="text-sm font-medium">{u.name}</span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded" style={{ background: meta.chipBg, color: meta.chipText }}>{meta.label}</span>
              <span className="ml-auto text-xs text-[color:var(--ink-3)] tabular-nums">{u.memberCount ?? 0}👤</span>
            </button>
          );
        })}
        {candidates.length === 0 && <div className="text-sm text-[color:var(--ink-3)] py-6 text-center">No eligible target units.</div>}
      </div>
    </Shell>
  );
}

// ── Split ────────────────────────────────────────────────────
export function SplitDialog({ source, units, onClose, onDone, onError }: {
  source: OrgUnit;
  units: OrgUnit[];
  onClose: () => void;
  onDone: () => void;
  onError: (m: string) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState(source.type);
  const [people, setPeople] = useState<UnitPeople | null>(null);
  const [selMembers, setSelMembers] = useState<Set<string>>(new Set());
  const [selChildren, setSelChildren] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const children = useMemo(() => childrenOf(units, source.id), [units, source.id]);

  useEffect(() => {
    api.getPeople(source.id).then(setPeople).catch(() => setPeople({ leaders: [], members: [] }));
  }, [source.id]);

  const toggle = (set: Set<string>, id: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    next.has(id) ? next.delete(id) : next.add(id);
    setter(next);
  };

  const directMembers = (people?.members ?? []).filter((m) => m.unitId === source.id);

  const submit = async () => {
    setBusy(true);
    try {
      await api.split(source.id, {
        name: name.trim(),
        type: type.trim().toUpperCase(),
        memberIds: [...selMembers],
        childUnitIds: [...selChildren],
      });
      onDone();
    } catch (e) {
      onError(e instanceof Error ? e.message : "Split failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell
      title={`Split “${source.name}”`}
      subtitle="Move selected members and child units into a new sibling unit. Unselected items stay put."
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy || !name.trim()} onClick={submit}>Create &amp; move</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">New unit name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus className="w-full rounded-xl border border-[color:var(--line)] px-3 py-2 text-sm outline-none focus:border-primary-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-[color:var(--ink-2)] mb-1.5">Type key</label>
          <input value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-xl border border-[color:var(--line)] px-3 py-2 text-sm outline-none focus:border-primary-500 font-mono" />
        </div>
      </div>

      {children.length > 0 && (
        <div className="mb-4">
          <div className="text-[11px] font-mono uppercase text-[color:var(--ink-3)] mb-1.5">Child units ({selChildren.size} selected)</div>
          {children.map((c) => (
            <label key={c.id} className="flex items-center gap-2 py-1 cursor-pointer">
              <input type="checkbox" checked={selChildren.has(c.id)} onChange={() => toggle(selChildren, c.id, setSelChildren)} />
              <span className="text-sm">{c.name}</span>
            </label>
          ))}
        </div>
      )}

      <div>
        <div className="text-[11px] font-mono uppercase text-[color:var(--ink-3)] mb-1.5">Members ({selMembers.size} selected)</div>
        {people === null ? (
          <div className="text-xs text-[color:var(--ink-3)]">Loading…</div>
        ) : directMembers.length === 0 ? (
          <div className="text-xs text-[color:var(--ink-3)]">No direct members.</div>
        ) : (
          <div className="max-h-40 overflow-y-auto">
            {directMembers.map((m) => (
              <label key={m.id} className="flex items-center gap-2 py-1 cursor-pointer">
                <input type="checkbox" checked={selMembers.has(m.id)} onChange={() => toggle(selMembers, m.id, setSelMembers)} />
                <span className="text-sm">{m.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
