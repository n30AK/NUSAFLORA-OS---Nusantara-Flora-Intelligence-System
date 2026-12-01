import Link from "next/link";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import { catalogueStats } from "@/lib/services/scan-engine";
import { listPrices, changePercent, formatRupiah } from "@/lib/services/tania-service";
import { listPublished } from "@/lib/services/species-service";
import { SectionHeader, StatTile } from "@/components/ui/Cards";
import { RiskBadge } from "@/components/ui/RiskBadge";

export default function HomePage() {
  const stats = catalogueStats();
  const prices = listPrices().slice(0, 3);
  const featured = listPublished().slice(0, 4);

  return (
    <div className="space-y-6">
      <section aria-labelledby="greeting" className="nf-card bg-gradient-to-br from-deep to-leaf text-white">
        <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
          Selamat pagi · Wonogiri, 07.15 WIB
        </p>
        <h1 id="greeting" className="mt-1 text-balance text-2xl font-extrabold">
          Satu kamera untuk 30.000 tanaman Indonesia
        </h1>
        <p className="mt-1.5 max-w-prose text-[13px] text-white/85">
          Pindai tanaman, cek interaksi jamu–obat dokter, dan telusuri asal produk
          herbal sampai ke petani — semuanya dalam Bahasa Indonesia.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/scan" className="nf-btn-gold">
            📷 Mulai Herba-Scan
          </Link>
          <Link
            href="/interaksi"
            className="nf-btn border border-white/30 bg-white/10 text-white hover:bg-white/20"
          >
            Tombol Panik Interaksi
          </Link>
        </div>
      </section>

      <section aria-label="Ringkasan katalog" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Spesies terkurasi" value={stats.published} hint="Terverifikasi FHI/BPOM" tone="ok" />
        <StatTile label="Interaksi MERAH" value={stats.redInteractions} hint="Perlu blokir otomatis" tone="danger" />
        <StatTile label="Tanaman beracun" value={stats.toxic} hint="Alarm P3K aktif" tone="gold" />
        <StatTile label="Kingdom aktif" value={stats.kingdoms} hint="Dari 7 kingdom" />
      </section>

      <section aria-labelledby="cuaca">
        <SectionHeader
          title="Cuaca & musim tanam"
          subtitle="Rekomendasi tanam berbasis musim (data demo)"
          action={{ href: "/tania", label: "NUSA-TANIA" }}
        />
        <div className="nf-card flex items-start gap-3" id="cuaca">
          <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-warn-soft text-xl">
            ☀️
          </span>
          <div>
            <p className="text-sm font-bold text-deep">Wonogiri · Cerah 31 °C</p>
            <p className="mt-0.5 text-[13px] text-muted">
              Cocok tanam jahe merah. Panen kunyit diperkirakan 20 hari lagi — siapkan
              sortir kadar air ≤10% untuk kontrak pabrik.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="kingdom-title">
        <SectionHeader
          title="7 Kingdom Nusantara"
          subtitle="Setiap kingdom punya modul dan standar keamanannya sendiri"
          action={{ href: "/kingdom", label: "Semua" }}
        />
        <h2 id="kingdom-title" className="sr-only">
          7 Kingdom Nusantara
        </h2>
        <ul className="grid grid-cols-4 gap-2.5">
          {KINGDOMS.map((k) => (
            <li key={k.id}>
              <Link
                href={`/kingdom/${k.id}`}
                className="flex h-full flex-col items-center gap-1 rounded-card border border-line bg-white px-1 py-3 text-center shadow-card transition hover:-translate-y-0.5 hover:border-leaf/40"
              >
                <span aria-hidden="true" className="text-2xl">
                  {k.emoji}
                </span>
                <span className="text-[11px] leading-tight font-extrabold text-deep">
                  {k.name.replace("Flora ", "")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="harga">
        <SectionHeader
          title="Harga hari ini · NUSA-TANIA"
          subtitle="Harga acuan demo Rp/kg, sumber Bapanas (placeholder)"
          action={{ href: "/tania", label: "Pasar" }}
        />
        <h2 id="harga" className="sr-only">
          Harga hari ini
        </h2>
        <ul className="space-y-2">
          {prices.map((p) => {
            const change = changePercent(p);
            return (
              <li key={p.id} className="nf-card flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-bold text-deep">{p.name}</p>
                  <p className="text-[11px] text-muted">{p.grade} · {p.region}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-deep">{formatRupiah(p.price)}/kg</p>
                  <p
                    className={`text-[11px] font-bold ${change > 0 ? "text-ok" : change < 0 ? "text-danger" : "text-muted"}`}
                  >
                    {change > 0 ? "▲" : change < 0 ? "▼" : "■"} {Math.abs(change)}%
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="panic">
        <div className="rounded-card border border-warn/40 bg-warn-soft p-4">
          <h2 id="panic" className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
            ⚠️ Waspada interaksi jamu & obat dokter
          </h2>
          <p className="mt-1 text-[13px] text-amber-900">
            70% orang mencampur jamu dan obat tanpa tahu bahayanya. Sambiloto dan kunyit
            bisa memperkuat warfarin hingga berisiko perdarahan.
          </p>
          <Link href="/interaksi" className="nf-btn mt-3 w-full bg-deep text-white hover:bg-leaf">
            Cek interaksi sekarang
          </Link>
        </div>
      </section>

      <section aria-labelledby="katalog">
        <SectionHeader
          title="Katalog terkurasi"
          subtitle="Hanya entri berstatus published yang tampil ke publik"
          action={{ href: "/kingdom/medika", label: "Jelajah" }}
        />
        <ul className="grid gap-3 sm:grid-cols-2">
          {featured.map((s) => (
            <li key={s.id}>
              <Link href={`/spesies/${s.id}`} className="nf-card block h-full transition hover:border-leaf/40">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-deep">{s.commonName}</p>
                    <p className="text-[12px] italic text-muted">{s.scientificName}</p>
                  </div>
                  <RiskBadge
            level={s.toxicity.isToxic ? "MERAH" : s.toxicity.level}
            context="toksikologi"
          />
                </div>
                <p className="mt-2 line-clamp-2 text-[12px] text-muted">{s.claimAllowed}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Kepatuhan" className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">NUSA-PUSAKA</p>
          <p className="mt-0.5 text-[12px] text-muted">
            TKDL anti-biopiracy: FPIC, MAT bagi hasil ≥30%, hash-chain evidence.
          </p>
          <Link href="/pusaka" className="mt-2 inline-block text-[13px] font-bold text-leaf">
            Buka register →
          </Link>
        </div>
        <div className="rounded-card border border-line bg-white p-3">
          <p className="text-[11px] font-bold tracking-wide text-leaf uppercase">Farm-to-Bottle</p>
          <p className="mt-0.5 text-[12px] text-muted">
            Rantai petani → QC lab → CPOTB → NIE/Halal, terverifikasi hash-chain + QR.
          </p>
          <Link href="/toko" className="mt-2 inline-block text-[13px] font-bold text-leaf">
            Lacak batch →
          </Link>
        </div>
      </section>

      <footer className="pb-2 text-center text-[11px] leading-relaxed text-muted">
        <p className="font-semibold text-deep">NUSAFLORA OS · v1.0.0</p>
        <p className="mt-1">
          Edukasi, bukan pengganti diagnosis dokter. Darurat racun: <strong>119</strong> ·
          Konsultasi: apoteker/fasilitas kesehatan terdekat.
        </p>
        <p className="mt-1">
          Patuh UU 17/2023 (Kesehatan) · UU 27/2022 (PDP) · UU 33/2014 (Halal) ·
          UU 11/2013 (Nagoya) · CPOTB BPOM · WHO 2025–2034
        </p>
      </footer>
    </div>
  );
}
