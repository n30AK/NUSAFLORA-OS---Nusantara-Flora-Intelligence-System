/**
 * Angka korpus untuk lencana menu.
 *
 * Modul ini sengaja terpisah dari `nav.ts`: `nav.ts` diimpor komponen klien
 * (sidebar, bilah bawah), sedangkan berkas ini menarik seluruh korpus ke
 * dalam grafik modul. Kalau keduanya disatukan, satu ikon menu akan menyeret
 * 200 kB data spesies ke peramban. Pemisahan ini menjaga sidebar tetap ringan:
 * angkanya dihitung sekali di server, lalu dikirim sebagai objek kecil.
 *
 * Tidak ada angka yang ditulis tangan di sini. Setiap nilai berasal dari
 * panjang array korpus, sehingga bertambahnya spesies atau resep langsung
 * terlihat di menu.
 */

import { FLORA } from "@/lib/codex/flora";
import { RECIPES } from "@/lib/codex/recipes";
import { CITATIONS, MANUSCRIPTS } from "@/lib/codex/manuscripts";
import { FARMING_PRACTICES } from "@/lib/codex/farming";
import { AGRONOMY } from "@/lib/codex/cultivation";
import { DISTRIBUTION_STATS } from "@/lib/codex/distribution";
import { FUNDERS } from "@/lib/codex/funders";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import type { NavCounts } from "./nav";

export function navCounts(): NavCounts {
  return {
    flora: FLORA.length,
    recipes: RECIPES.length,
    manuscripts: MANUSCRIPTS.length,
    citations: CITATIONS.length,
    practices: FARMING_PRACTICES.length,
    kingdoms: KINGDOMS.length,
    funders: FUNDERS.length,
    agronomy: AGRONOMY.length,
    provinces: DISTRIBUTION_STATS.provincesWithProduction,
  };
}
