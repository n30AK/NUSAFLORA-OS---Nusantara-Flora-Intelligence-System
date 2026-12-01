import { z } from "zod";

/** Runtime contracts for every mutating endpoint. */

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB
const BASE64_RE = /^[A-Za-z0-9+/=\r\n]+$/;

export const scanSchema = z
  .object({
    imageBase64: z.string().min(64, "Foto terlalu kecil").max(9_000_000).optional(),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).optional(),
    speciesId: z
      .string()
      .regex(/^sp-[a-z0-9-]+$/, "Format speciesId tidak valid")
      .optional(),
    drugs: z.array(z.string().min(2).max(60)).max(8).optional(),
  })
  .refine((v) => Boolean(v.imageBase64) !== Boolean(v.speciesId), {
    message: "Kirim tepat salah satu: imageBase64 atau speciesId.",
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

export function decodeBase64Image(input: string): Uint8Array {
  const clean = input.replace(/\s+/g, "");
  if (!BASE64_RE.test(clean)) {
    const err = new Error("Payload bukan base64 yang valid");
    err.name = "ValidationError";
    throw err;
  }
  const buf = Buffer.from(clean, "base64");
  if (buf.byteLength === 0) {
    const err = new Error("Payload gambar kosong");
    err.name = "ValidationError";
    throw err;
  }
  if (buf.byteLength > MAX_IMAGE_BYTES) {
    const err = new Error("Image too large");
    err.name = "PayloadTooLarge";
    throw err;
  }
  // Magic-number sniffing: refuse anything that is not a real raster image.
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp =
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP";
  if (!isJpeg && !isPng && !isWebp) {
    const err = new Error("Format gambar tidak didukung");
    err.name = "UnsupportedMediaType";
    throw err;
  }
  return new Uint8Array(buf);
}
