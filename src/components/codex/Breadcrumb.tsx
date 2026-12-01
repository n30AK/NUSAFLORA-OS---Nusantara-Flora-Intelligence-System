import Link from "next/link";

export interface Crumb {
  readonly href?: string;
  readonly label: string;
}

/**
 * Breadcrumb with an explicit back control.
 *
 * Every module in the app opens with one of these, so a reader who arrived
 * from a search result (or from a QR code on a certificate) can always get
 * back to the section index without using the browser button.
 *
 * Accessibility notes:
 *  - <nav aria-label="Remah roti"> so screen readers can list breadcrumbs.
 *  - The last item is text, not a link, and carries aria-current="page".
 *  - The back button is a plain link to the parent index, not history.back(),
 *    because history.back() breaks when the page was opened directly.
 */
export function Breadcrumb({ items, backLabel }: { items: readonly Crumb[]; backLabel?: string }) {
  const parent = [...items].reverse().find((c) => c.href);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <nav aria-label="Remah roti">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          {items.map((c, i) => {
            const last = i === items.length - 1;
            return (
              <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-line">
                    /
                  </span>
                ) : null}
                {c.href && !last ? (
                  <Link href={c.href} className="font-semibold transition hover:text-leaf">
                    {c.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={last ? "font-semibold text-ink" : undefined}
                  >
                    {c.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {parent?.href ? (
        <Link
          href={parent.href}
          className="ml-auto inline-flex items-center gap-1 rounded-pill border border-line bg-white px-2.5 py-1 text-[11px] font-bold text-deep transition hover:border-leaf/50 hover:bg-cream"
        >
          <span aria-hidden="true">←</span>
          {backLabel ?? `Kembali ke ${parent.label}`}
        </Link>
      ) : null}
    </div>
  );
}
