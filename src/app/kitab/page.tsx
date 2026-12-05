import type { Metadata } from "next";
import Link from "next/link";
import {
  getCodexSummary,
  getAllFlora,
  strongestTier,
  EVIDENCE_TIER_LABEL,
} from "@/lib/codex";
import { IlustrasiFlora } from "@/components/codex/IlustrasiFlora";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import {
  ConservationBadge,
  DataSourceNote,
  SectionHeading,
  StatTile,
  TierBadge,
} from "@/components/codex/CodexUI";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import type { KingdomId } from "@/lib/domain/types";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";

export const metadata: Metadata = {
  title: "Kitab Obat — Farmakope Hidup Nusantara",
  description:
    "Katalog flora obat Nusantara dengan status konservasi IUCN, tingkat bukti ilmiah, klaim yang diizinkan, dan tautan naskah sumber.",
};

type SearchParams = Promise<{ k?: string }>;

export default async function KitabPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { k } = await searchParams;
  const summary = await getCodexSummary();
  /*
   * Korpus yang berlaku = kode + suntingan basis data.
   *
   * `bacaKorpus` tidak pernah melempar: bila Supabase tidak terjangkau ia
   * mengembalikan korpus kode apa adanya. Jadi halaman ini tetap dapat
   * dirender — suntingan terakhir saja yang tertinggal, bukan seluruh isinya.
   */
  /*
   * Lapisan suntingan sudah dipasang di tata letak (`pasangKorpus`), jadi
   * pembacaan di sini tetap sinkron dan tidak menambah perjalanan basis data
   * kedua pada permintaan yang sama.
   */
  const all = getAllFlora();
  const activeKingdom = KINGDOMS.find((kk) => kk.id === k)?.id as
    KingdomId | undefined;
  const flora = activeKingdom
    ? all.filter((f) => f.kingdoms.includes(activeKingdom))
    : all;

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Kitab Obat" }]}
      />

      <ModuleHeader
        hero="kitab"
        eyebrow="Farmakope hidup · edisi digital"
        title="Kitab Obat Nusantara"
        stats={[
          {
            value: summary.flora,
            label: "Spesies terkurasi",
            hint: "setiap entri bersitasi",
            href: "/spesies",
          },
          {
            value: summary.kingdoms,
            label: "Kingdom",
            hint: "fungsi, bukan taksonomi",
          },
          {
            value: summary.manuscripts,
            label: "Naskah sumber",
            hint: "dengan kustodian",
            href: "/naskah",
          },
          {
            value: summary.citations,
            label: "Sitasi",
            hint: "bertier bukti",
            href: "/riset",
          },
        ]}
      >
        Setiap entri dapat ditelusuri hingga naskah sumber dan literatur
        ilmiahnya. Klaim yang ditampilkan dibatasi oleh bukti yang tersedia —
        bukan oleh keinginan pemasaran.
      </ModuleHeader>

      <section aria-labelledby="filter-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="filter-heading" className="text-sm font-extrabold text-deep">
            Saring menurut kingdom
          </h2>
          <DataSourceNote source={summary.source} />
        </div>
        <ul className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <li>
            <Link
              href="/kitab"
              aria-current={!activeKingdom ? "page" : undefined}
              className={`whitespace-nowrap rounded-pill border px-3.5 py-1.5 text-xs font-bold transition ${
                !activeKingdom
                  ? "border-deep bg-deep text-white"
                  : "border-line bg-white text-deep hover:border-leaf/50"
              }`}
            >
              Semua · {all.length}
            </Link>
          </li>
          {KINGDOMS.map((kk) => {
            const count = all.filter((f) => f.kingdoms.includes(kk.id)).length;
            const active = activeKingdom === kk.id;
            return (
              <li key={kk.id}>
                <Link
                  href={`/kitab?k=${kk.id}`}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "border-deep bg-deep text-white"
                      : "border-line bg-white text-deep hover:border-leaf/50"
                  }`}
                >
                  <span aria-hidden="true">{kk.emoji}</span>
                  {kk.name.replace("Flora ", "")}
                  <span className="text-[10px] opacity-60">{count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="monograf-heading">
        <SectionHeading
          eyebrow="Monograf"
          title={
            activeKingdom
              ? `${KINGDOMS.find((x) => x.id === activeKingdom)?.name}`
              : "Seluruh spesies"
          }
          description="Setiap kartu menyebut bagian yang digunakan, status konservasi, dan tingkat bukti terkuat."
        />
        <h2 id="monograf-heading" className="sr-only">
          Daftar monograf
        </h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {flora.map((f) => {
            const tier = strongestTier(f);
            return (
              <li key={f.id}>
                <Link
                  href={`/kitab/${f.id}`}
                  className="group flex h-full flex-col rounded-card border border-line/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-leaf/50 hover:shadow-card"
                >
                  {/*
                    Gambar 16:9 di puncak kartu. `IlustrasiFlora` selalu
                    menempelkan lencana "Ilustrasi sintetis" — lihat catatan
                    di komponennya: lencana itu tidak dapat dimatikan.
                  */}
                  <div className="relative mb-3 aspect-[16/9] w-full overflow-hidden rounded-xl bg-deep">
                    <IlustrasiFlora
                      floraId={f.id}
                      nama={f.commonName}
                      ciri={f.morphology.leaf ?? f.lifeForm}
                      kreditRingkas
                    />
                  </div>

                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-extrabold text-deep group-hover:text-leaf">
                        {f.commonName}
                      </p>
                      <p className="truncate text-xs italic text-muted">
                        {f.scientificName}
                      </p>
                    </div>
                    <TierBadge
                      tier={tier}
                      label={EVIDENCE_TIER_LABEL[tier as 1]}
                    />
                  </div>

                  <p className="mb-3 text-[13px] leading-snug text-ink/80">
                    {f.headline}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5">
                    <ConservationBadge code={f.conservation} />
                    {f.toxic ? (
                      <span className="nf-badge bg-danger text-white">
                        Beracun
                      </span>
                    ) : null}
                    {f.protectedId ? (
                      <span className="nf-badge bg-deep text-teal-deep">
                        Dilindungi
                      </span>
                    ) : null}
                    {f.endemic ? (
                      <span className="nf-badge bg-gold-soft text-deep">
                        Endemik
                      </span>
                    ) : null}
                    <span className="ml-auto text-[11px] text-muted">
                      {f.partsUsed.slice(0, 2).join(" · ")}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="tingkat-bukti">
        <SectionHeading
          eyebrow="Metodologi"
          title="Tingkat bukti yang kami pakai"
          description="Satu tangga bukti yang sama dipakai di seluruh aplikasi, dari naskah abad ke-17 hingga tinjauan sistematis 2025."
        />
        <h2 id="tingkat-bukti" className="sr-only">
          Tingkat bukti
        </h2>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((t) => (
            <li
              key={t}
              className="rounded-xl border border-line/70 bg-white p-3"
            >
              <TierBadge tier={t} />
              <p className="mt-1.5 text-xs leading-snug text-ink/80">
                {EVIDENCE_TIER_LABEL[t as 1].replace(/^Tier \d · /, "")}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile
          value={summary.recipes}
          label="Resep terkurasi"
          hint={`Dari ${MANUSCRIPTS.length} naskah`}
          href="/resep"
        />
        <StatTile
          value={summary.practices}
          label="Praktik lahan"
          hint="Subak, sasi, tumpang sari"
          href="/lahan"
        />
        <StatTile
          value={summary.flora_toxic}
          label="Spesies beracun"
          hint="Ditandai jelas, tidak disembunyikan"
          href="/kitab?k=venenum"
        />
      </section>
    </div>
  );
}
