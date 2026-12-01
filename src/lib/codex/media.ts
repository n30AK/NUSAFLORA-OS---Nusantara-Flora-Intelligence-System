/**
 * NUSAFLORA OS — media komunitas (foto, video, kreasi AI).
 *
 * ── PRINSIP YANG MEMBENTUK BERKAS INI ──────────────────────────────────────
 * Foto dan video adalah moda bukti yang sangat kuat — dan itulah bahayanya.
 * Satu foto "kunyit" yang salah identifikasi mengajari orang hal yang salah
 * jauh lebih cepat daripada satu paragraf yang salah, karena gambar terasa
 * seperti bukti padahal belum diverifikasi siapa pun.
 *
 * Karena itu media TIDAK PERNAH menjadi bukti di aplikasi ini. Ia punya
 * tingkatnya sendiri, terpisah dari sitasi dan monograf, dan tidak bisa
 * menaikkan status bukti apa pun.
 *
 * ── TENTANG KREASI AI ──────────────────────────────────────────────────────
 * Gambar yang dihasilkan model bukan catatan tentang dunia nyata. Ia bisa
 * digambar dengan warna, bentuk, dan ciri yang salah tanpa satu pun tanda
 * bahwa itu salah. Untuk aplikasi identifikasi tumbuhan, ini bukan detail
 * kecil — ini risiko keselamatan jika orang memakainya untuk mengenali
 * tanaman obat.
 *
 * Karena itu: kreasi AI boleh dipajang sebagai ILUSTRASI, wajib berlabel, dan
 * DILARANG dipakai pada halaman identifikasi, dosis, atau keselamatan.
 */

export type MediaKind = "foto" | "video" | "ilustrasi";

export type ImageOrigin =
  /** Foto yang dibuat sendiri oleh partisipan. */
  | "foto-sendiri"
  /** Kreasi model gambar generatif. */
  | "ai-generatif"
  /** Karya tangan: sketsa, lukisan, ilustrasi manual. */
  | "ilustrasi-manual";

export type MediaUse =
  /** Boleh tampil di galeri. */
  | "galeri"
  /** Ilustrasi konteks, mis. halaman kebun. */
  | "ilustrasi"
  /** DILARANG: dipakai untuk identifikasi spesies. */
  | "identifikasi"
  /** DILARANG: dipakai untuk dosis atau keselamatan. */
  | "keselamatan";

export interface MediaSubmission {
  readonly kind: MediaKind;
  readonly origin: ImageOrigin;
  readonly title: string;
  readonly description: string;
  readonly floraId: string | null;
  readonly region: string;
  readonly credit: string;
  /** Bila origin = ai-generatif: nama alat/model yang dipakai, secara jujur. */
  readonly toolCredit: string;
  /** Partisipan menyatakan karyanya sendiri dan boleh dibagikan. */
  readonly ownWork: boolean;
  /** Bila false, media tidak bisa tampil di mana pun. */
  readonly consentToPublish: boolean;
  readonly intendedUse: MediaUse;
}

export interface MediaRule {
  readonly id: string;
  readonly passed: boolean;
  readonly reason: string;
}

export interface MediaVerdict {
  readonly rules: readonly MediaRule[];
  readonly publishable: boolean;
  readonly label: string;
  /** Tingkat bukti media ini — selalu "ilustratif", tidak pernah naik. */
  readonly evidenceTier: "ilustratif";
  readonly summary: string;
}

/**
 * Kreasi AI dilarang keras di jalur identifikasi dan keselamatan.
 * Ini bukan preferensi estetika; ini tentang orang yang memakainya untuk
 * memutuskan apakah sebuah tanaman aman dimakan.
 */
const AI_BLOCKED_USES: readonly MediaUse[] = ["identifikasi", "keselamatan"];

