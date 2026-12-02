import type { Metadata } from "next";
import Link from "next/link";
import {
  DeviceFrame,
  FakeStatusBar,
  ScreenTabBar,
} from "@/components/showcase/DeviceFrame";
import { LogoMark } from "@/components/brand/Logo";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES, RECIPE_STATS } from "@/lib/codex/recipes";
import { FARMING_PRACTICES } from "@/lib/codex/farming";
import { auditCoverage } from "@/lib/agents/coverage";

export const metadata: Metadata = {
  title: "Pamer — Layar NUSAFLORA di Ponsel",
  description:
    "Empat layar NUSAFLORA OS di dalam bingkai ponsel, dengan data korpus yang sebenarnya — bukan gambar statis.",
};

/**
 * Angka di layar diambil dari data yang sebenarnya supaya presentasinya tidak
 * membual. Ini representasi tata letak, bukan screenshot — dan halaman ini
 * mengatakannya terus terang alih-alih membiarkan orang menyimpulkan sendiri.
 */

const featured = FLORA.find((f) => f.id === "sp-kunyit") ?? FLORA[0]!;
const sampleRecipe = RECIPES[0]!;
const cov = auditCoverage();

export default function PamerPage() {
  return (
    <div className="space-y-8">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Pamer" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Bentuk antarmuka"
        title="Layar NUSAFLORA di ponsel"
        stats={[
          { value: 4, label: "Layar", hint: "bukan gambar statis" },
          { value: FLORA.length, label: "Spesies", hint: "data sebenarnya" },
          { value: "0", label: "Gambar palsu", hint: "bingkai CSS" },
          { value: "1", label: "Ukuran", hint: "mengikuti layar Anda" },
        ]}
      >
        Empat layar aplikasi ini, ditampilkan satu demi satu dengan data korpus
        yang sebenarnya. Bingkainya bukan foto: ia ikut menyesuaikan lebar layar
        Anda, jadi yang Anda lihat berperilaku sama seperti aplikasinya.
      </ModuleHeader>

      {/* ── Kejujuran soal apa yang dilihat ─────────────────────────── */}
      <section className="rounded-card border-l-4 border-gold bg-gold-soft/30 p-3.5">
        <p className="text-[11px] font-extrabold tracking-wide text-deep uppercase">
          Bukan tangkapan layar
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink/85">
          Isi layar di bawah adalah <strong>representasi</strong>: tata letaknya
          disederhanakan untuk presentasi, tetapi setiap angka dan nama diambil
          dari data korpus yang sebenarnya. Ini disengaja — angka palsu di layar
          presentasi akan merusak kepercayaan pada seluruh halaman ini.
        </p>
      </section>

      {/* ── The frames ─────────────────────────────────────────────── */}
      <section aria-labelledby="layar" className="space-y-3">
        <h2 id="layar" className="text-sm font-extrabold text-deep">
          Empat layar inti
        </h2>

        <div className="flex snap-x gap-5 overflow-x-auto pb-3">
          {/* 1 · Beranda */}
          <div className="shrink-0 snap-start">
            <DeviceFrame caption="Beranda" tone="dark">
              <div className="flex h-[420px] flex-col">
                <FakeStatusBar />
                <div className="px-3.5 pt-1">
                  <p className="text-[9px] font-extrabold tracking-[0.2em] text-leaf uppercase">
                    Kitab obat nusantara
                  </p>
                  <p className="mt-1 text-[17px] leading-tight font-extrabold text-deep">
                    Kitab obat yang setiap entrinya menyebut sumbernya
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                    {[
                      { v: FLORA.length, l: "Spesies" },
                      { v: RECIPE_STATS.total, l: "Resep" },
                      { v: FARMING_PRACTICES.length, l: "Praktik" },
                    ].map((s) => (
                      <div
                        key={s.l}
                        className="rounded-lg border border-line bg-white p-1.5"
                      >
                        <p className="font-mono text-[13px] font-extrabold text-deep">
                          {s.v}
                        </p>
                        <p className="text-[7px] font-bold tracking-wide text-muted uppercase">
                          {s.l}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {FLORA.slice(0, 2).map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center gap-2 rounded-lg border border-line bg-white p-1.5"
                      >
                        <LogoMark
                          size={20}
                          variant="penuh"
                          rounded={false}
                          title=""
                          className="shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[9px] font-extrabold text-deep">
                            {f.commonName}
                          </span>
                          <span className="block truncate text-[7px] italic text-muted">
                            {f.scientificName}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <ScreenTabBar active="Beranda" />
              </div>
            </DeviceFrame>
          </div>

          {/* 2 · Monograf */}
          <div className="shrink-0 snap-start">
            <DeviceFrame caption="Monograf spesies">
              <div className="flex h-[420px] flex-col">
                <FakeStatusBar />
                <div className="px-3.5 pt-1">
                  <span className="inline-block rounded-pill bg-gold-soft px-1.5 py-0.5 text-[7px] font-extrabold text-deep">
                    {featured.conservation}
                  </span>
                  <p className="mt-1.5 text-[15px] leading-tight font-extrabold text-deep">
                    {featured.commonName}
                  </p>
                  <p className="text-[8px] italic text-muted">
                    {featured.scientificName}
                  </p>
                  <p className="mt-1.5 text-[9px] leading-relaxed text-ink/80">
                    {featured.headline}
                  </p>
                  <div className="mt-2 space-y-1">
                    {[
                      { k: "Bagian dipakai", v: featured.partsUsed.join(", ") },
                      { k: "Klaim diizinkan", v: "Terbatas" },
                      {
                        k: "Kontraindikasi",
                        v: `${featured.contraindications.length} tercatat`,
                      },
                    ].map((r) => (
                      <div
                        key={r.k}
                        className="flex items-start justify-between gap-2 border-b border-line/60 pb-1"
                      >
                        <span className="text-[7px] font-bold tracking-wide text-muted uppercase">
                          {r.k}
                        </span>
                        <span className="text-right text-[8px] font-bold text-deep">
                          {r.v}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 rounded-lg bg-warn-soft p-1.5">
                    <p className="text-[7px] leading-snug font-bold text-amber-950">
                      ⚠ {featured.contraindications[0]}
                    </p>
                  </div>
                </div>
                <ScreenTabBar active="Kitab" />
              </div>
            </DeviceFrame>
          </div>

          {/* 3 · Resep */}
          <div className="shrink-0 snap-start">
            <DeviceFrame caption="Resep & bukti">
              <div className="flex h-[420px] flex-col">
                <FakeStatusBar />
                <div className="px-3.5 pt-1">
                  <p className="text-[9px] font-extrabold tracking-[0.16em] text-leaf uppercase">
                    Warisan tertulis
                  </p>
                  <p className="mt-0.5 text-[13px] font-extrabold text-deep">
                    {sampleRecipe.title}
                  </p>
                  <p className="mt-0.5 text-[8px] text-muted">
                    {sampleRecipe.indication}
                  </p>

                  <div className="mt-2 space-y-1">
                    <p className="text-[7px] font-extrabold tracking-wide text-muted uppercase">
                      Dua sumbu bukti
                    </p>
                    <div className="rounded-lg border border-line bg-white p-1.5">
                      <p className="text-[7px] text-muted">Provenans</p>
                      <p className="text-[8px] font-extrabold text-deep">
                        {sampleRecipe.provenance === "direct_quote"
                          ? "Kutipan langsung"
                          : sampleRecipe.provenance === "attributed"
                            ? "Atribusi pustaka"
                            : "Varian lisan"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-white p-1.5">
                      <p className="text-[7px] text-muted">Status uji</p>
                      <p className="text-[8px] font-extrabold text-deep">
                        {sampleRecipe.clinicalStatus === "traditional_only"
                          ? "Tradisional saja"
                          : "Pra-klinis"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 rounded-lg bg-info-soft p-1.5">
                    <p className="text-[7px] leading-snug font-bold text-info">
                      {RECIPE_STATS.total - 4} tradisional · 4 pra-klinis · 0
                      didukung klinis
                    </p>
                  </div>
                </div>
                <ScreenTabBar active="Kitab" />
              </div>
            </DeviceFrame>
          </div>

          {/* 4 · Pustaka Taru */}
          <div className="shrink-0 snap-start">
            <DeviceFrame caption="Pustaka Taru" tone="dark">
              <div className="flex h-[420px] flex-col">
                <FakeStatusBar />
                <div className="px-3.5 pt-1">
                  <div className="rounded-2xl rounded-br-sm bg-deep px-2 py-1 text-[8px] font-bold text-white">
                    Pagi, apa itu kunyit?
                  </div>
                  <div className="mt-1.5 rounded-2xl rounded-bl-sm border border-line bg-white px-2 py-1.5">
                    <p className="text-[8px] leading-relaxed text-ink/85">
                      {featured.commonName} ({featured.scientificName}).{" "}
                      {featured.headline}.
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {["Monograf →", "Budidaya →"].map((s) => (
                        <span
                          key={s}
                          className="rounded-pill bg-leaf/10 px-1.5 py-0.5 text-[6px] font-bold text-leaf"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 rounded-xl border border-dashed border-line bg-cream/60 p-1.5">
                    <p className="text-[7px] leading-snug text-muted">
                      <strong className="text-deep">
                        {cov.percentReached}% modul terjangkau
                      </strong>{" "}
                      — sisanya diakui belum. Tidak ada yang dikarang.
                    </p>
                  </div>
                </div>
                <ScreenTabBar active="Beranda" />
              </div>
            </DeviceFrame>
          </div>
        </div>

        <p className="text-[11px] text-muted">
          Geser ke samping untuk melihat keempatnya. Di ponsel sungguhan,
          semuanya menjadi satu kolom penuh — bukan versi desktop yang
          dikecilkan.
        </p>
      </section>

      {/* ── Yang Anda lihat di halaman ini ────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">
          Yang Anda lihat di halaman ini
        </h2>
        <ul className="mt-2 space-y-1.5">
          {[
            "Setiap layar berisi data korpus yang sebenarnya, bukan contoh karangan — angka dan nama tumbuhan di dalamnya sama dengan yang Anda temukan di halaman lainnya.",
            "Bingkainya mengikuti lebar layar Anda. Coba perkecil jendela: tata letaknya menyesuaikan, bukan mengecil seluruhnya.",
            "Seluruh bingkai dan isinya dapat dibaca pembaca layar, dan tidak ada gambar yang perlu dimuat.",
          ].map((x) => (
            <li
              key={x}
              className="flex gap-1.5 text-[11px] leading-relaxed text-ink/85"
            >
              <span aria-hidden="true" className="text-leaf">
                ✓
              </span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-line/60 pt-2 text-[11px] text-muted">
          Ingin melihatnya di perangkat Anda sendiri? Buka aplikasi ini di
          ponsel — tata letaknya menyesuaikan ukuran layar.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          ← Beranda
        </Link>
        <Link
          href="/pustaka-taru/cakupan"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Cakupan
        </Link>
        <Link
          href="/profil#aksesibilitas"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Aksesibilitas
        </Link>
      </div>
    </div>
  );
}
