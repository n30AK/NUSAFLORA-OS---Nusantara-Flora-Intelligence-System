/**
 * NUSAFLORA OS — Pustaka Taru (pendamping).
 *
 * ── WHAT THIS IS ───────────────────────────────────────────────────────────
 * A grounded explainer. You ask about a plant, a recipe, a symptom, or a
 * section of the app; it answers *only* from the curated corpus, and every
 * answer names the records it came from.
 *
 * ── WHAT THIS IS NOT ───────────────────────────────────────────────────────
 * It is not a generative model and it never composes a new medical claim.
 * There is no LLM in this file. Answers are assembled from the corpus by
 * deterministic matching, which means:
 *   - it cannot hallucinate a dose, a citation, or a species;
 *   - it cannot answer a question the corpus has no record for — and it says so;
 *   - it will never tell you a remedy is safe or effective.
 *
 * The trade is deliberate. A fluent model would feel more impressive and would
 * sometimes invent a contraindication that matters. For a safety-adjacent
 * domain that trade is not worth it.
 *
 * ── VOICE ──────────────────────────────────────────────────────────────────
 * The browser SpeechSynthesis API reads the same text aloud. Nothing is
 * generated for audio that was not already vetted as text.
 */

import { FLORA, FLORA_BY_ID } from "@/lib/codex/flora";
import { RECIPES, RECIPE_STATS, corpusGap } from "@/lib/codex/recipes";
import { TRIAGE_NODES, triage } from "./triage";
import { riskRegister } from "@/lib/codex/risk";
import { AGRONOMY_BY_ID } from "@/lib/codex/cultivation";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { matchSocialIntent, SOCIAL_INTENTS } from "./intents";
import { detectOutOfDomain } from "./out-of-domain";
import { isAnaphoric, resolveReference } from "./session-memory";

const manuscriptById = (id: string) => MANUSCRIPTS.find((m) => m.id === id);

export type AnswerKind =
  | "spesies"
  | "resep"
  | "gejala"
  | "konservasi"
  | "budidaya"
  | "navigasi"
  | "sapaan"
  | "identitas"
  | "cakupan"
  | "tidak-diketahui";

export interface CompanionSource {
  readonly label: string;
  readonly href: string;
}