export function evaluateMedia(m: MediaSubmission): MediaVerdict {
  const rules: MediaRule[] = [];

  rules.push({
    id: "karya-sendiri",
    passed: m.ownWork,
    reason: m.ownWork
      ? "Partisipan menyatakan karya ini miliknya."
      : "Media harus karya sendiri. Mengunggah karya orang lain membutuhkan izin tertulis, dan jalur itu belum tersedia.",
  });

  rules.push({
    id: "izin-publikasi",
    passed: m.consentToPublish,
    reason: m.consentToPublish
      ? "Partisipan mengizinkan publikasi."
      : "Tanpa izin publikasi, media tidak dapat ditampilkan di mana pun.",
  });

  rules.push({
    id: "kredit-alat",
    passed: m.origin !== "ai-generatif" || m.toolCredit.trim().length >= 2,
    reason:
      m.origin === "ai-generatif"
        ? "Kreasi AI wajib menyebut alat atau model yang dipakai. Tidak menyebutnya membuat pembaca mengira itu foto asli."
        : "Bukan kreasi AI, tidak perlu kredit alat.",
  });

  const aiOnDangerousPath = m.origin === "ai-generatif" && AI_BLOCKED_USES.includes(m.intendedUse);
  rules.push({
    id: "ai-bukan-bukti",
    passed: !aiOnDangerousPath,
    reason: aiOnDangerousPath
      ? "Kreasi AI tidak boleh dipakai untuk identifikasi spesies atau keselamatan. Gambar model dapat salah tanpa satu pun tanda bahwa ia salah."
      : "Penggunaan tidak menyentuh jalur identifikasi atau keselamatan.",
  });

  rules.push({
    id: "spesies-disebut",
    passed: m.intendedUse === "ilustrasi" || m.floraId !== null,
    reason:
      m.floraId !== null
        ? "Spesies disebutkan, sehingga kurator dapat memeriksa kecocokannya."
        : "Galeri yang menautkan media ke spesies harus menyebut spesiesnya. Tanpa itu, foto tidak dapat diverifikasi.",
  });

  const publishable = rules.every((r) => r.passed);

  /* Label yang ditampilkan di kartu media — jujur tentang asalnya. */
  const label =
    m.origin === "ai-generatif"
      ? `Ilustrasi AI${m.toolCredit ? ` · ${m.toolCredit}` : ""}`
      : m.origin === "ilustrasi-manual"
        ? "Ilustrasi manual"
        : "Foto partisipan";

  return {
    rules,
    publishable,
    label,
    evidenceTier: "ilustratif",
    summary: publishable
      ? `Dapat tayang sebagai ${label.toLowerCase()}. Tingkat bukti: ilustratif — tidak menambah dan tidak menaikkan bukti apa pun.`
      : `Belum dapat tayang: ${rules.filter((r) => !r.passed).length} aturan belum terpenuhi.`,
  };
}

export const MEDIA_PRINCIPLES = [
  {
    t: "Media bukan bukti",
    d: "Foto dan video berlabel ilustratif. Ia tidak pernah menaikkan status bukti resep, dan tidak pernah menggantikan sitasi.",
  },
  {
    t: "Asal wajib jelas",
    d: "Setiap kartu menyebut asalnya: foto partisipan, ilustrasi manual, atau kreasi AI beserta alatnya.",
  },
  {
    t: "AI tidak menyentuh jalur keselamatan",
    d: "Kreasi AI dilarang pada halaman identifikasi spesies dan halaman dosis/keselamatan.",
  },
  {
    t: "Karya orang lain bukan milik kita",
    d: "Hanya karya sendiri yang dapat dikirim. Mengambil foto dari internet, bahkan yang tampak bebas, tidak diperbolehkan.",
  },
] as const;

/** Contoh kartu — memakai data asli, bukan gambar karangan. */
export interface MediaCard {
  readonly title: string;
  readonly label: string;
  readonly kind: MediaKind;
  readonly note: string;
}

export const MEDIA_EXAMPLES: readonly MediaCard[] = [
  {
    title: "Rimpang kunyit, kebun rumah",
    label: "Foto partisipan",
    kind: "foto",
    note: "Spesies disebutkan sehingga kurator dapat memeriksa kecocokan warna daging dan bentuk rimpang.",
  },
  {
    title: "Sketsa daun sambiloto",
    label: "Ilustrasi manual",
    kind: "ilustrasi",
    note: "Karya tangan boleh tampil di galeri; tetap berlabel ilustratif, bukan bukti.",
  },
  {
    title: "Suasana kebun talun saat pagi",
    label: "Ilustrasi AI · contoh",
    kind: "ilustrasi",
    note: "Dipakai sebagai ilustrasi suasana, bukan untuk mengenali tanaman. Alatnya disebut di kartu.",
  },
  {
    title: "Video 30 detik: cara memanen jahe",
    label: "Video partisipan",
    kind: "video",
    note: "Video proses tidak menaikkan status bukti khasiat — hanya menunjukkan cara kerja.",
  },
];
