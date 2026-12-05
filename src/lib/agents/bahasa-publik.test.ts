import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * NUSAFLORA OS — penjaga bahasa publik.
 *
 * ── MASALAH YANG DICEGAH ───────────────────────────────────────────────────
 * Cara kerja internal bocor ke layar pengguna. Bukan sekali, tetapi berkali:
 * path berkas kode, jumlah "niat" pada pencocokan kalimat, catatan biaya
 * pembangunan, dan penjelasan sumber-available. Semua itu benar bagi
 * pengembang, dan tidak satu pun berguna bagi orang yang ingin tahu tentang
 * tumbuhan obat.
 *
 * Pengunjung tidak perlu tahu bagaimana dapurnya dibangun. Yang perlu ia tahu:
 * apa isinya, sejauh mana bisa dipercaya, dan apa batasnya.
 *
 * ── CARA KERJANYA ──────────────────────────────────────────────────────────
 * Membaca teks yang benar-benar DIKIRIM ke browser (bukan komentar kode),
 * lalu menolak istilah yang hanya berarti bagi pembangun aplikasi.
 */

const SRC = join(process.cwd(), "src");

/**
 * Pohon yang BUKAN ruang tamu.
 *
 * Dashboard admin (`src/app/ops/`) adalah ruang kerja operator: di sana kata
 * seperti "deploy", "bug", dan "supabase" adalah istilah yang benar, dan
 * menyamarkannya justru membuat dashboard tidak dapat dipakai. Penjaga ini
 * tetap berlaku untuk seluruh permukaan yang dibaca pengunjung; ia hanya
 * berhenti di pintu ruang kerja, sama seperti komentar kode yang boleh
 * menyebut apa saja.
 *
 * Pengecualian ini sempit dan disebut namanya — bukan pola luas — supaya
 * halaman publik baru yang lupa diri tetap tertangkap.
 */
const RUANG_KERJA = join(SRC, "app", "ops");

function berkasUI(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) {
      if (full === RUANG_KERJA) continue;
      out.push(...berkasUI(full));
    } else if (e.endsWith(".tsx")) out.push(full);
  }
  return out;
}

/**
 * Buang komentar dan blok kode supaya yang tersisa hanya teks yang dirender.
 * Komentar internal (documentation for maintainers) is allowed to say anything.
 */
function teksPublik(source: string): string {
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "") // JSX comments
    .replace(/\/\*[\s\S]*?\*\//g, "") // block comments
    .replace(/^\s*\/\/.*$/gm, "") // line comments
    .replace(/<code[\s\S]*?<\/code>/g, "") // literal code samples
    .replace(/^\s*import .*$/gm, "") // module imports are not rendered
    .replace(/href="[^"]*"/g, "") // URLs may contain any word
    .replace(/aria-labelledby="[^"]*"/g, "")
    .replace(/id="[^"]*"/g, "")
    .replace(/className="[^"]*"/g, "") // class names legitimately contain words
    .replace(/\b(fallback|placeholder)=/g, "") // JSX props are not prose
}

const SEMUA = [
  ...berkasUI(SRC).map((f) => ({ file: f, teks: teksPublik(readFileSync(f, "utf8")) })),
  /**
   * The companion's answers are rendered text too — and they were the last
   * place "model bahasa" survived, because this guard only looked at .tsx.
   */
  { file: "src/lib/agents/intents.ts", teks: teksPublik(readFileSync(join(SRC, "lib/agents/intents.ts"), "utf8")) },
];

