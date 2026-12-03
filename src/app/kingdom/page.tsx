import Link from "next/link";
import type { Metadata } from "next";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import {
  countByKingdom,
  listPublished,
  searchSpecies,
} from "@/lib/services/species-service";
import { Icon, type IconName } from "@/components/brand/Icon";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { FotoFloraGambar } from "@/components/codex/FotoFlora";

export const metadata: Metadata = {
  title: "7 Kingdom Nusantara",
  description:
    "Jelajahi tujuh kingdom flora Nusantara beserta modul dan contoh spesiesnya.",
};

export default function KingdomIndexPage() {
  const counts = countByKingdom();

  /*
   * Satu spesies berfoto per kingdom, dipakai sebagai wakil visual. Dipilih
   * yang pertama terbit — bukan yang paling fotogenik — supaya pilihannya
   * dapat diprediksi dan tidak terasa seperti kurasi selera.
   */
  const perwakilan = Object.fromEntries(
    KINGDOMS.map((k) => [k.id, searchSpecies("", { kingdom: k.id })[0]]),
  ) as Partial<
    Record<keyof typeof counts, ReturnType<typeof searchSpecies>[number]>
  >;

  return (
    <div className="space-y-5">
      <ModuleHeader
        hero="kitab"
        eyebrow="Taksonomi fungsional"
        title="7 Kingdom Nusantara"
        stats={[
          {
            value: KINGDOMS.length,
            label: "Kingdom",
            hint: "bukan taksonomi botani",
          },
          {
            value: KINGDOMS.reduce((n, k) => n + (counts[k.id] ?? 0), 0),
            label: "Keanggotaan",
            hint: `dari ${listPublished().length} spesies`,
          },
          { value: "0", label: "Kingdom kosong", hint: "setiap pintu berisi" },
          { value: 7, label: "Jalur regulasi", hint: "berbeda per kingdom" },
        ]}
      >
        Taksonomi fungsional NUSAFLORA OS. Setiap kingdom membawa modul, standar
        keamanan, dan jalur regulasinya sendiri — dari dosis FHI sampai
        legalitas kayu.
      </ModuleHeader>

      <ul className="space-y-3">
        {KINGDOMS.map((k) => (
          <li key={k.id}>
            <Link
              href={`/kingdom/${k.id}`}
              className="nf-card flex items-start gap-3 transition hover:border-leaf/40"
            >
              {/*
                Ikon kingdom adalah piktogram generik (daun, akar, jamur) —
                tidak memberi tahu tanaman apa pun. Bila kingdom punya
                spesies berfoto, spesies pertama menjadi wakil visualnya.
              */}
              {perwakilan[k.id] ? (
                <span className="relative block h-[72px] w-[96px] shrink-0 overflow-hidden rounded-xl bg-deep">
                  <FotoFloraGambar
                    floraId={perwakilan[k.id]!.id}
                    nama={perwakilan[k.id]!.commonName}
                    kreditRingkas
                  />
                </span>
              ) : (
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-cream text-leaf">
                  <Icon name={k.id as IconName} size={24} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-deep">
                    {k.order}. {k.name}
                  </h2>
                  <span className="nf-badge bg-info-soft text-info">
                    {counts[k.id]} spesies
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-muted">{k.tagline}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {k.modules.map((m) => (
                    <li
                      key={m}
                      className="rounded-pill border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-muted"
                    >
                      {m}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[12px] text-muted">
                  <span className="font-bold text-deep">Contoh:</span>{" "}
                  {k.examples.join(" · ")}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <aside className="rounded-card border border-gold/50 bg-[#FBF7EC] p-4 text-[12px] text-amber-950">
        <p className="font-extrabold">Cara data masuk ke kingdom</p>
        <p className="mt-1">
          Setiap entri melewati siklus{" "}
          <em>draft → in_review → verified → published</em>. Entri kerajaan
          sakral tidak dipublikasikan tanpa FPIC eksplisit dari pemegang
          pengetahuan (lihat NUSA-PUSAKA).
        </p>
      </aside>
    </div>
  );
}
