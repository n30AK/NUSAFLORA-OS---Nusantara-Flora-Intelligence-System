import type { Metadata } from "next";
import Link from "next/link";
import { getAllFlora, EVIDENCE_TIER_LABEL } from "@/lib/codex";
import { RECIPES } from "@/lib/codex/recipes";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { FotoFloraGambar } from "@/components/codex/FotoFlora";
import { ConservationBadge, SectionHeading } from "@/components/codex/CodexUI";
import { FLORA } from "@/lib/codex/flora";

export const metadata: Metadata = {
  /* Angka di judul datang dari korpus, bukan diketik: versi sebelumnya
     menulis "19" padahal korpusnya 25, dan tidak ada yang menangkapnya karena
     judul adalah teks biasa. */
  title: `Profil Spesies — ${FLORA.length} Tumbuhan Obat Nusantara`,
  description: `Daftar lengkap ${FLORA.length} spesies dalam korpus: nama ilmiah, famili, status konservasi, jumlah resep yang memakainya, dan tautan ke monograf.`,
};

/*
 * Halaman ini menampilkan ISI korpus, dan isinya dapat disunting dari
 * dashboard. Tanpa ini ia diprarender sekali saat build dan tidak pernah
 * berubah sampai penerapan berikutnya — suntingan akan tersimpan, tercatat,
 * dan tidak pernah terlihat. `revalidate` juga memberi jaring pengaman bila
 * pembuangan cache sesudah suntingan gagal.
 */
export const revalidate = 3600;

export default function SpesiesIndexPage() {
  const flora = getAllFlora();

  /* Hitungan resep per spesies — dihitung dari korpus, bukan ditulis tangan. */
  const resepPer = new Map<string, number>();
  for (const r of RECIPES) {
    for (const b of r.ingredients) {
      if (b.floraId)
        resepPer.set(b.floraId, (resepPer.get(b.floraId) ?? 0) + 1);
    }
  }

  const denganResep = flora.filter((f) => (resepPer.get(f.id) ?? 0) > 0).length;
  const dilindungi = flora.filter((f) => f.protectedId).length;
  const terancam = flora.filter((f) =>
    ["NT", "VU", "EN", "CR"].includes(f.conservation),
  ).length;

  /* Dikelompokkan menurut famili supaya hubungan kekerabatan terlihat. */
  const famili = [...new Set(flora.map((f) => f.family))].sort();

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Profil Spesies" }]}
      />

      <ModuleHeader
        hero="kitab"
        eyebrow="Indeks taksonomi"
        title="Profil spesies"
        stats={[
          { value: flora.length, label: "Spesies", hint: "dalam korpus" },
          {
            value: denganResep,
            label: "Dipakai resep",
            hint: "bersitasi naskah",
          },
          {
            value: dilindungi,
            label: "Dilindungi",
            hint: "status Indonesia",
            href: "/konservasi",
          },
          {
            value: terancam,
            label: "Terancam",
            hint: "IUCN NT–CR",
            href: "/konservasi",
          },
        ]}
      >
        Untuk tiap spesies: foto spesimen, famili, status konservasi, berapa
        resep memakainya, dan pintu ke monograf lengkapnya. Setiap foto
        mencantumkan pemotret dan lisensinya — atribusi bukan hiasan.
      </ModuleHeader>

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
                          className="nf-lift flex h-full flex-col rounded-card border border-line/80 bg-white p-2.5"
                        >
                          {/*
                            Foto spesimen, bukan diagram daun. Diagram 64 px
                            tidak dapat dikenali sebagai tanaman apa pun;
                            foto menjawab pertanyaan yang sebenarnya dibawa
                            pembaca ke halaman ini.
                          */}
                          <div className="relative mb-1.5 aspect-[4/3] w-full overflow-hidden rounded-lg bg-deep">
                            <FotoFloraGambar
                              floraId={f.id}
                              nama={f.commonName}
                              kreditRingkas
                            />
                          </div>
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
                                n > 0
                                  ? "bg-leaf/12 text-leaf"
                                  : "bg-cream text-muted"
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
        <p className="text-[11px] font-extrabold text-deep">
          Tentang tingkat bukti
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Setiap monograf menyebut tingkat buktinya secara eksplisit. Label yang
          dipakai: {Object.values(EVIDENCE_TIER_LABEL).join(" · ")}. Tidak ada
          tingkat yang dinaikkan karena sebuah tumbuhan banyak dipakai —
          popularitas bukan bukti.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab (filter kingdom)
        </Link>
        <Link
          href="/konservasi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Indeks konservasi
        </Link>
        <Link href="/jelajah" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Jelajah keterkaitan
        </Link>
      </div>
    </div>
  );
}
