import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { CITATIONS } from "@/lib/codex/manuscripts";

export const metadata: Metadata = {
  title: "Syarat, Privasi & Batas Layanan",
  description:
    "Apa yang NUSAFLORA simpan tentang Anda, berapa lama, apa yang tidak boleh diunggah, dan bagian mana yang masih contoh. Ditulis untuk dibaca, bukan untuk melindungi diri.",
};

/**
 * Halaman ini ada karena dua alasan.
 *
 * Pertama: aplikasi menerima unggahan pengetahuan warga di `/kontribusi` dan
 * catatan pengetahuan adat di `/pusaka`. Menerima keduanya tanpa satu
 * kalimat pun tentang apa yang disimpan, siapa yang dapat membacanya, dan
 * kapan dihapus bukan kelalaian kecil — itu tepat jenis kelalaian yang
 * merugikan orang yang paling percaya.
 *
 * Kedua: aplikasi ini memakai beberapa angka contoh (harga komoditas, rantai
 * bets). Menyembunyikannya di catatan kaki berarti membiarkan orang
 * menyimpulkan bahwa semuanya sungguhan. Di sini disebut satu per satu.
 */

const DATA_SAYA = [
  {
    judul: "Kalau Anda hanya membaca",
    isi: "Tidak ada akun, tidak ada kuki pelacak, tidak ada iklan. Penghitung pembatasan permintaan menyimpan sidik alamat IP di memori server selama satu menit, lalu hilang saat layanan dimulai ulang.",
  },
  {
    /*
     * ── INI PERNAH SALAH ────────────────────────────────────────────────
     * Sampai 2026-12-05 bagian ini berbunyi "Kalau Anda membuat akun: …
     * sesi 30 hari". Pendaftaran sudah dihapus, jadi kalimat itu menjanjikan
     * sesuatu yang tidak ada — pada halaman yang justru tugasnya menyatakan
     * apa yang disimpan. Pernyataan privasi yang tidak cocok dengan kenyataan
     * lebih buruk daripada tidak ada pernyataan.
     */
    judul: "Aplikasi tidak punya akun",
    isi: "Anda tidak membuat akun untuk membaca aplikasi ini, dan tidak ada kata sandi yang kami simpan. Yang tersisa hanyalah akun pengelola dashboard — sedikit orang, dipisahkan sepenuhnya dari aplikasi — dan kata sandinya diacak dengan scrypt sehingga tidak dapat dibaca kembali, termasuk oleh kami.",
  },
  {
    judul: "Kalau Anda mengirim kontribusi",
    isi: "Kiriman disimpan di antrean kurasi bersama nomor tiket dan sidik SHA-256 isinya. Sidik itu dipakai untuk membuktikan kiriman tidak diubah sejak diterima. Isi kiriman dibaca kurator manusia sebelum diputuskan.",
  },
  {
    judul: "Kalau Anda mencatat pengetahuan adat",
    isi: "Catatan Pusaka yang ditandai sakral tidak pernah ditampilkan di daftar publik — hanya keberadaannya. Pengetahuan yang berasal dari satu komunitas tidak boleh dipakai secara komersial tanpa persetujuan komunitas itu, sesuai UU 11/2013 dan Protokol Nagoya.",
  },
];

const BATAS_BAGIAN = [
  {
    bagian: "Isi korpus",
    keadaan: "Sungguhan dan bersitasi",
    rinci: `${FLORA.length} spesies, ${MANUSCRIPTS.length} naskah, ${RECIPES.length} resep, ${CITATIONS.length} sitasi — semuanya dapat ditelusuri ke sumbernya.`,
  },
  {
    bagian: "Pengenalan lewat foto",
    keadaan: "Terbatas",
    rinci:
      "Mengukur ciri yang terlihat (warna, bentuk, tepi, pertulangan) dan memberi kandidat. Bukan model terlatih; spesies yang fotonya hampir kembar tidak akan terpisah.",
  },
  {
    bagian: "Harga komoditas",
    keadaan: "Contoh",
    rinci:
      "Angka acuan yang disusun untuk menguji tampilan, bukan harga pasar hari ini. Halaman itu menyebutkannya sendiri.",
  },
  {
    bagian: "Rantai bets & QR kemasan",
    keadaan: "Contoh",
    rinci:
      "Tujuh tahapnya nyata sebagai rancangan, tetapi kode bets yang ada adalah data uji, bukan kemasan yang beredar.",
  },
  {
    bagian: "Sertifikat provenans",
    keadaan: "Sungguhan untuk entri yang ada",
    rinci:
      "Sidik SHA-256 dihitung dari isi entri dan dapat diperiksa ulang kapan pun.",
  },
];

