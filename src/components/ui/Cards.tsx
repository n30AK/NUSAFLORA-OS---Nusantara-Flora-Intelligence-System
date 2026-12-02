import Link from "next/link";
import type { ReactNode } from "react";

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-balance text-lg font-extrabold text-deep">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="shrink-0 rounded-pill px-2 py-1 text-[13px] font-bold text-leaf hover:bg-ok-soft"
        >
          {action.label} →
        </Link>
      ) : null}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "danger" | "ok" | "gold";
}) {
  const toneClass = {
    neutral: "border-line bg-white",
    danger: "border-danger/30 bg-danger-soft",
    ok: "border-ok/30 bg-ok-soft",
    gold: "border-gold/50 bg-[#FBF7EC]",
  }[tone];
  return (
    <div className={`rounded-card border p-3 ${toneClass}`}>
      <p className="text-[11px] font-bold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-deep">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({
  emoji,
  title,
  body,
  children,
}: {
  emoji: string;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="nf-card flex flex-col items-center gap-2 py-8 text-center">
      <span aria-hidden="true" className="text-3xl">
        {emoji}
      </span>
      <h3 className="font-extrabold text-deep">{title}</h3>
      <p className="max-w-sm text-[13px] text-muted">{body}</p>
      {children}
    </div>
  );
}

export function DevSourceNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
      <span aria-hidden="true">ⓘ</span>
      <span>{children}</span>
    </p>
  );
}
