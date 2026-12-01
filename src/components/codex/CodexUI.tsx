import Link from "next/link";
import type { ReactNode } from "react";

/** Small, reusable primitives for the codex surfaces. Server-safe. */

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-extrabold tracking-[0.18em] text-leaf uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-balance text-xl font-extrabold text-deep md:text-2xl">{title}</h2>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

const TIER_STYLE: Record<number, string> = {
  1: "bg-ok-soft text-ok",
  2: "bg-info-soft text-info",
  3: "bg-warn-soft text-warn",
  4: "bg-line/60 text-muted",
  5: "bg-danger-soft text-danger",
};

export function TierBadge({ tier, label }: { tier: number; label?: string }) {
  return (
    <span
      className={`nf-badge ${TIER_STYLE[tier] ?? TIER_STYLE[4]}`}
      title={label ?? `Tier bukti ${tier}`}
    >
      Tier {tier}
    </span>
  );
}

export function ConservationBadge({ code }: { code: string }) {
  const style =
    code === "VU" || code === "EN" || code === "CR"
      ? "bg-danger-soft text-danger"
      : code === "NT" || code === "DD"
        ? "bg-warn-soft text-warn"
        : "bg-ok-soft text-ok";
  const label: Record<string, string> = {
    LC: "Risiko rendah",
    NT: "Hampir terancam",
    VU: "Rentan",
    EN: "Terancam",
    CR: "Kritis",
    DD: "Data kurang",
    NE: "Belum dinilai",
  };
  return (
    <span className={`nf-badge ${style}`} title={`Status IUCN: ${code}`}>
      IUCN {code} · {label[code] ?? code}
    </span>
  );
}

export function VerdictPill({ verdict }: { verdict: string }) {
  const map: Record<string, { cls: string; text: string }> = {
    CLEARED: { cls: "bg-ok-soft text-ok border-ok/30", text: "Lolos" },
    CAUTION: { cls: "bg-warn-soft text-warn border-warn/30", text: "Perlu perhatian" },
    BLOCKED: { cls: "bg-danger-soft text-danger border-danger/30", text: "Diblokir" },
  };
  const v = map[verdict] ?? map.CAUTION ?? { cls: "bg-warn-soft text-warn border-warn/30", text: "Perlu perhatian" };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-extrabold ${v.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {v.text}
    </span>
  );
}

export function StatTile({
  value,
  label,
  hint,
  href,
}: {
  value: string | number;
  label: string;
  hint?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="font-mono text-2xl font-extrabold tabular-nums text-deep md:text-[1.7rem]">
        {value}
      </p>
      <p className="mt-0.5 text-[11px] font-bold tracking-wide text-muted uppercase">{label}</p>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted/80">{hint}</p> : null}
    </>
  );
  const cls =
    "rounded-card border border-line/80 bg-white p-3.5 text-left transition hover:border-leaf/40 hover:shadow-card";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function DataSourceNote({ source }: { source: "live" | "mirror" }) {
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-muted">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${source === "live" ? "bg-ok" : "bg-warn"}`}
      />
      {source === "live"
        ? "Tersinkron dengan basis data Supabase (baca-saja, RLS aktif)."
        : "Mode cermin luring — korpus lokal identik dengan basis data."}
    </p>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-3 text-[0.95rem] leading-relaxed text-ink/90 [&_a]:font-semibold [&_a]:text-leaf [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-bold [&_strong]:text-deep">
      {children}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-white/60 p-8 text-center">
      <p className="text-sm font-bold text-deep">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-sm text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