const PRIVASI = [
  "Kami tidak menjual data siapa pun. Tidak ada iklan, tidak ada pembagi data.",
  "Anda dapat meminta salinan seluruh data Anda, dan minta dihapus. Alamatnya ada di bawah.",
  "Kontribusi yang sudah terbit sebagai varian lisan tetap menyebut nama Anda kecuali Anda meminta sebaliknya.",
  "Catatan sakral tidak dapat dihapus dari buku oleh siapa pun selain komunitas pemiliknya.",
];

export default function KebijakanPage() {
  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Kebijakan" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Syarat, privasi & batas"
        title="Apa yang kami simpan, dan apa yang masih contoh"
        stats={[
          { value: FLORA.length, label: "Spesies", hint: "nama & morfologi" },
          { value: RECIPES.length, label: "Resep", hint: "bahan & takaran" },
          {
            value: MANUSCRIPTS.length,
            label: "Naskah",
            hint: "judul & kustodian",
          },
          { value: CITATIONS.length, label: "Sitasi", hint: "bertier bukti" },
        ]}
      >
        Halaman ini ada bukan untuk melindungi kami dari tuntutan, melainkan
        supaya Anda tahu persis apa yang Anda berikan ketika memberi. Kalau ada
        bagian yang belum jujur di sini, itu kesalahan kami.
      </ModuleHeader>

      <section aria-labelledby="data" className="space-y-2.5">
        <h2 id="data" className="text-sm font-extrabold text-deep">
          Data Anda
        </h2>
        <ul className="grid gap-2.5 md:grid-cols-2">
          {DATA_SAYA.map((d) => (
            <li
              key={d.judul}
              className="rounded-card border border-line/80 bg-white p-4"
            >
              <p className="text-[13px] font-extrabold text-deep">{d.judul}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                {d.isi}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="batas" className="space-y-2.5">
        <h2 id="batas" className="text-sm font-extrabold text-deep">
          Bagian mana yang sungguhan, bagian mana yang contoh
        </h2>
        <p className="text-[12px] text-muted">
          Ini tabel yang paling ingin kami sembunyikan, dan justru karena itu
          ditaruh di depan.
        </p>
        <div className="overflow-x-auto rounded-card border border-line/80 bg-white">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-line/70 text-[10px] tracking-wide text-muted uppercase">
                <th scope="col" className="px-4 py-2.5 font-extrabold">
                  Bagian
                </th>
                <th scope="col" className="px-4 py-2.5 font-extrabold">
                  Keadaan
                </th>
                <th scope="col" className="px-4 py-2.5 font-extrabold">
                  Rincian
                </th>
              </tr>
            </thead>
            <tbody>
              {BATAS_BAGIAN.map((b) => (
                <tr
                  key={b.bagian}
                  className="border-b border-line/50 last:border-0 align-top"
                >
                  <td className="px-4 py-2.5 font-bold text-deep">
                    {b.bagian}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={
                        b.keadaan === "Sungguhan dan bersitasi" ||
                        b.keadaan.startsWith("Sungguhan")
                          ? "nf-badge bg-ok-soft text-ok"
                          : b.keadaan === "Contoh"
                            ? "nf-badge bg-warn-soft text-warn"
                            : "nf-badge bg-info-soft text-info"
                      }
                    >
                      {b.keadaan}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-muted">{b.rinci}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-labelledby="janji"
        className="rounded-card border border-leaf/30 bg-leaf/5 p-4"
      >
        <h2 id="janji" className="text-sm font-extrabold text-deep">
          Empat janji soal data
        </h2>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-ink/85">
          {PRIVASI.map((p) => (
            <li key={p} className="flex gap-2">
              <span aria-hidden="true" className="text-leaf">
                •
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="medis"
        className="rounded-card border-2 border-danger/30 bg-danger-soft/40 p-4"
      >
        <h2 id="medis" className="text-sm font-extrabold text-deep">
          Bukan pengganti tenaga kesehatan
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/85">
          Seluruh isi NUSAFLORA bersifat edukasi. Tidak ada bagian di sini yang
          boleh dipakai untuk mendiagnosis atau mengobati diri sendiri. Bila
          terjadi keracunan atau gejala berat, hubungi <strong>119</strong> atau
          fasilitas gawat darurat terdekat — jangan menunggu membaca halaman ini
          sampai habis.
        </p>
      </section>

      <section
        aria-labelledby="kontak"
        className="rounded-card border border-line/80 bg-cream/60 p-4"
      >
        <h2 id="kontak" className="text-sm font-extrabold text-deep">
          Menghubungi kami
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Permintaan salinan atau penghapusan data, pertanyaan lisensi, dan
          laporan isi yang keliru dapat dikirim ke{" "}
          <span className="font-mono text-[11px] font-bold text-deep">
            privasi@nusaflora.id
          </span>
          . Untuk urusan komersial, ketentuannya ada di{" "}
          <Link href="/pusaka" className="font-bold text-leaf underline">
            NUSA-PUSAKA
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