export interface CompanionAnswer {
  readonly kind: AnswerKind;
  /** Entitas yang benar-benar dicocokkan, untuk ingatan sesi. Bukan tafsiran. */
  readonly entityId?: string | null;
  readonly entityLabel?: string | null;
  /** Sentence-case answer, safe to read aloud verbatim. */
  readonly text: string;
  /** Further lines, each backed by a record. */
  readonly details: readonly string[];
  readonly sources: readonly CompanionSource[];
  readonly href?: string;
  /** True when the corpus has nothing to say — the honest outcome. */
  readonly empty: boolean;
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();

/** Find a species by common name, local name, or scientific name. */
function findSpecies(q: string) {
  const n = norm(q);
  if (n.length < 3) return undefined;
  return FLORA.find((f) => {
    const names = [f.commonName, f.scientificName, ...f.localNames].map(norm);
    return names.some((name) => n.includes(name) || name.includes(n));
  });
}

/**
 * Find a recipe by title or ingredient name.
 *
 * `includes` on a short query is dangerous: "hai" is a substring of "wanita
 * haid", so a greeting used to return a menstrual remedy. Any query shorter
 * than 4 characters must match a whole word, not a fragment.
 */
function findRecipes(q: string) {
  const n = norm(q);
  if (n.length < 3) return [];
  const wordish = n.length < 5;
  return RECIPES.filter((r) => {
    const title = norm(r.title);
    const titleHit = wordish
      ? new RegExp(`(^|\\s)${escapeRe(n)}(\\s|$)`).test(title)
      : title.includes(n) || n.includes(title);
    if (titleHit) return true;
    if (n.length < 4) return false;
    return r.ingredients.some((i) => {
      const ing = norm(i.name);
      return wordish
        ? new RegExp(`(^|\\s)${escapeRe(n)}(\\s|$)`).test(ing)
        : ing.includes(n);
    });
  }).slice(0, 4);
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Kesenjangan korpus dihitung, bukan diketik.
 *
 * Sebelumnya jawabannya berbunyi "4.251 … 101 dikurasi — 2,4%" dan terus
 * begitu setelah korpus mencapai 108 resep. Angka yang diucapkan pendamping
 * harus berasal dari data yang sama dengan halaman /data, atau ia berbohong
 * dengan suara sendiri.
 */
const GAP = corpusGap(MANUSCRIPTS);
/** Tiga naskah pemasok kesenjangan terbesar, diurutkan menurut deklarasi. */
const TOP_GAP = [...GAP.rows]
  .sort((a, b) => b.declared - a.declared)
  .slice(0, 3);

const NAV_INTENTS: readonly {
  re: RegExp;
  text: string;
  details?: readonly string[];
  href: string;
  label: string;
}[] = [
  // Kesenjangan korpus diperiksa SEBELUM niat "resep" yang generik: pertanyaan
  // "kok cuma segini resep?" lebih spesifik daripada "tunjukkan resep", dan
  // jawabannya bukan daftar resep.
  {
    re: /(cuma|hanya) (sedikit|segini|seratus|\d{2,5})|korpus (ini )?(lengkap|belum)|berapa (resep )?yang belum|kesenjangan|kawruh (punya |memuat )?berapa|centhini (punya |memuat )?berapa|sudah (lengkap|semua resep)/i,
    text: `Belum lengkap: ${GAP.declared.toLocaleString("id-ID")} resep dideklarasikan tiga naskah yang menyebut jumlahnya, dan ${GAP.curated} di antaranya sudah dikurasi — ${GAP.percent.toFixed(1).replace(".", ",")}%. Naskah lain tidak menyebut jumlah, jadi tidak dihitung di sini.`,
    details: [
      `Rinciannya: ${TOP_GAP.map((r) => `${r.manuscriptTitle} ${r.declared?.toLocaleString("id-ID")} dideklarasikan / ${r.curated} dikurasi`).join(", ")}.`,
      "Naskah lain tidak menyebut jumlah sama sekali — untuk itu tidak ada angka, karena tidak kami karang.",
    ],
    href: "/pustaka-taru/cakupan",
    label: "Hitung kesenjangan korpus",
  },
  { re: /resep|ramuan|jamu/i, text: "Korpus resep berisi catatan lengkap per naskah.", href: "/resep", label: "Resep & Ramuan" },
  // "tanam" saja terlalu rakus: ia adalah substring "tanaman" (kata benda),
  // sehingga "cara scan tanaman" jatuh ke budidaya. Yang dimaksud "menanam"
  // adalah kata kerja — dan itu sudah tertangkap "menanam" serta "tanam ".
  { re: /budidaya|menanam|cara (menanam|tanam)|jarak tanam|\btanam\b|tanam (pohon|bibit|benih)/i, text: "Panduan budidaya agronomi bersitasi untuk setiap spesies.", href: "/budidaya", label: "Cara Budidaya" },
  { re: /lahan|subak|tumpang sari|sasi|terasering/i, text: "Praktik lahan non-destruktif dengan mekanisme dan metrik.", href: "/lahan", label: "Pengetahuan Lahan" },
  {
    re: /sertifikasi|provenans|ircc|nagoya|skema sertifikat/i,
    text: "Sertifikasi Digital: skema provenans DPC-1.0 yang hash-nya bisa Anda hitung ulang sendiri.",
    href: "/sertifikasi",
    label: "Sertifikasi",
  },
  {
    re: /sertifikat|dpc|hash|verifikasi (sertifikat|kode)|per (entri|spesies|resep)/i,
    text: "Sertifikat provenans DPC-1.0: hash SHA-256 yang bisa Anda hitung ulang sendiri untuk setiap spesies dan resep.",
    href: "/sertifikat",
    label: "Sertifikat (per entri)",
  },
  { re: /konservasi|kepunahan|iucn|dilindungi/i, text: "Indeks risiko konservasi flora obat.", href: "/konservasi", label: "Konservasi" },
  { re: /triage|gejala|darurat|bahaya/i, text: "Triage menampilkan tanda bahaya sebelum satu resep pun.", href: "/triage", label: "Triage Gejala" },
  { re: /interaksi|warfarin|obat/i, text: "Cek interaksi jamu dengan obat medis.", href: "/interaksi", label: "Interaksi" },
  {
    // Ditempatkan sebelum /toko supaya "batch" tidak direbut modul supply.
    re: /lacak|telusur|asal (batch|produk)|batch (nf|mana|ini|itu)|(7|tujuh) tahap|rantai bukti/i,
    text: "Lacak Asal: rantai Farm-to-Bottle tujuh tahap, dengan tahap di luar cakupan dinyatakan apa adanya.",
    href: "/lacak",
    label: "Lacak Asal — 7 Tahap",
  },
  { re: /naskah|manuskrip|centhini|kawruh/i, text: "Sepuluh naskah Nusantara yang menjadi sumber korpus.", href: "/naskah", label: "Naskah" },
  {
    re: /kontribusi|kirim|sumbang|mengirim|pengetahuan (dari )?(saya|anda)|tambah (resep|pengetahuan)|usul(kan)? (resep|data)/i,
    text: "Anda dapat mengirim pengetahuan — resep, cara budidaya, atau koreksi — melewati tiga gerbang kurasi.",
    href: "/kontribusi",
    label: "Kontribusi Pengetahuan",
  },
  { re: /sebaran|produksi|bps/i, text: "Sebaran dan produksi komoditas per provinsi (BPS).", href: "/sebaran", label: "Sebaran" },
  {
    re: /pemerintah|dinas|brin|kemenkes|kementan|regulasi|kepatuhan|tkdl|abs|copotb|izin edar|dashboard/i,
    text: "Dashboard Pemerintah: ringkasan katalog, kepatuhan TKDL/ABS, integritas rantai pasok, dan rekam proses data — untuk BRIN, Kemenkes, Kementan.",
    href: "/pemerintah",
    label: "Dashboard Pemerintah",
  },
  {
    // "harga" sendirian terlalu rakus: "berapa harga bitcoin" bukan urusan
    // modul ini. Harga hanya mengarah ke TANIA bila yang ditanyakan adalah
    // komoditas yang memang ada di panelnya.
    re: /\btania\b|kontrak|petani|pasar (komoditas|herbal|tani)|harga (kunyit|jahe|sambiloto|temulawak|kopi|kelor|pala|cendana|komoditas|acuan)|panen (harga|nilai)|jual (hasil|panen)|pembayaran (kontrak|panen)/i,
    text: "NUSA-TANIA: panel harga acuan komoditas, tren 14 hari, dan tawaran kontrak pabrik dengan estimasi pembayaran. Harganya data contoh yang bertanggal, bukan siaran langsung.",
    href: "/tania",
    label: "NUSA-TANIA (harga contoh, bertanggal)",
  },
  {
    re: /mitra|pendanaan|modal|investor|hibah|dana|kemitraan|tiket|pinjaman|grant/i,
    text: "Direktori pendanaan: 17 program nyata, dipilah menurut tahap. Tidak ada afiliasi dan tidak ada jaminan lolos.",
    href: "/mitra",
    label: "Direktori Pendanaan",
  },
  {
    re: /scan|pindai|kamera|herba-scan|kenali (tumbuhan|tanaman|daun)|identifikasi (tumbuhan|tanaman)|deteksi (tumbuhan|tanaman)/i,
    text: "Herba-Scan: pengenalan lewat kamera. Hasilnya dugaan yang bisa diperiksa, bukan kepastian.",
    href: "/scan",
    label: "Herba-Scan",
  },
  {
    re: /metodologi|cara (kerja|kami) (menyusun|bekerja)|bagaimana data (ini )?(disusun|dikumpulkan)|standar bukti|kenapa (kami )?(percaya|yakin)|pusat navigasi/i,
    text: "Pusat navigasi dan metodologi: bagaimana korpus disusun, batas bukti, dan sikap terhadap klaim.",
    href: "/saya",
    label: "Pusat navigasi & metodologi",
  },
  {
    re: /(profil|daftar|koleksi|sebaran|semua) spesies|taksonomi (lengkap|spesies)|dbh|herbarium|spesies apa saja/i,
    text: "Profil Spesies: taksonomi dan sebaran per spesies, terpisah dari monograf obat di kitab.",
    href: "/spesies",
    label: "Profil Spesies",
  },
  {
    re: /(^|\s)profil(\s|\?|$)|aksesibilitas|ukuran (huruf|teks)|kontras pengaturan|pengaturan (tampilan|teks|aplikasi)|tema gelap|dark mode/i,
    text: "Profil & Aksesibilitas: ukuran teks, kontras, dan pengaturan tampilan, termasuk animasi yang dimatikan bila sistem memintanya.",
    href: "/profil",
    label: "Profil & Aksesibilitas",
  },
  {
    re: /jelajah|graf|peta (korpus|keterkaitan)|keterkaitan|hubungan antar/i,
    text: "Jelajah Korpus: peta graf yang menghubungkan naskah, resep, dan flora — untuk melihat bagaimana satu catatan bertemu catatan lain.",
    href: "/jelajah",
    label: "Jelajah Korpus",
  },
  {
    re: /kingdom|tujuh kingdom|taksonomi|famili|klasifikasi/i,
    text: "Tujuh Kingdom: klasifikasi flora obat dari medika hingga gulma.",
    href: "/kingdom",
    label: "Tujuh Kingdom",
  },
  {
    re: /riset|agen riset|otonom|antrean (pengetahuan|kurasi)|usulan sumber/i,
    text: "Antrean Penelusuran Sumber: daftar sumber yang sedang dicari untuk menutup celah korpus. Tidak ada yang masuk ke kitab tanpa diperiksa kurator.",
    href: "/riset",
    label: "Agen Riset",
  },
  {
    re: /data terbuka|dataset|json|ekspor|unduh data|cc by|lisensi data/i,
    text: "Data Terbuka: tujuh dataset JSON berskema — flora, resep, naskah, sitasi, budidaya, sebaran, risiko. Lisensi data CC BY 4.0.",
    href: "/data",
    label: "Dataset Terbuka",
  },
  {
    re: /pusaka|adat|sakral|fpic|bagi hasil|pengetahuan (komunitas|tradisional)|tkdl/i,
    text: "NUSA-PUSAKA: registri pengetahuan sakral dengan FPIC dan bagi hasil. Jalur ini berbeda dari kontribusi publik — pengetahuan komunal tidak boleh dikirim lewat formulir.",
    href: "/pusaka",
    label: "NUSA-PUSAKA",
  },
  {
    re: /toko|supply|bets|neraca massa|offtake|farm-to-bottle|qr kemasan/i,
    text: "NUSA-SUPPLY / Farm-to-Bottle: rantai bets, neraca massa, dan kontrak offtake. Data batch ditandai contoh, bukan registrasi.",
    href: "/toko",
    label: "Farm-to-Bottle",
  },
  {
    re: /regulasi|bpom|permenkes|klaim (yang )?diizinkan|dasar hukum|izin edar|tkdl|kepatuhan/i,
    text: "Regulasi & BPOM: dasar hukum label dan batas klaim yang diizinkan. Data statis dan bertanggal.",
    href: "/pemerintah",
    label: "Regulasi & BPOM",
  },
  {
    // "hari ini" is excluded on purpose: it is a time adverb in
    // "berapa harga kunyit hari ini", which must remain a refusal.
    re: /penelusuran (hari ini|harian)|apa yang baru|tiap hari ini|mulai dari mana|bingung (mulai|mau mulai)|belum tahu harus (baca|mulai)/i,
    text: "Penelusuran Hari Ini: satu resep dan satu tumbuhan dipilih oleh tanggal, dengan keterangan apakah keduanya benar-benar berhubungan.",
    href: "/telusur",
    label: "Penelusuran Hari Ini",
  },
  {
    re: /batas|kuota|privasi|data pribadi|nik|kebijakan data|berapa (banyak|boleh) (kirim|simpan)|retensi/i,
    text: "Batas Penyimpanan: apa yang boleh masuk, apa yang dilarang sama sekali, dan berapa lama disimpan. Setiap batas menyebut alasannya.",
    href: "/batas",
    label: "Batas Penyimpanan",
  },
  {
    re: /\bcari\b|pencarian|telusuri (korpus|semua)|search/i,
    text: `Cari Korpus: pencarian di ${FLORA.length} spesies, ${RECIPES.length} resep, dan ${MANUSCRIPTS.length} naskah. Hasilnya menyebutkan di mana kata kunci ditemukan — dan berkata tidak ada bila memang tidak ada.`,
    href: "/cari",
    label: "Cari Korpus",
  },
  {
    re: /arsip|rujukan|sumber (luar|eksternal)|video (budidaya|pembuatan|panen|dari) (partisipan|petani)|tautan (luar|eksternal)|referensi (luar|tambahan)|pustaka digital|jurnal terbuka|bacaan (tambahan|lanjutan)/i,
    text: "Arsip Rujukan: tautan yang dikurasi ke lembaga resmi, pustaka terbuka, dan pencarian video — masing-masing dengan alasan dan batasnya.",
    href: "/arsip",
    label: "Arsip Rujukan",
  },
  {
    re: /media (komunitas|galeri)|galeri|unggah( foto| gambar| video)?|upload|ilustrasi (ai|manual)|video (partisipan|proses|tutorial)|(foto|gambar) (partisipan|komunitas|tanaman)|aset digital|nft/i,
    text: "Media Komunitas: galeri foto, video, dan ilustrasi AI. Semuanya berlabel ilustratif — tidak menaikkan status bukti, dan kreasi AI dilarang di jalur identifikasi.",
    href: "/media",
    label: "Media Komunitas",
  },
  {
    re: /pamer|tampilan|mockup|desain|ui|ux|layar|tangkapan layar|screenshot/i,
    text: "Pamer: representasi layar aplikasi di dalam bingkai ponsel yang digambar dengan CSS — bukan tangkapan layar, bukan mockup berlisensi.",
    href: "/pamer",
    label: "Pamer (bentuk UI)",
  },
];

export function askCompanion(raw: string): CompanionAnswer {
  const q = raw.trim();
  if (q.length < 2) {
    return {
      kind: "tidak-diketahui",
      text: "Tanyakan nama tumbuhan, nama resep, atau keluhan. Misalnya: kunyit, atau demam.",
      details: [],
      sources: [],
      empty: true,
    };
  }

  /* 0 · Di luar domain: harga, cuaca, kebijakan, berita, ramalan.
   *
   * Diperiksa SEBELUM entitas. "Berapa harga kunyit hari ini?" memuat nama
   * spesies yang sah; tanpa urutan ini, pencocokan entitas akan menjawab
   * soal khasiat dan diam-diam mengabaikan harga — jauh lebih buruk daripada
   * menolak, karena orang mengira harganya sudah dijawab.
   *
   * Entitas tetap dicari setelahnya supaya jawabannya bisa memperkaya,
   * bukan menggantikan. */
  const ood = detectOutOfDomain(q);
  const oodEntity = ood ? findSpecies(q) : undefined;
  if (ood) {
    return {
      kind: "tidak-diketahui",
      text: ood.text,
      details: [
        ...ood.details,
        ...(oodEntity
          ? [
              `Yang saya tahu tentang ${oodEntity.commonName}: ${oodEntity.headline}. Itu khasiat, bukan harga/cuaca/kebijakan.`,
            ]
          : []),
      ],
      sources: [
        { label: ood.hrefLabel, href: ood.href },
        ...(oodEntity ? [{ label: `Monograf ${oodEntity.commonName}`, href: `/kitab/${oodEntity.id}` }] : []),
      ],
      href: ood.href,
      empty: false,
    };
  }

  /* 1 · Species — highest confidence path. */
  const sp = findSpecies(q);
  if (sp) {
    const uses = RECIPES.filter((r) => r.ingredients.some((i) => i.floraId === sp.id));
    const risk = riskRegister().find((r) => r.id === sp.id);
    const grow = AGRONOMY_BY_ID[sp.id];
    return {
      kind: "spesies",
      entityId: sp.id,
      entityLabel: sp.commonName,
      text: `${sp.commonName} (${sp.scientificName}), famili ${sp.family}. ${sp.headline}`,
      details: [
        `Bagian yang dipakai: ${sp.partsUsed.join(", ")}.`,
        `Status bukti klaim: ${sp.claimAllowed}`,
        sp.toxic ? `PERINGATAN: ${sp.contraindications.join("; ")}` : "",
        uses.length > 0 ? `Dipakai dalam ${uses.length} resep terkurasi.` : "Belum dipakai di resep terkurasi mana pun.",
        grow ? `Budidaya: ketinggian ${grow.altitude ? `${grow.altitude.min}–${grow.altitude.max} m dpl` : "belum terverifikasi"}, panen ${grow.harvestDays ? `${grow.harvestDays.min}–${grow.harvestDays.max} hari` : "belum terverifikasi"}.` : "",
        risk ? `Risiko konservasi: pita ${risk.band} (skor ${risk.score}/100, heuristik).` : "",
      ].filter(Boolean),
      sources: [
        { label: `Monograf ${sp.commonName}`, href: `/kitab/${sp.id}` },
        ...(grow ? [{ label: "Panduan budidaya", href: `/budidaya/${sp.id}` }] : []),
        { label: "Sertifikat provenans", href: `/sertifikat/cert-${sp.id}` },
      ],
      href: `/kitab/${sp.id}`,
      empty: false,
    };
  }

  /* 2 · Symptom — routes to triage, never to a diagnosis.
   *
   * Whole-word matching is mandatory here. Plain `includes` produced two
   * real bugs: "assalamualaikum" contains "mual" (nausea) and landed on the
   * stomach node, and "kamu bisa lihat?" matched the venom keyword "bisa".
   * A substring match on a medical keyword is not a semantic match. */
  const qw = new Set(norm(q).split(" ").filter(Boolean));
  const full = ` ${norm(q)} `;
  const node = TRIAGE_NODES.find((n) =>
    n.keywords.some((k) => {
      const kw = norm(k);
      return kw.includes(" ") ? full.includes(` ${kw} `) : qw.has(kw);
    }),
  );
  if (node) {
    const t = triage(node.symptom);
    return {
      kind: "gejala",
      text: `Untuk keluhan "${node.symptom}", ada ${node.redFlags.length} tanda bahaya yang harus diperiksa lebih dulu daripada resep.`,
      details: [
        node.redFlags[0] ? `Tanda bahaya pertama: ${node.redFlags[0].sign} — ${node.redFlags[0].action}` : "",
        t.recipes.length > 0
          ? `Korpus mencatat ${t.recipes.length} resep untuk keluhan ini; semuanya tradisional, bukan pengobatan.`
          : "Korpus tidak mencatat resep untuk keluhan ini.",
        "Ini bukan diagnosis. Bila ada tanda bahaya, hubungi 119.",
      ].filter(Boolean),
      sources: [
        { label: "Triage gejala", href: "/triage" },
        { label: "Cek interaksi", href: "/interaksi" },
      ],
      href: `/triage?g=${encodeURIComponent(node.symptom)}`,
      empty: false,
    };
  }

  /* 3 · Recipe — by title or ingredient. */
  const rs = findRecipes(q);
  if (rs.length > 0) {
    const r = rs[0]!;
    const m = manuscriptById(r.manuscriptId);
    return {
      kind: "resep",
      text: `${r.title} — ${r.indication}. Tercatat dari ${m?.title ?? "naskah"}.`,
      details: [
        `Bahan: ${r.ingredients.map((i) => i.name).join(", ")}.`,
        `Status bukti: ${r.clinicalStatus === "traditional_only" ? "tradisional saja, belum diuji" : "ada dukungan pra-klinis"}.`,
        `Provenans: ${r.provenance === "direct_quote" ? "kutipan langsung naskah" : r.provenance === "attributed" ? "atribusi pustaka" : "varian lisan"}.`,
        rs.length > 1 ? `Ada ${rs.length} resep lain yang menyebut bahan serupa.` : "",
      ].filter(Boolean),
      sources: [
        { label: r.title, href: `/resep/${r.id}` },
        { label: m?.title ?? "Naskah", href: `/naskah/${r.manuscriptId}` },
      ],
      href: `/resep/${r.id}`,
      empty: false,
    };
  }

  /* 4 · Navigation — helps people find the module they need. */
  const nav = NAV_INTENTS.find((n) => n.re.test(q));
  if (nav) {
    return {
      kind: "navigasi",
      text: nav.text,
      details: nav.details ?? [],
      sources: [{ label: nav.label, href: nav.href }],
      href: nav.href,
      empty: false,
    };
  }

  /* 5 · Percakapan sehari-hari.
   *
   * Sengaja diletakkan SETELAH pencocokan faktual. Kalau seseorang menulis
   * "pagi, apa itu kunyit?" maka yang dijawab adalah kunyit, bukan sapaan —
   * karena pertanyaan nyata selalu lebih berharga daripada basa-basi.
   *
   * Diletakkan SEBELUM kegagalan jujur karena sapaan bukan pertanyaan
   * faktual. Menjawab "korpus tidak punya catatan" untuk "selamat pagi"
   * secara teknis benar dan secara sosial salah. */
  const social = matchSocialIntent(q);
  if (social) {
    return {
      kind:
        social.group === "identitas"
          ? "identitas"
          : social.group === "cakupan" || social.group === "kemampuan"
            ? "cakupan"
            : "sapaan",
      text: social.text,
      details: social.details ?? [],
      sources: (social.sources ?? []).map((x) => ({ label: x.label, href: x.href })),
      href: social.sources?.[0]?.href,
      empty: false,
    };
  }

  /* 6 · Honest failure. This is a feature, not an error. */
  return {
    kind: "tidak-diketahui",
    text: "Korpus ini tidak memiliki catatan untuk pertanyaan itu, jadi saya tidak akan menjawabnya.",
    details: [
      `Korpus memuat ${FLORA.length} spesies dan ${RECIPE_STATS.total} resep terkurasi — sengaja kecil dan dapat ditelusuri, bukan besar dan tak terperiksa.`,
      "Saya tidak menyusun jawaban dari model bahasa, sehingga tidak bisa mengarang khasiat atau dosis.",
    ],
    sources: [
      { label: "Telusuri kitab", href: "/kitab" },
      { label: "Jelajah korpus", href: "/jelajah" },
    ],
    empty: true,
  };
}

export const COMPANION_DISCLAIMER =
  "Pendamping ini menjelaskan isi korpus, bukan memberi diagnosis atau resep. Ia tidak mengarang jawaban — setiap kalimat berasal dari catatan yang dapat Anda buka sendiri.";

/**
 * Example questions shown as chips, so the empty state is never a dead end.
 *
 * Deliberately mixed: two conversational, four factual. People test a chatbot
 * by saying hello first — if the chips only show botanical queries, greetings
 * look unsupported even though they are handled.
 */
export const COMPANION_PROMPTS: readonly string[] = [
  "Selamat pagi",
  "Apa kabar?",
  "Apa itu kunyit?",
  "Jampi watuk",
  "Saya demam",
  "Kamu tahu apa saja?",
];

/** Species with no recipe link yet — a real gap the companion can point out. */
export function companionCoverage() {
  const linked = new Set<string>();
  for (const r of RECIPES) for (const i of r.ingredients) if (i.floraId) linked.add(i.floraId);
  return {
    species: FLORA.length,
    speciesWithRecipes: linked.size,
    recipes: RECIPES.length,
    symptoms: TRIAGE_NODES.length,
    manuscripts: MANUSCRIPTS.length,
    /**
     * Internal only — how many conversational intents exist. Never shown in
     * the UI: "niat" is an implementation detail of the matcher, not something
     * a visitor should have to understand.
     */
    socialIntents: SOCIAL_INTENTS.length,
  };
}

export { FLORA_BY_ID };

/**
 * Jalur masuk yang dipakai UI: menyelesaikan rujukan ("nya", "itu") dengan
 * ingatan sesi SEBELUM bertanya. Tetap deterministik, tetap tanpa model bahasa.
 */
export function askWithMemory(
  question: string,
  memory: { lastEntityLabel: string | null },
): CompanionAnswer {
  const resolved =
    memory.lastEntityLabel && isAnaphoric(question)
      ? resolveReference(question, {
          turns: [],
          lastEntityId: null,
          lastEntityLabel: memory.lastEntityLabel,
        })
      : question;
  return askCompanion(resolved);
}
