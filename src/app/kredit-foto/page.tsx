import type { Metadata } from "next";
import Link from "next/link";
import { FOTO_FLORA, ringkasanLisensi } from "@/lib/codex/foto-flora";
import { FLORA_BY_ID } from "@/lib/codex/flora";

export const metadata: Metadata = {
  title: "Kredit Foto Flora",
  description:
    "Daftar lengkap foto flora di NUSAFLORA OS: pemotret, lisensi, dan tautan ke berkas asli di Wikimedia Commons.",
};

/**
 * Halaman kredit foto.
 *
 * ── MENGAPA HALAMAN INI ADA, DAN MENGAPA IA TIDAK BOLEH DISEMBUNYIKAN ────
 * Sebagian besar foto di sini berlisensi CC BY atau CC BY-SA. Dua lisensi itu
 * mengizinkan pemakaian ulang DENGAN SATU SYARAT: pemotret dan lisensinya
 * disebut. Atribusi yang hanya muncul sebagai teks kecil di pojok gambar sulit
 * dibaca, khususnya di layar ponsel — dan atribusi yang tidak terbaca sama saja
 * dengan tidak ada. Halaman ini adalah bentuk lengkapnya; kredit di pojok
 * gambar adalah penunjuknya.
 *
 * ── URUTANNYA DISENGAJA ──────────────────────────────────────────────────
 * Dikelompokkan menurut lisensi, dengan yang paling bebas lebih dulu. Itu
 * memperlihatkan komposisinya apa adanya — berapa yang public domain, berapa
 * yang menuntut atribusi — tanpa perlu membaca dua puluh lima baris.
 */
export default function KreditFotoPage() {
  const ringkasan = ringkasanLisensi();
  const urutan = [
    "Public domain",
    "CC0",
    "CC BY 2.5",
    "CC BY 3.0",
    "CC BY 4.0",
    "CC BY-SA 2.5",
    "CC BY-SA 3.0",
    "CC BY-SA 4.0",
  ];
  const perLisensi = urutan
    .map((lisensi) => ({
      lisensi,
      foto: FOTO_FLORA.filter((f) => f.lisensi === lisensi),
    }))
    .filter((g) => g.foto.length > 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">
        Kredit Foto Flora
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
        Foto siapa, lisensi apa, dan tautan ke berkas aslinya — dicatat berkas
        per berkas.
      </p>

      <div className="mt-6 rounded-card border border-line bg-surface p-4 sm:p-5">
        <p className="text-[14px] leading-relaxed text-ink">
          Foto di NUSAFLORA OS diambil dari <strong>Wikimedia Commons</strong> —
          satu-satunya kumpulan gambar bebas lisensi yang dapat diperiksa berkas
          per berkasnya. Tidak ada foto stok berbayar, dan tidak ada gambar yang
          lisensinya tidak jelas.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-ink">
          Setiap foto sudah diperiksa lewat API Commons: nama pemotret dan nama
          lisensinya diambil langsung dari metadata berkas, bukan diketik ulang
          dari ingatan. Tautan di bawah menuju halaman berkas aslinya, tempat
          versi terbaru dan riwayat lisensinya dapat dilihat.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-ink">
          Berkasnya tidak disalin ke dalam aplikasi ini. Aplikasi hanya
          menampilkan foto itu dari Commons, sehingga pemotret tetap memegang
          kendali atas karyanya dan atribusi selalu menunjuk ke sumber aslinya.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ringkasan.map((r) => (
          <div
            key={r.lisensi}
            className="rounded-card border border-line bg-surface px-3 py-2.5"
          >
            <div className="font-heading text-xl font-extrabold text-deep">
              {r.jumlah}
            </div>
            <div className="mt-0.5 text-[10.5px] leading-tight font-semibold text-muted">
              {r.lisensi}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {perLisensi.map((grup) => (
          <section key={grup.lisensi}>
            <h2 className="text-[13px] font-extrabold tracking-[0.14em] text-muted uppercase">
              {grup.lisensi} · {grup.foto.length} foto
            </h2>
            <ul className="mt-3 divide-y divide-line rounded-card border border-line bg-surface">
              {grup.foto.map((f) => {
                const flora = FLORA_BY_ID[f.floraId];
                return (
                  <li
                    key={f.floraId}
                    className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-bold text-ink">
                        {flora ? (
                          <Link
                            href={`/kitab/${f.floraId}`}
                            className="hover:underline"
                          >
                            {flora.commonName}
                          </Link>
                        ) : (
                          f.floraId
                        )}
                        {flora ? (
                          <span className="ml-1.5 font-normal text-muted italic">
                            {flora.scientificName}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[12px] leading-snug text-muted">
                        Foto oleh{" "}
                        <strong className="font-semibold text-ink">
                          {f.kredit}
                        </strong>
                        {f.lisensiUrl ? (
                          <>
                            {" · "}
                            <a
                              href={f.lisensiUrl}
                              target="_blank"
                              rel="noopener noreferrer license"
                              className="underline decoration-dotted underline-offset-2 hover:text-ink"
                            >
                              teks lisensi
                            </a>
                          </>
                        ) : null}
                        {" · "}
                        <a
                          href={f.halaman}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-dotted underline-offset-2 hover:text-ink"
                        >
                          halaman berkas ↗
                        </a>
                      </div>
                      {f.catatan ? (
                        <p className="mt-1.5 border-l-2 border-gold/60 pl-2 text-[12px] leading-snug text-muted italic">
                          {f.catatan}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-8 rounded-card border border-gold/40 bg-gold/10 p-4 text-[13px] leading-relaxed text-ink sm:p-5">
        <p className="font-bold">Batas pemakaian</p>
        <p className="mt-1.5">
          Foto di halaman ini adalah dokumentasi visual, bukan alat
          identifikasi. Sebagian foto menampilkan varietas atau kultivar yang
          berbeda dari yang dibahas korpus, dan warna bunga atau bentuk daun
          dapat berbeda menurut tempat tumbuh. Untuk mengenali tanaman dengan
          yakin — apalagi sebelum mengonsumsinya — rujukannya adalah ciri
          morfologi di halaman spesies, bukan foto ini.
        </p>
        <p className="mt-2.5">
          Beberapa spesies sengaja tidak memakai foto dan tetap memakai
          ilustrasi sintetis yang diberi label. Ilustrasi itu dibuat untuk
          proyek ini, bukan foto, dan tidak pernah ditampilkan di halaman dosis
          atau keselamatan.
        </p>
      </div>

      <p className="mt-6 text-[12px] text-muted">
        Kebijakan aset selengkapnya:{" "}
        <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11px]">
          docs/ASSETS-LISENSI.md
        </code>
      </p>
    </div>
  );
}
