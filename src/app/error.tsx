"use client";

import { useEffect } from "react";
import { LogoMark } from "@/components/brand/Logo";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production this would go to an observability sink.
    console.error("[app] boundary:", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span aria-hidden="true" className="text-4xl text-warn">
        <LogoMark size={64} variant="penuh" title="" />
      </span>
      <h1 className="mt-2 text-2xl font-extrabold text-deep">Ada kendala teknis</h1>
      <p className="mt-1 max-w-md text-[13px] text-muted">
        Sistem gagal memuat bagian ini. Data Anda tidak hilang. Silakan coba lagi; bila
        berulang, laporkan dengan kode di bawah.
      </p>
      {error.digest ? (
        <p className="mt-2 rounded-lg bg-cream px-3 py-1 font-mono text-[11px] text-muted">
          Kode: {error.digest}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="nf-btn-primary">
          Coba lagi
        </button>
        <Link href="/" className="nf-btn-ghost">
          Beranda
        </Link>
      </div>
    </div>
  );
}
