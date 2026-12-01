/**
 * Label bahasa manusia untuk ciri yang diukur mesin.
 *
 * Dipisahkan dari `lib/services/vision.ts` supaya modul pengukuran tetap
 * murni angka dan dapat diuji tanpa istilah tampilan; layar yang memilih
 * kata.
 */

export {
  SHAPE_LABEL,
  VENATION_LABEL,
  HUE_LABEL,
  FLOWER_LABEL,
} from "@/lib/services/vision";

import { MARGIN_LABEL, type Margin } from "@/lib/services/scan-knowledge";

/** Ubah angka kerapian tepi menjadi kata yang dapat dibaca. */
export function MARGIN_PROSE(smoothness: number): string {
  const margin: Margin =
    smoothness >= 0.78
      ? "entire"
      : smoothness >= 0.55
        ? "serrate"
        : smoothness >= 0.35
          ? "crenate"
          : "lobed";
  return MARGIN_LABEL[margin];
}
