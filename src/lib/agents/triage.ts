/**
 * NUSAFLORA OS — Differential Triage (Pohon Keputusan Gejala).
 *
 * ── WHAT THIS IS ───────────────────────────────────────────────────────────
 * A deterministic decision tree that takes a symptom, a body-part route and a
 * patient group, then returns: the RED FLAGS that mean "go to a hospital now",
 * and only *after* that, the traditional preparations that the corpus records
 * for the same presentation.
 *
 * ── THE ORDERING IS THE FEATURE ────────────────────────────────────────────
 * Every commercial wellness app puts the remedy first and the warning in the
 * footer. That ordering is what kills people. Here the red-flag block is a
 * separate, mandatory, non-collapsible object that the UI renders above any
 * recipe. A user who reads only the top of the page still learns when to stop
 * self-treating.
 *
 * ── WHAT IT IS NOT ─────────────────────────────────────────────────────────
 * Not a diagnosis. Not a triage score validated against clinical outcomes.
 * It is a **literacy tool** built from published red-flag guidance (WHO
 * IMCI-style danger signs, poisoning first aid, snakebite protocol) plus the
 * corpus. Every branch states its basis.
 */

import { RECIPES, type Recipe } from "@/lib/codex/recipes";

export type BodyRoute = "kulit" | "mulut" | "perut" | "napas" | "kepala" | "sendi" | "luka";
export type PatientGroup = "dewasa" | "anak" | "bayi" | "hamil";

export interface RedFlag {
  readonly sign: string;
  readonly means: string;
  readonly action: string;
  readonly basis: string;
}

export interface TriageNode {
  readonly id: string;
  readonly symptom: string;
  readonly route: BodyRoute;
  readonly keywords: readonly string[];
  /** Rendered above everything else. Never empty. */
  readonly redFlags: readonly RedFlag[];
  /** When set, the UI must not show recipes at all. */
  readonly blockedFor?: readonly PatientGroup[];
  readonly blockReason?: string;
  readonly advice: string;
  readonly recipeMatcher: (r: Recipe) => boolean;
}

const UNIVERSAL: RedFlag = {
  sign: "Kejang, tidak sadar, sulit dibangunkan, atau sesak napas berat",
  means: "Kegawatan medis, apa pun penyebabnya",
  action: "Telepon 119 atau bawa ke IGD terdekat sekarang. Jangan menunggu.",
  basis: "Danger signs WHO/IMCI; protokol kegawatan umum",
};

