import { z } from "zod";

/** Runtime contracts for every mutating endpoint. */

/**
 * Batas ukuran berkas foto yang dibaca DI PERANGKAT pengguna. Server tidak
 * lagi menerima gambar, jadi batas ini hidup di sisi klien (lihat
 * `lib/client/image.ts`) — bukan sebagai aturan API.
 */
export const MAX_SOURCE_IMAGE_BYTES = 12 * 1024 * 1024;

/**
 * Ciri yang diukur di perangkat pengguna — sekitar selusin angka, bukan
 * gambar. Bentuknya dijaga ketat: nilai di luar rentang yang mungkin ditolak,
 * dan setiap kolom wajib ada supaya pencocokan tidak diam-diam kehilangan
 * satu ciri tanpa memberi tahu siapa pun.
 */
const observationSchema = z.object({
  leafFraction: z.number().min(0).max(1),
  brownFraction: z.number().min(0).max(1),
  flowerFraction: z.number().min(0).max(1),
  flowerHue: z.enum(["purple", "yellow", "white", "red", "none"]),
  leafHue: z.enum(["dark-green", "light-green", "glossy-green", "reddish", "unknown"]),
  aspect: z.number().min(0).max(50),
  shape: z.enum(["lanceolate", "ovate", "elliptic", "oblong", "heart", "triangular"]),
  shapeCertain: z.boolean(),
  bladeSolidity: z.number().min(0).max(1),
  marginSmoothness: z.number().min(0).max(1),
  veinContrast: z.number().min(0).max(1),
  veinAlong: z.number().min(0).max(1),
  veinAcross: z.number().min(0).max(1),
  venation: z.enum(["pinnate", "parallel", "palmate"]),
  symmetry: z.number().min(0).max(1),
  smoothness: z.number().min(0).max(1),
  subjectClarity: z.number().min(0).max(1),
  usableFeatures: z.number().int().min(0).max(6),
  qualityNote: z.string().max(300),
});

export const scanSchema = z
  .object({
    imageBase64: z.string().min(64, "Foto terlalu kecil").max(9_000_000).optional(),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).optional(),
    /** Ciri dari perangkat — jalur utama, foto tidak dikirim. */
    observation: observationSchema.optional(),
    speciesId: z
      .string()
      .regex(/^sp-[a-z0-9-]+$/, "Format speciesId tidak valid")
      .optional(),
    /** Nama tumbuhan yang diketik pengguna. */
    hint: z.string().trim().min(2).max(60).optional(),
    drugs: z.array(z.string().min(2).max(60)).max(8).optional(),
  })
  .refine(
    (v) =>
      [Boolean(v.imageBase64), Boolean(v.observation), Boolean(v.speciesId)].filter(Boolean).length <= 1,
    { message: "Pilih satu cara: foto, ciri dari perangkat, atau spesies." },
  )
  .refine((v) => Boolean(v.imageBase64) || Boolean(v.observation) || Boolean(v.speciesId) || Boolean(v.hint), {
    message: "Sertakan foto, ciri, nama tumbuhan, atau speciesId.",
  });

export type ScanRequest = z.infer<typeof scanSchema>;

export const interactionSchema = z.object({
  speciesId: z
    .string()
    .regex(/^sp-[a-z0-9-]+$/, "Format speciesId tidak valid")
    .optional(),
  drugs: z
    .array(z.string().trim().min(2).max(60))
    .min(1, "Minimal satu obat")
    .max(8, "Maksimal 8 obat"),
});

export const fpicSchema = z.object({
  title: z.string().trim().min(4).max(140),
  community: z.string().trim().min(3).max(120),
  region: z.string().trim().min(3).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  knowledgeKeeper: z.string().trim().min(3).max(120),
  fpicDoc: z.string().trim().min(16).max(400),
  communityPercent: z.number().min(0).max(100),
  researchPercent: z.number().min(0).max(100),
  statePercent: z.number().min(0).max(100),
  sensitivity: z.enum(["public", "restricted", "sacred", "customary"]),
});

export const searchSchema = z.object({
  q: z.string().trim().max(80).optional(),
  kingdom: z
    .enum(["medika", "venenum", "pangan", "tani", "horti", "silva", "gulma"])
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});


/* ── Kontribusi ────────────────────────────────────────────────────────────
 * Skema klien hanya memeriksa BENTUK. Empat gerbang kurasi (batas, izin,
 * kewajaran, keamanan) dijalankan terpisah di server oleh
 * `evaluateSubmission`, supaya alasannya dapat dijelaskan satu per satu
 * kepada kontributor alih-alih menjadi satu pesan "tidak valid".
 */
export const contributionSchema = z.object({
  kind: z.enum(["resep", "budidaya", "lahan", "koreksi", "sumber"]),
  title: z.string().trim().min(6).max(140),
  plantLocalName: z.string().trim().min(3).max(80),
  floraId: z.string().trim().max(60).nullable(),
  partUsed: z.string().trim().min(2).max(120),
  preparation: z.string().trim().min(10).max(1200),
  indication: z.string().trim().min(3).max(300),
  region: z.string().trim().min(2).max(120),
  consent: z.enum(["sendiri", "penutur-izin", "komunal", "pustaka"]),
  consentNote: z.string().trim().max(600),
  sourceNote: z.string().trim().max(600),
  caveats: z.string().trim().max(600),
});

/* ── Akun ──────────────────────────────────────────────────────────────────
 * Panjang minimum kata sandi 10 (lihat alasan di account-service): NIST
 * menyarankan panjang di atas kerumitan simbol. Surel dibatasi 254 karakter
 * mengikuti RFC 5321.
 */
export const registerSchema = z.object({
  email: z.string().trim().max(254),
  password: z.string().min(1).max(200),
  name: z.string().trim().max(60),
});

export const loginSchema = z.object({
  email: z.string().trim().max(254),
  password: z.string().min(1).max(200),
});
