import type { RiskLevel } from "@/lib/domain/types";

export type RiskContext = "interaksi" | "toksikologi";

const STYLE: Record<
  RiskLevel,
  { bg: string; text: string; dot: string; interaksi: string; toksikologi: string }
> = {
  MERAH: {
    bg: "bg-danger-soft",
    text: "text-red-800",
    dot: "bg-danger",
    interaksi: "MERAH · Bahaya",
    toksikologi: "MERAH · Beracun",
  },
  KUNING: {
    bg: "bg-warn-soft",
    text: "text-amber-900",
    dot: "bg-warn",
    interaksi: "KUNING · Hati-hati",
    toksikologi: "KUNING · Waspada",
  },
  HIJAU: {
    bg: "bg-ok-soft",
    text: "text-green-800",
    dot: "bg-ok",
    interaksi: "HIJAU · Aman",
    toksikologi: "HIJAU · Risiko rendah",
  },
  TIDAK_DIKETAHUI: {
    bg: "bg-line/60",
    text: "text-ink",
    dot: "bg-muted",
    interaksi: "Data belum cukup",
    toksikologi: "Data belum cukup",
  },
};

/**
 * Risk is always conveyed by text *and* colour (WCAG 1.4.1), never colour alone.
 * `context` keeps the wording honest: a low-toxicity plant says "risiko rendah",
 * not "aman" — absence of toxicity data is not proof of safety.
 */
export function RiskBadge({
  level,
  context = "interaksi",
  className = "",
}: {
  level: RiskLevel;
  context?: RiskContext;
  className?: string;
}) {
  const s = STYLE[level];
  const label = s[context];
  return (
    <span
      className={`nf-badge ${s.bg} ${s.text} ${className}`}
      role="status"
      aria-label={`Tingkat ${context === "toksikologi" ? "toksisitas" : "risiko"}: ${label}`}
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s.dot}`} />
      {label}
    </span>
  );
}
