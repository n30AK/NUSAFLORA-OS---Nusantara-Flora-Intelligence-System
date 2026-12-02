import Link from "next/link";

/** Deep-links into the interactive scan/checker with this species preselected. */
export function ScanCta({ speciesId }: { speciesId: string }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Link href={`/interaksi?species=${speciesId}`} className="nf-btn-danger flex-1 text-sm">
        🔴 Cek interaksi obat saya
      </Link>
      <Link href={`/scan?species=${speciesId}`} className="nf-btn-ghost flex-1 text-sm">
        Buka di Herba-Scan
      </Link>
    </div>
  );
}
