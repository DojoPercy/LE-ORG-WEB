"use client";

import { useState } from "react";
import type { OrgUnit } from "@/lib/types";
import { flatten, isValidDrop, matches } from "@/lib/tree";
import { typeMeta } from "@/lib/type-meta";

export function OrgTree({
  units,
  expanded,
  selectedId,
  query,
  onToggle,
  onSelect,
  onMove,
}: {
  units: OrgUnit[];
  expanded: Set<string>;
  selectedId: string | null;
  query: string;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onMove: (dragId: string, targetId: string | null) => void;
}) {
  const rows = flatten(units, expanded, query);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [overValid, setOverValid] = useState(false);

  const endDrag = () => {
    setDragId(null);
    setOverId(null);
    setOverValid(false);
  };

  return (
    <div className="select-none">
      {/* Drop-to-root zone */}
      <div
        onDragOver={(e) => {
          if (!dragId) return;
          const ok = isValidDrop(units, dragId, null);
          e.preventDefault();
          setOverId("__root__");
          setOverValid(ok);
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (dragId && isValidDrop(units, dragId, null)) onMove(dragId, null);
          endDrag();
        }}
        className={`mx-2 mb-1 rounded-lg px-3 py-1.5 text-[11px] font-mono uppercase tracking-wide text-[color:var(--ink-3)] ${
          overId === "__root__" ? (overValid ? "drop-target" : "drop-invalid") : ""
        }`}
      >
        Root · drop here to make a top-level unit
      </div>

      {rows.map((row) => {
        const { unit, depth, hasChildren, expanded: isOpen } = row;
        const meta = typeMeta(unit.type);
        const archived = unit.status === "ARCHIVED" || unit.isActive === false;
        const isOver = overId === unit.id;
        const selected = selectedId === unit.id;
        const highlighted = query && matches(unit, query);

        return (
          <div
            key={unit.id}
            draggable
            onDragStart={(e) => {
              setDragId(unit.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={endDrag}
            onDragOver={(e) => {
              if (!dragId || dragId === unit.id) return;
              const ok = isValidDrop(units, dragId, unit.id);
              e.preventDefault();
              setOverId(unit.id);
              setOverValid(ok);
            }}
            onDragLeave={() => {
              if (overId === unit.id) setOverId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId && isValidDrop(units, dragId, unit.id)) onMove(dragId, unit.id);
              endDrag();
            }}
            onClick={() => onSelect(unit.id)}
            className={`group flex items-center gap-2 pr-3 py-1.5 cursor-pointer rounded-lg mx-1 ${
              dragId === unit.id ? "dragging" : ""
            } ${
              isOver ? (overValid ? "drop-target" : "drop-invalid") : selected ? "bg-primary/10" : "hover:bg-[color:var(--surface-2)]"
            } ${highlighted && !selected && !isOver ? "bg-amber-50" : ""}`}
            style={{ paddingLeft: 8 + depth * 20 }}
          >
            {/* expand / collapse */}
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggle(unit.id);
                }}
                className="w-5 h-5 grid place-items-center text-[color:var(--ink-3)] hover:text-[color:var(--ink)]"
                aria-label={isOpen ? "Collapse" : "Expand"}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" style={{ transform: isOpen ? "rotate(90deg)" : "none", transition: "transform .12s" }}>
                  <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ) : (
              <span className="w-5 h-5 grid place-items-center">
                <span className="w-1 h-1 rounded-full bg-[color:var(--line)]" />
              </span>
            )}

            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: archived ? "#CBD5E1" : meta.dot }} />

            <span className={`text-sm font-medium truncate ${archived ? "text-[color:var(--ink-3)] line-through" : ""}`}>
              {unit.name}
            </span>
            <span
              className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0"
              style={{ background: meta.chipBg, color: meta.chipText }}
            >
              {meta.label}
            </span>
            {archived && (
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[color:var(--surface-2)] text-[color:var(--ink-3)]">
                archived
              </span>
            )}

            <span className="ml-auto flex items-center gap-3 text-[color:var(--ink-3)] text-xs font-mono tabular-nums shrink-0">
              <span title="Members">{unit.memberCount ?? 0}👤</span>
              {(unit.descendantCount ?? 0) > 0 && <span title="Sub-units">{unit.descendantCount}⧉</span>}
            </span>
          </div>
        );
      })}

      {rows.length === 0 && (
        <div className="text-center py-16 text-[color:var(--ink-3)] text-sm">
          {query ? "No units match your search." : "No units in your scope."}
        </div>
      )}
    </div>
  );
}