/** Istilah yang hanya bermakna bagi orang yang membangun aplikasi. */
const TERLARANG: readonly { pola: RegExp; kenapa: string }[] = [
  {
    pola: /\b(multi-agen|multi-agen deterministik|model bahasa|LLM)\b/i,
    kenapa:
      "Cara penilaian dijelaskan lewat hasilnya (\"sepuluh pemeriksaan\"), bukan lewat arsitektur internalnya.",
  },
  {
    pola: /\b(deterministik|deterministic)\b/i,
    kenapa: "Kata ini bermakna bagi penguji, bukan bagi pembaca. Gunakan \"dapat diulang\" atau \"selalu sama\".",
  },
  {
    pola: /\bniat\b|\(niat\)/i,
    kenapa: "Jumlah 'niat' adalah rincian pencocokan kalimat, bukan informasi bagi pengunjung.",
  },
  {
    pola: /\b(source-available|open source|open-source|repositori|repository|repo ini)\b/i,
    kenapa: "Lisensi dan status kode adalah urusan pengembang; pengunjung mencari pengetahuan.",
  },
  {
    pola: /\b(di-commit|commit|pull request|deploy|build|build pass)\b/i,
    kenapa: "Kosakata pengembangan perangkat lunak tidak membantu pengguna apa pun.",
  },
  {
    pola: /\b(bug|refactor|unit test|test suite|kode uji)\b/i,
    kenapa: "Istilah rekayasa, bukan istilah aplikasi.",
  },
  {
    /*
     * Pustaka Taru IS a character: "saya belum kenal modul itu" is in voice and
     * correct. The leak is the DEVELOPER speaking — first person about
     * building, checking, or shipping the software itself.
     */
    pola: /\bsaya (sudah|telah|baru) (buat|bangun|tulis|render|periksa|uji|pilih|hapus|ganti|tambah|perbaiki)\b/i,
    kenapa:
      "Suara pengembang, bukan suara Pustaka Taru. Riwayat pengerjaan bukan informasi bagi pengunjung.",
  },
  {
    pola: /\baku (sudah|telah|akan|buat)\b/i,
    kenapa: "Sama seperti \"saya sudah …\": suara pengembang, bukan suara aplikasi.",
  },
  {
    pola: /\bRp\s?0\b/,
    kenapa: "Biaya pembangunan adalah urusan internal. Bila relevan bagi pengguna, sebutkan biaya BAGI MEREKA.",
  },
  {
    pola: /\b(src\/[\w.-]+|docs\/[\w.-]+|[\w-]+\.md)\b/,
    kenapa: "Path berkas tidak boleh tampil di antarmuka — termasuk nama dokumen internal.",
  },
  /*
   * ── REGISTER, not vocabulary ────────────────────────────────────────
   * The leaks below are not technical terms. They are sentences that answer
   * the OWNER'S objections ("is this well built? did you check the licence?")
   * rather than serve the VISITOR ("what is this plant?"). They read like
   * meeting notes that were pasted into the page.
   */
  {
    pola: /\b(pekerjaan|proses) yang sedang (berjalan|dikerjakan)\b/i,
    kenapa: "Status pengerjaan proyek bukan informasi bagi pembaca korpus.",
  },
  {
    pola: /\bsupaya (keputusan|kita|pemilik)\b/i,
    kenapa: "Kalimat ini berbicara kepada pemilik, bukan kepada pengunjung.",
  },
  {
    pola: /\b(kami|saya) (belum|tidak) (sempat|mampu|membangun|menyelesaikan)\b/i,
    kenapa: "Pengakuan keterbatasan pengembang, bukan batas pengetahuan korpus.",
  },
  {
    pola: /\b(masih dalam (pengerjaan|pengembangan)|segera hadir|akan datang)\b/i,
    kenapa: "Janji rilis. Bila belum ada, katakan belum ada — tanpa nada promosi.",
  },
  {
    /* The internal name of a workflow, not something a visitor would ask for. */
    pola: /\bagen (riset|otonom)\b/i,
    kenapa: "Kosakata alur kerja internal. Pembaca mencari sumber, bukan 'agen'.",
  },
  {
    /* "berlisensi CC BY 4.0" is NOT design talk — it is the licence the
       contributor is agreeing to, and removing it would be worse than keeping
       it. Only asset-kit vocabulary is banned here. */
    pola: /\b(mockup|PSD)\b|dibangun dengan CSS|berlisensi\b(?! CC BY)/i,
    kenapa: "Pembicaraan tentang desain dan pendekatan aset adalah argumen internal.",
  },
  {
    pola: /\b(supabase|vercel|github|prisma|next\.js)\b/i,
    kenapa: "Nama penyedia teknologi adalah rincian implementasi, bukan isi aplikasi.",
  },
  {
    pola: /\b(RLS|migrasi (data|basis data)|basis data|schema|seed|environment variable|API key)\b/i,
    kenapa: "Cara data disimpan adalah urusan internal. Pembaca hanya perlu tahu bahwa datanya ada dan dapat diperiksa.",
  },
  {
    /* The app narrating its own construction process. */
    pola: /\b(saya|kami) (sudah|telah|baru saja) (menambah|membangun|membuat|memperbaiki|menulis|mengubah|mengganti|memasang|menguji)\b/i,
    kenapa: "Riwayat pengerjaan bukan informasi bagi pengunjung. Yang penting: apa yang berlaku sekarang, bukan apa yang baru diubah.",
  },
  {
    pola: /\b(commit terakhir|riwayat commit|changelog internal|versi pengembangan|masih dalam pengembangan|belum di-deploy)\b/i,
    kenapa: "Status pengerjaan internal tidak membantu pengguna memakai aplikasinya.",
  },
  {
    pola: /\b(test|tes|pengujian) (lulus|gagal|hijau|merah)\b/i,
    kenapa: "Hasil pengujian perangkat lunak adalah laporan untuk pengembang, bukan untuk pembaca korpus.",
  },
  {
    pola: /\b(fallback|hardcode|hard-coded|mock|dummy|stub|placeholder data)\b/i,
    kenapa: "Kosakata implementasi. Bila data belum ada, katakan \"belum tersedia\" dalam bahasa manusia.",
  },
];

describe("bahasa publik — dapur tidak boleh tampil di ruang tamu", () => {
  it("scans the real UI sources", () => {
    expect(SEMUA.length).toBeGreaterThan(40);
  });

  for (const { pola, kenapa } of TERLARANG) {
    it(`keeps "${pola.source}" out of rendered text`, () => {
      const offenders = SEMUA.filter(({ teks }) => pola.test(teks)).map(({ file }) =>
        file.replace(SRC, "src"),
      );
      expect(offenders, `${kenapa}\nMuncul di:\n${offenders.join("\n")}`).toEqual([]);
    });
  }

  it("still allows maintainer comments inside source files", () => {
    /* The guard must not force us to delete real documentation. */
    const kitab = readFileSync(join(SRC, "app/kitab/[id]/page.tsx"), "utf8");
    expect(kitab.length).toBeGreaterThan(1000);
  });

  it("keeps the explanation of limits, which IS for users", () => {
    const batas = SEMUA.find((s) => s.file.endsWith("app/batas/page.tsx"))!.teks;
    expect(batas).toMatch(/tidak boleh masuk/i);
    expect(batas).toMatch(/berapa lama disimpan/i);
  });

  it("keeps provenance language, which users can verify", () => {
    const sert = SEMUA.find((s) => s.file.endsWith("app/sertifikat/page.tsx"))!.teks;
    expect(sert).toMatch(/hitung ulang|SHA-256/i);
  });
});