export const TRIAGE_NODES: readonly TriageNode[] = [
  {
    id: "tri-kulit-gatal",
    symptom: "Gatal, ruam, atau bercak di kulit",
    route: "kulit",
    keywords: ["gatal", "ruam", "panu", "kurap", "biang keringat", "bercak", "kudis"],
    redFlags: [
      {
        sign: "Ruam menyebar cepat disertai demam, atau ada nanah dan garis merah menjalar",
        means: "Kemungkinan infeksi bakteri (selulitis) atau infeksi sistemik",
        action: "Ke dokter hari ini. Jangan ditutup dengan ramuan.",
        basis: "Red flag infeksi kulit",
      },
      {
        sign: "Bengkak pada wajah, bibir, atau kelopak mata",
        means: "Reaksi alergi berat (anafilaksis) sedang berjalan",
        action: "DARURAT. Telepon 119 sekarang.",
        basis: "Kriteria anafilaksis",
      },
      {
        sign: "Gatal pada bayi di bawah 6 bulan",
        means: "Kulit bayi terlalu tipis untuk banyak bahan topikal",
        action: "Periksa ke bidan/dokter sebelum memakai apa pun.",
        basis: "Keamanan topikal neonatal",
      },
      UNIVERSAL,
    ],
    blockedFor: ["bayi"],
    blockReason:
      "Bayi di bawah 6 bulan tidak boleh diberi boreh, tapel, atau lulur. Kulit mereka menyerap jauh lebih banyak zat daripada kulit dewasa.",
    advice:
      "Gatal ringan tanpa tanda infeksi biasanya merespons kebersihan dan pelembap. Bila lebih dari 5 hari atau meluas, periksa.",
    recipeMatcher: (r) =>
      r.category === "luka-dan-kulit" &&
      (r.route === "luar" || r.route === "mandi") &&
      /gatal|panu|kurap|kudis|kulit|biang|lulur|boreh/i.test(r.indication + r.title),
  },
  {
    id: "tri-luka",
    symptom: "Luka, lecet, atau luka bakar ringan",
    route: "luka",
    keywords: ["luka", "lecet", "bakar", "melepuh", "tergores", "jatuh"],
    redFlags: [
      {
        sign: "Luka bakar lebih besar dari telapak tangan, atau di wajah, tangan, sendi, atau alat kelamin",
        means: "Luka bakar derajat sedang-berat",
        action: "Ke IGD. Jangan oleskan odol, kecap, mentega, atau minyak.",
        basis: "Klasifikasi luas luka bakar (rule of nines)",
      },
      {
        sign: "Luka dalam, berdarah terus, atau tampak otot/tulang",
        means: "Perdarahan dan risiko infeksi berat",
        action: "Tekan dengan kain bersih, angkat bagian luka, ke IGD.",
        basis: "Kendali perdarahan dasar",
      },
      {
        sign: "Demam setelah luka, atau nanah berbau",
        means: "Infeksi luka",
        action: "Ke dokter untuk antibiotik; jangan hanya diboreh.",
        basis: "Red flag infeksi luka",
      },
      UNIVERSAL,
    ],
    advice:
      "Langkah pertama selalu air mengalir 15–20 menit, bukan ramuan. Ramuan hanya untuk luka sangat ringan.",
    recipeMatcher: (r) =>
      r.category === "luka-dan-kulit" && /luka|bakar|melepuh|lecet|bengkak|memar|bisul/i.test(r.indication),
  },
  {
    id: "tri-gigitan",
    symptom: "Gigitan ular, serangga, atau sengatan",
    route: "luka",
    // "bisa" (racun) homograf dengan "bisa" (dapat). Kata tunggal itu membuat
    // "kamu bisa lihat?" cocok ke gigitan ular, jadi hanya "bisa ular" yang aman.
    keywords: ["ular", "gigitan", "sengat", "kalajengking", "lipan", "tawon", "bisa ular"],
    redFlags: [
      {
        sign: "Gigitan ular dengan pembengkakan, nyeri hebat, perdarahan gusi, atau kelopak mata turun",
        means: "Envenomasi sistemik",
        action:
          "Baringkan penderita, imobilisasi bagian yang tergigit sejajar jantung, JANGAN tourniquet, JANGAN sayat, segera ke IGD untuk antibisa. Catat waktu gigitan.",
        basis: "WHO Guidelines for the Prevention and Management of Snakebite Envenoming (2019)",
      },
      {
        sign: "Sesak napas, bengkak tenggorokan, atau pusing hebat setelah sengatan",
        means: "Reaksi anafilaksis terhadap bisa/venom",
        action: "DARURAT. Telepon 119. Penderita berbaring, kaki ditinggikan.",
        basis: "Kriteria anafilaksis",
      },
      {
        sign: "Sengatan di leher atau wajah, atau beberapa sengatan sekaligus",
        means: "Risiko edema jalan napas / dosis venom besar",
        action: "Ke IGD segera meski tampak ringan.",
        basis: "Protokol sengatan multiple",
      },
      UNIVERSAL,
    ],
    advice:
      "Tidak ada tumbuhan yang menetralkan bisa ular. Antivenom adalah satu-satunya terapi definitif dan hanya tersedia di fasilitas kesehatan.",
    recipeMatcher: (r) => r.category === "gigitan-racun",
  },
  {
    id: "tri-demam",
    symptom: "Demam, badan panas",
    route: "perut",
    keywords: ["demam", "panas", "menggigil", "meriang", "suhu"],
    redFlags: [
      {
        sign: "Demam lebih dari 3 hari, atau suhu di atas 39 °C",
        means: "Kemungkinan infeksi yang butuh pemeriksaan (termasuk malaria, DBD, tifoid)",
        action: "Periksa ke fasilitas kesehatan; jangan menunda dengan jamu.",
        basis: "Panduan tatalaksana demam",
      },
      {
        sign: "Demam disertai bintik merah di kulit, mimisan, atau nyeri perut hebat",
        means: "Kemungkinan demam berdarah dengue",
        action: "Ke IGD hari ini. Pantau tanda bahaya DBD.",
        basis: "Kriteria warning signs DBD (WHO)",
      },
      {
        sign: "Kaku kuduk, kejang, atau kesadaran menurun",
        means: "Kemungkinan meningitis/ensefalitis",
        action: "DARURAT. Telepon 119.",
        basis: "Danger signs neurologis",
      },
      {
        sign: "Demam pada bayi di bawah 3 bulan",
        means: "Selalu dianggap serius pada kelompok usia ini",
        action: "Ke IGD segera, jangan tunggu.",
        basis: "Panduan demam neonatus",
      },
      UNIVERSAL,
    ],
    blockedFor: ["bayi"],
    blockReason:
      "Demam pada bayi di bawah 3 bulan adalah kegawatan sampai terbukti sebaliknya. Jangan diberi ramuan apa pun sebelum diperiksa.",
    advice:
      "Demam adalah tanda, bukan penyakit. Yang diobati adalah penyebabnya. Air, istirahat, dan parasetamol sesuai dosis berat badan.",
    recipeMatcher: (r) =>
      /demam|panas|meriang/i.test(r.indication) &&
      r.route === "dalam" &&
      r.category === "penyakit-dalam",
  },
  {
    id: "tri-batuk",
    symptom: "Batuk, pilek, tenggorokan sakit",
    route: "napas",
    keywords: ["batuk", "pilek", "tenggorokan", "radang", "dahak", "flu", "hidung"],
    redFlags: [
      {
        sign: "Sesak napas, tarikan dinding dada, atau bibir kebiruan",
        means: "Gangguan napas berat (pneumonia/asma)",
        action: "DARURAT. Telepon 119.",
        basis: "Danger signs ISPA (WHO)",
      },
      {
        sign: "Batuk lebih dari 2 minggu, atau batuk berdarah",
        means: "Kemungkinan TB paru atau penyakit paru lain",
        action: "Periksa dahak di puskesmas. TB bisa diobati gratis.",
        basis: "Skrining TB nasional",
      },
      {
        sign: "Batuk pada bayi di bawah 3 bulan",
        means: "Saluran napas bayi sangat sempit; batuk bisa berarti pneumonia",
        action: "Periksa hari ini.",
        basis: "Panduan ISPA balita",
      },
      {
        sign: "Batuk pada anak tanpa henti sampai muntah atau 'whooping'",
        means: "Kemungkinan pertusis",
        action: "Periksa ke dokter; pertusis butuh antibiotik.",
        basis: "Kriteria klinis pertusis",
      },
      UNIVERSAL,
    ],
    advice:
      "Madu punya dukungan klinis untuk batuk pada anak di atas 1 tahun. Pada bayi di bawah 1 tahun madu berisiko botulisme.",
    recipeMatcher: (r) =>
      /batuk|tenggorokan|pilek|dahak/i.test(r.indication + r.title) &&
      (r.route === "dalam" || r.route === "kumur" || r.route === "hirup"),
  },
  {
    id: "tri-perut",
    symptom: "Mual, kembung, mulas, diare",
    route: "perut",
    keywords: ["mual", "muntah", "kembung", "mulas", "diare", "mencret", "masuk angin", "pencernaan"],
    redFlags: [
      {
        sign: "Diare dengan darah atau lendir, atau diare lebih dari 3 hari",
        means: "Kemungkinan disentri atau infeksi bakteri",
        action: "Ke fasilitas kesehatan. Anak-anak butuh oralit segera.",
        basis: "Panduan diare (WHO)",
      },
      {
        sign: "Mata cekung, mulut kering, kencing sangat sedikit, atau lemas",
        means: "Dehidrasi sedang-berat",
        action: "DARURAT pada anak. Beri oralit dan ke IGD.",
        basis: "Klasifikasi dehidrasi WHO",
      },
      {
        sign: "Nyeri perut kanan bawah hebat atau perut kaku",
        means: "Kemungkinan apendisitis atau peritonitis",
        action: "JANGAN diberi jamu atau pencahar. Ke IGD sekarang.",
        basis: "Abdomen akut",
      },
      {
        sign: "Muntah terus-menerus sehingga tidak bisa minum",
        means: "Risiko dehidrasi cepat",
        action: "Ke IGD untuk cairan.",
        basis: "Toleransi oral gagal",
      },
      UNIVERSAL,
    ],
    advice:
      "Masuk angin dan kembung ringan berbeda dengan abdomen akut. Bila nyeri tetap, memburuk, atau perut kaku — bukan jamu, tapi IGD.",
    recipeMatcher: (r) =>
      /kembung|mual|diare|pencernaan|mulas|masuk angin|nafsu makan|muntah/i.test(r.indication) &&
      r.route === "dalam",
  },
  {
    id: "tri-mulut",
    symptom: "Sariawan, gusi bengkak, bau mulut, sakit gigi",
    route: "mulut",
    keywords: ["sariawan", "gusi", "gigi", "mulut", "bau mulut", "radang gusi"],
    redFlags: [
      {
        sign: "Bengkak pada wajah atau rahang, atau sulit membuka mulut",
        means: "Infeksi menyebar ke ruang leher (cellulitis/fascial space infection)",
        action: "DARURAT. Ke IGD, bukan ke dokter gigi besok.",
        basis: "Red flag odontogenik",
      },
      {
        sign: "Sariawan lebih dari 2 minggu atau tidak sembuh",
        means: "Perlu evaluasi untuk lesi lain, termasuk yang perlu biopsi",
        action: "Periksa ke dokter gigi/mulut.",
        basis: "Kriteria evaluasi lesi oral persisten",
      },
      {
        sign: "Demam disertai sakit gigi berdenyut",
        means: "Abses gigi",
        action: "Butuh dokter gigi dan mungkin antibiotik; eugenol hanya meredakan.",
        basis: "Abses odontogenik",
      },
      UNIVERSAL,
    ],
    advice:
      "Kumur sirih atau cengkih meredakan nyeri untuk sementara. Sumbernya tetap harus dirawat dokter gigi.",
    recipeMatcher: (r) =>
      /sariawan|gusi|gigi|mulut/i.test(r.indication + r.title) &&
      (r.route === "kumur" || r.route === "luar"),
  },
  {
    id: "tri-pegal",
    symptom: "Pegal, nyeri sendi, nyeri otot",
    route: "sendi",
    keywords: ["pegal", "nyeri", "sendi", "otot", "linu", "kaku", "sakit pinggang"],
    redFlags: [
      {
        sign: "Sendi merah, panas, dan sangat bengkak mendadak",
        means: "Kemungkinan gout akut atau infeksi sendi",
        action: "Periksa; infeksi sendi merusak dalam hitungan hari.",
        basis: "Kriteria artritis septik",
      },
      {
        sign: "Nyeri dada menyebar ke lengan, rahang, atau punggung",
        means: "Kemungkinan serangan jantung",
        action: "DARURAT. Telepon 119. Jangan dipijat, jangan diboreh.",
        basis: "Kriteria sindrom koroner akut",
      },
      {
        sign: "Nyeri punggung dengan kelemahan tungkai atau gangguan kencing",
        means: "Kemungkinan kompresi saraf (cauda equina)",
        action: "Ke IGD segera.",
        basis: "Red flag cauda equina",
      },
      UNIVERSAL,
    ],
    advice:
      "Pegal otot ringan merespons hangat dan gerak. Jangan memijat bagian yang bengkak hebat atau dicurigai cedera.",
    recipeMatcher: (r) =>
      /pegal|linu|sendi|otot|nyeri|kaku|lelah/i.test(r.indication) &&
      (r.route === "luar" || r.route === "mandi"),
  },
  {
    id: "tri-kepala",
    symptom: "Sakit kepala, pusing, sulit tidur",
    route: "kepala",
    keywords: ["sakit kepala", "pusing", "migrain", "tidak bisa tidur", "insomnia", "sirah"],
    redFlags: [
      {
        sign: "Sakit kepala paling hebat dalam hidup Anda, mendadak seperti dipukul",
        means: "Kemungkinan perdarahan subaraknoid",
        action: "DARURAT. Telepon 119.",
        basis: "Kriteria thunderclap headache",
      },
      {
        sign: "Sakit kepala dengan demam dan leher kaku",
        means: "Kemungkinan meningitis",
        action: "DARURAT. Ke IGD sekarang.",
        basis: "Trias meningitis",
      },
      {
        sign: "Sakit kepala dengan kelemahan separuh badan, bicara pelo, atau pandangan ganda",
        means: "Kemungkinan stroke",
        action: "DARURAT. Catat waktu mulai. Telepon 119.",
        basis: "Kriteria FAST stroke",
      },
      UNIVERSAL,
    ],
    advice:
      "Sakit kepala tegang membaik dengan tidur dan hidrasi. Sakit kepala yang tidak biasa atau berulang perlu diperiksa.",
    recipeMatcher: (r) => /kepala|pusing|tidur|sirah|migrain/i.test(r.indication),
  },
  {
    id: "tri-wanita",
    symptom: "Nyeri haid, keputihan, keluhan kewanitaan",
    route: "perut",
    keywords: ["haid", "menstruasi", "keputihan", "wanita", "nifas", "nyeri haid"],
    redFlags: [
      {
        sign: "Perdarahan haid sangat banyak (ganti pembalut tiap jam) atau pingsan",
        means: "Perdarahan berat, anemia akut",
        action: "Ke IGD.",
        basis: "Klasifikasi perdarahan uterus abnormal",
      },
      {
        sign: "Keputihan berbau menyengat, gatal, atau berwarna kuning-hijau",
        means: "Infeksi yang memerlukan pengobatan, bukan jamu",
        action: "Periksa ke dokter/bidan.",
        basis: "Kriteria vaginosis/infeksi",
      },
      {
        sign: "Demam setelah melahirkan, atau perdarahan nifas berbau",
        means: "Kemungkinan infeksi nifas (sepsis)",
        action: "DARURAT. Ke IGD.",
        basis: "Red flag nifas",
      },
      UNIVERSAL,
    ],
    advice:
      "Kunyit asam untuk nyeri haid adalah tradisi kuat dan relatif aman. Nyeri haid yang memburuk tiap bulan perlu evaluasi (kemungkinan endometriosis).",
    recipeMatcher: (r) => /haid|wanita|keputihan|nifas/i.test(r.indication),
  },
];

