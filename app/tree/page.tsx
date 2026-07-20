"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, clearToken, AuthError, ConflictError } from "@/lib/api";
import type { OrgUnit } from "@/lib/types";
import { OrgTree } from "@/components/OrgTree";
import { Inspector } from "@/components/Inspector";
import { CreateChildDialog, MergeDialog, SplitDialog } from "@/components/Dialogs";

type Dialog =
  | { kind: "merge"; unit: OrgUnit }
  | { kind: "split"; unit: OrgUnit }
  | { kind: "create"; unit: OrgUnit }
  | null;

export default function TreePage() {
  const router = useRouter();
  const [units, setUnits] = useState<OrgUnit[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);

  const notify = (kind: "ok" | "err", msg: string) => {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const signOut = useCallback(() => {
    clearToken();
    router.replace("/login");
  }, [router]);

  const load = useCallback(async () => {
    try {
      const data = await api.listUnits();
      setUnits(data);
      setExpanded((prev) =>
        prev.size > 0 ? prev : new Set(data.filter((u) => (u.depth ?? 0) <= 1).map((u) => u.id)),
      );
    } catch (e) {
      if (e instanceof AuthError) return signOut();
      notify("err", e instanceof Error ? e.message : "Failed to load units");
    } finally {
      setLoading(false);
    }
  }, [signOut]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    load();
  }, [load, router]);

  const selected = useMemo(() => units.find((u) => u.id === selectedId) ?? null, [units, selectedId]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const onMove = async (dragId: string, targetId: string | null) => {
    const dragged = units.find((u) => u.id === dragId);
    try {
      await api.move(dragId, targetId, dragged?.version);
      notify("ok", "Unit moved");
      await load();
    } catch (e) {
      if (e instanceof AuthError) return signOut();
      if (e instanceof ConflictError) {
        notify("err", "Someone else changed this unit — reloaded latest.");
        await load();
        return;
      }
      notify("err", e instanceof Error ? e.message : "Move failed");
    }
  };

  const afterChange = async () => {
    setDialog(null);
    await load();
    notify("ok", "Done");
  };

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <header className="h-14 shrink-0 border-b border-[color:var(--line)] bg-[color:var(--surface)] flex items-center px-4 gap-3">
        <div className="h-6 w-6 rounded-md bg-primary" />
        <span className="font-mono text-xs tracking-widest uppercase text-[color:var(--ink-3)]">OrgOS Console</span>
        <div className="ml-4 flex-1 max-w-md">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search units…"
            className="w-full rounded-full border border-[color:var(--line)] px-4 py-1.5 text-sm outline-none focus:border-primary-500"
          />
        </div>
        <button onClick={() => setExpanded(new Set(units.map((u) => u.id)))} className="text-sm text-[color:var(--ink-2)] hover:text-primary px-2">Expand all</button>
        <button onClick={() => setExpanded(new Set())} className="text-sm text-[color:var(--ink-2)] hover:text-primary px-2">Collapse</button>
        <button onClick={signOut} className="text-sm text-[color:var(--ink-2)] hover:text-red-600 px-2">Sign out</button>
      </header>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        {/* Tree */}
        <main className="flex-1 overflow-y-auto py-3 border-r border-[color:var(--line)]">
          {loading ? (
            <div className="grid place-items-center h-full text-[color:var(--ink-3)] text-sm">Loading hierarchy…</div>
          ) : (
            <OrgTree
              units={units}
              expanded={expanded}
              selectedId={selectedId}
              query={query}
              onToggle={toggle}
              onSelect={setSelectedId}
              onMove={onMove}
            />
          )}
        </main>

        {/* Inspector */}
        <aside className="w-[380px] shrink-0 bg-[color:var(--surface)] overflow-hidden">
          <Inspector
            unit={selected}
            onChanged={afterChange}
            onMerge={(u) => setDialog({ kind: "merge", unit: u })}
            onSplit={(u) => setDialog({ kind: "split", unit: u })}
            onCreateChild={(u) => setDialog({ kind: "create", unit: u })}
            onError={(m) => notify("err", m)}
          />
        </aside>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] rounded-full px-4 py-2 text-sm font-medium shadow-lg ${
            toast.kind === "ok" ? "bg-primary text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Dialogs */}
      {dialog?.kind === "create" && (
        <CreateChildDialog parent={dialog.unit} onClose={() => setDialog(null)} onDone={afterChange} onError={(m) => notify("err", m)} />
      )}
      {dialog?.kind === "merge" && (
        <MergeDialog source={dialog.unit} units={units} onClose={() => setDialog(null)} onDone={afterChange} onError={(m) => notify("err", m)} />
      )}
      {dialog?.kind === "split" && (
        <SplitDialog source={dialog.unit} units={units} onClose={() => setDialog(null)} onDone={afterChange} onError={(m) => notify("err", m)} />
      )}
    </div>
  );
}
