import type { Metadata } from "next";
import Link from "next/link";
import { getAllFlora, EVIDENCE_TIER_LABEL } from "@/lib/codex";
import { RECIPES } from "@/lib/codex/recipes";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ConservationBadge, SectionHeading } from "@/components/codex/CodexUI";
import { FLORA } from "@/lib/codex/flora";

export const metadata: Metadata = {
  title: "Profil Spesies — 19 Tumbuhan Obat Nusantara",
  description:
    `Daftar lengkap ${FLORA.length} spesies dalam korpus: nama ilmiah, famili, status konservasi, jumlah resep yang memakainya, dan tautan ke monograf.`,
};

export default function SpesiesIndexPage() {
  const flora = getAllFlora();

  /* Hitungan resep per spesies — dihitung dari korpus, bukan ditulis tangan. */
  const resepPer = new Map<string, number>();
  for (const r of RECIPES) {
    for (const b of r.ingredients) {
      if (b.floraId) resepPer.set(b.floraId, (resepPer.get(b.floraId) ?? 0) + 1);
    }
  }

  const denganResep = flora.filter((f) => (resepPer.get(f.id) ?? 0) > 0).length;
  const dilindungi = flora.filter((f) => f.protectedId).length;
  const terancam = flora.filter((f) => ["NT", "VU", "EN", "CR"].includes(f.conservation)).length;

  /* Dikelompokkan menurut famili supaya hubungan kekerabatan terlihat. */
  const famili = [...new Set(flora.map((f) => f.family))].sort();

  return (
    <div className="space-y-7">
      <Breadcrumb items={[{ href: "/", label: "Beranda" }, { label: "Profil Spesies" }]} />

      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Indeks taksonomi
        </p>
        <h1 className="text-balance text-2xl font-extrabold text-deep md:text-3xl">
          Profil spesies
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Semua {flora.length} spesies dalam korpus, dalam satu halaman. Untuk tiap spesies:
          famili, status konservasi, berapa resep memakainya, dan pintu ke monograf lengkapnya.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { k: "Spesies", v: flora.length },
          { k: "Dipakai dalam resep", v: denganResep },
          { k: "Dilindungi", v: dilindungi },
          { k: "Terancam (NT–CR)", v: terancam },
        ].map((s) => (
          <div key={s.k} className="rounded-card border border-line/80 bg-white p-2.5 text-center">
            <p className="text-lg font-extrabold text-deep">{s.v}</p>
            <p className="text-[10px] font-bold text-muted uppercase">{s.k}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="daftar">
        <SectionHeading
          eyebrow={`${famili.length} famili`}
          title="Daftar menurut famili"
          description="Diurutkan menurut famili, lalu nama ilmiah. Spesies tanpa resep tetap ditampilkan — ketiadaan resep adalah informasi, bukan alasan untuk menyembunyikannya."
        />
        <h2 id="daftar" className="sr-only">
          Daftar
        </h2>
        <div className="space-y-4">
          {famili.map((fam) => {
            const anggota = flora
              .filter((f) => f.family === fam)
              .sort((a, b) => a.scientificName.localeCompare(b.scientificName));
            return (
              <div key={fam}>
                <p className="mb-1.5 text-[11px] font-extrabold tracking-wide text-leaf uppercase">
                  {fam} · {anggota.length} spesies
                </p>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {anggota.map((f) => {
                    const n = resepPer.get(f.id) ?? 0;
                    return (
                      <li key={f.id}>
                        <Link
                          href={`/kitab/${f.id}`}
                          className="flex h-full flex-col rounded-card border border-line/80 bg-white p-2.5 transition hover:border-leaf/50 hover:bg-cream/60"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-extrabold text-deep">
                                {f.commonName}
                              </p>
                              <p className="truncate text-[10px] italic text-muted">
                                {f.scientificName}
                              </p>
                            </div>
                            <ConservationBadge code={f.conservation} />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-[10px] leading-relaxed text-muted">
                            {f.headline}
                          </p>
                          <div className="mt-auto flex flex-wrap gap-1 pt-1.5">
                            <span
                              className={`rounded-pill px-1.5 py-0.5 text-[9px] font-extrabold ${
                                n > 0 ? "bg-leaf/12 text-leaf" : "bg-cream text-muted"
                              }`}
                            >
                              {n > 0 ? `${n} resep` : "belum ada resep"}
                            </span>
                            <span className="rounded-pill bg-cream px-1.5 py-0.5 text-[9px] font-bold text-muted">
                              {f.partsUsed.length} bagian dipakai
                            </span>
                            {f.toxic && (
                              <span className="rounded-pill bg-danger-soft px-1.5 py-0.5 text-[9px] font-extrabold text-red-950">
                                toksik
                              </span>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-card border border-line/70 bg-cream/60 p-3.5">
        <p className="text-[11px] font-extrabold text-deep">Tentang tingkat bukti</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Setiap monograf menyebut tingkat buktinya secara eksplisit. Label yang dipakai:{" "}
          {Object.values(EVIDENCE_TIER_LABEL).join(" · ")}. Tidak ada tingkat yang dinaikkan
          karena sebuah tumbuhan banyak dipakai — popularitas bukan bukti.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab (filter kingdom)
        </Link>
        <Link href="/konservasi" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Indeks konservasi
        </Link>
        <Link href="/jelajah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Jelajah keterkaitan
        </Link>
      </div>
    </div>
  );
}