export interface TriageResult {
  readonly query: string;
  readonly node: TriageNode | null;
  readonly group: PatientGroup;
  readonly blocked: boolean;
  readonly redFlags: readonly RedFlag[];
  readonly advice: string;
  readonly recipes: readonly Recipe[];
  readonly disclaimer: string;
}

/** Match a free-text symptom to the closest node, deterministically. */
export function triage(query: string, group: PatientGroup = "dewasa"): TriageResult {
  const q = query.toLowerCase().trim();
  const scored = TRIAGE_NODES.map((n) => {
    const hits = n.keywords.filter((k) => q.includes(k.toLowerCase())).length;
    return { node: n, score: hits };
  }).sort((a, b) => b.score - a.score);

  const best = scored[0]?.score ? scored[0].node : null;
  const blocked = Boolean(best?.blockedFor?.includes(group));
  const recipes = best && !blocked ? RECIPES.filter(best.recipeMatcher) : [];

  return {
    query,
    node: best,
    group,
    blocked,
    redFlags: best?.redFlags ?? [UNIVERSAL],
    advice: blocked ? (best?.blockReason ?? "") : (best?.advice ?? ""),
    recipes,
    disclaimer:
      "Alat literasi, bukan diagnosis. Selalu periksa tanda bahaya lebih dulu; bila ragu, hubungi tenaga kesehatan.",
  };
}

export const TRIAGE_SYMPTOMS = TRIAGE_NODES.map((n) => n.symptom);
