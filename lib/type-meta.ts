export interface TypeMeta {
  label: string;
  dot: string;
  chipBg: string;
  chipText: string;
}

const MAP: Record<string, TypeMeta> = {
  CHURCH: { label: "Church", dot: "#EF4444", chipBg: "#FEE2E2", chipText: "#B91C1C" },
  ZONE: { label: "Zone", dot: "#0891B2", chipBg: "#CFFAFE", chipText: "#0E7490" },
  BRANCH: { label: "Branch", dot: "#DB2777", chipBg: "#FCE7F3", chipText: "#BE185D" },
  LOCAL_CHURCH: { label: "Local Church", dot: "#EA580C", chipBg: "#FFEDD5", chipText: "#C2410C" },
  MC: { label: "Mega Center", dot: "#CA8A04", chipBg: "#FEF9C3", chipText: "#A16207" },
  BC: { label: "Bus Center", dot: "#7C3AED", chipBg: "#EDE9FE", chipText: "#6D28D9" },
  CELL: { label: "Cell", dot: "#2563EB", chipBg: "#DBEAFE", chipText: "#1D4ED8" },
  SHEPHERD: { label: "Shepherd", dot: "#059669", chipBg: "#D1FAE5", chipText: "#047857" },
};

export function typeMeta(type: string): TypeMeta {
  return MAP[type] ?? { label: type, dot: "#64748B", chipBg: "#F1F5F9", chipText: "#475569" };
}
