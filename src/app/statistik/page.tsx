import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/codex/CodexUI";
import { Icon } from "@/components/brand/Icon";
import { ringkasanDurasi } from "@/lib/ops/cms";
import { ringkasanPemakaian } from "@/lib/services/usage-service";

export const metadata: Metadata = {
  title: "Statistik pemakaian",
  description:
    "Berapa kali NUSAFLORA dibuka dan berapa pembaca yang datang — dihitung tanpa melacak siapa pun.",
};

export const dynamic = "force-dynamic";

function angka(n: number): string {
  return n.toLocaleString("id-ID");
}

/**
 * Halaman statistik.
 *
 * ── MENGAPA INI TERBUKA UNTUK UMUM ────────────────────────────────────────
 * Angka pemakaian sebuah layanan publik tidak seharusnya hanya diketahui
 * pengelolanya. Justru karena aplikasi ini meminta dipercaya soal data —
 * "tidak ada pelacakan" — membuka angkanya adalah cara membuktikannya.
 *
 * Yang dilindungi bukan angkanya, melainkan identitas di baliknya; dan
 * identitas itu memang tidak pernah disimpan. Itu bukan kebetulan, melainkan
 * keputusan yang tertulis di `usage-service.ts`.
 */
export default async function StatistikPage() {
  const [pakai, durasi30] = await Promise.all([
    ringkasanPemakaian(),
    ringkasanDurasi(30).catch(() => null),
  ]);
  const durasi = durasi30?.rataDetik ?? 0;

  const kartu = [
    {
      label: "Dibuka hari ini",
      nilai: angka(pakai.hariIni.kunjungan),
      ket: "kunjungan",
    },
    {
      label: "Pembaca hari ini",
      nilai: angka(pakai.hariIni.pembaca),
      ket: "perangkat berbeda",
    },
    {
      label: "7 hari terakhir",
      nilai: angka(pakai.tujuhHari.kunjungan),
      ket: "kunjungan",
    },
    /*
     * "Akun terdaftar" diganti durasi.
     *
     * Pintu pendaftaran warga sudah dihapus, jadi angka akun akan membeku
     * pada nilai terakhirnya selamanya — angka yang tidak dapat berubah
     * bukan statistik, ia peninggalan. Durasi rata-rata menjawab pertanyaan
     * yang lebih berguna: apakah orang tinggal, atau langsung pergi.
     */
    {
      label: "Rata-rata kunjungan",
      nilai: durasi > 0 ? `${Math.round(durasi / 60)} mnt` : "—",
      ket: "dari sesi yang terukur",
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Terbuka
        </p>
        <h1 className="font-heading text-2xl font-extrabold text-deep md:text-3xl">
          Statistik pemakaian
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Angka ini dihitung di server NUSAFLORA sendiri. Tidak ada Google
          Analytics, tidak ada piksel pelacak, dan tidak ada pihak ketiga yang
          menerima data pembaca.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {kartu.map((k) => (
          <div key={k.label} className="nf-card">
            <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              {k.label}
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-deep tabular-nums">
              {k.nilai}
            </p>
            <p className="text-[11px] text-muted">{k.ket}</p>
          </div>
        ))}
      </div>

      <section className="nf-card">
        <SectionHeading title="Sejak kapan, dan seberapa ramai" />
        <dl className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            { t: "Pencatatan dimulai", v: pakai.totalSejak },
            { t: "Hari yang tercatat", v: `${angka(pakai.hariTercatat)} hari` },
            {
              t: "30 hari terakhir",
              v: `${angka(pakai.tigaPuluhHari.kunjungan)} kunjungan`,
            },
            {
              t: "Pembaca 30 hari",
              v: `${angka(pakai.tigaPuluhHari.pembacaUnik)} pembaca`,
            },
            {
              t: "Hari paling ramai",
              v: pakai.puncak
                ? `${pakai.puncak.tanggal} — ${angka(pakai.puncak.kunjungan)} kunjungan`
                : "belum ada",
            },
            {
              t: "Sesi terukur (30 hari)",
              v: angka(durasi30?.sesi ?? 0),
            },
          ].map((d) => (
            <div
              key={d.t}
              className="rounded-xl border border-line bg-cream px-3 py-2"
            >
              <dt className="text-[10px] font-bold tracking-wide text-muted uppercase">
                {d.t}
              </dt>
              <dd className="mt-0.5 text-[13px] font-bold text-deep tabular-nums">
                {d.v}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="nf-card border-gold/40 bg-gold/10">
        <div className="flex items-start gap-2.5">
          <Icon
            name="batas"
            size={16}
            className="mt-0.5 shrink-0 text-teal-deep"
          />
          <div className="text-[12px] leading-relaxed text-deep">
            <p className="font-extrabold">
              Batas angka ini, dikatakan apa adanya
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                <strong>Pembaca unik bukan orang unik.</strong> Sidik pembaca
                sengaja diubah setiap hari supaya tidak bisa dipakai melacak
                seseorang. Akibatnya, orang yang datang tiga hari berturut-turut
                terhitung tiga kali.
              </li>
              <li>
                <strong>Kunjungan ≠ orang.</strong> Satu orang yang membuka
                sepuluh halaman terhitung sepuluh kunjungan.
              </li>
              <li>
                <strong>Durasi disimpan sebagai sebaran, bukan per orang.</strong>{" "}
                Angka rata-rata di atas berasal dari keranjang harian; tidak ada
                satu baris pun yang menghubungkan satu durasi dengan satu orang
                atau satu halaman.
              </li>
              <li>
                <strong>Dihitung per mesin.</strong> Bila aplikasi kelak
                berjalan di beberapa server, tiap server menghitung sendiri
                sampai penyimpanannya disatukan.
              </li>
              <li>
                <strong>Tidak ada yang disimpan tentang Anda.</strong> Tidak ada
                alamat IP, agen peramban, maupun daftar halaman yang dibuka.
                Lihat{" "}
                <Link href="/kebijakan" className="font-bold underline">
                  kebijakan privasi
                </Link>
                .
              </li>
            </ul>
          </div>
        </div>
      </section>

      <p className="text-center text-[11px] text-muted">
        Angka yang lebih rinci — termasuk sebaran durasi dan menu aplikasi —
        ada di dashboard pengelola, yang memerlukan akun tersendiri.
      </p>
    </div>
  );
}
