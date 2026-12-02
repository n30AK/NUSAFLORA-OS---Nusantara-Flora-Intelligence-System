import { NextResponse } from "next/server";
import { RECIPES, RECIPE_STATS } from "@/lib/codex/recipes";
import { FLORA } from "@/lib/codex/flora";
import { MANUSCRIPTS, CITATIONS } from "@/lib/codex/manuscripts";
import { AGRONOMY } from "@/lib/codex/cultivation";
import { PRODUCTION_BY_PROVINCE, OCCURRENCE } from "@/lib/codex/distribution";
import { riskRegister } from "@/lib/codex/risk";

/**
 * Machine-readable corpus export for government and research use.
 *
 * This endpoint exists because a ministry or an international reviewer should
 * not have to scrape HTML to check our claims. Every dataset carries its own
 * provenance block so that a file pulled today can still be interpreted in
 * five years: what it is, when it was generated, what it excludes, and what
 * licence it carries.
 *
 * IMPORTANT: this route never returns a figure we do not hold. Datasets that
 * would require population counts we do not have (e.g. plant numbers per
 * regency) are simply not offered.
 */

export const dynamic = "force-dynamic";

const VERSION = "1.0.0";
const GENERATED = "2026-12-01";

type Dataset = "flora" | "recipes" | "manuscripts" | "citations" | "cultivation" | "distribution" | "risk";

function envelope(name: Dataset, data: unknown, notes: string[]) {
  return {
    dataset: name,
    schemaVersion: VERSION,
    generatedAt: GENERATED,
    licence: "CC BY 4.0 untuk data; kode MIT. Sitasi wajib menyebut NUSAFLORA OS.",
    provenance: {
      curator: "NUSAFLORA OS",
      method:
        "Transkripsi dan kurasi manual bersitasi. Tidak ada angka yang dihasilkan model bahasa.",
      exclusions: notes,
    },
    recordCount: Array.isArray(data) ? data.length : undefined,
    data,
  };
}

export function GET(req: Request) {
  const url = new URL(req.url);
  const raw = url.searchParams.get("dataset");

  if (!raw) {
    return NextResponse.json({
      service: "NUSAFLORA OS — corpus export",
      schemaVersion: VERSION,
      generatedAt: GENERATED,
      available: {
        flora: `${FLORA.length} spesies`,
        recipes: `${RECIPES.length} resep`,
        manuscripts: `${MANUSCRIPTS.length} naskah`,
        citations: `${CITATIONS.length} sitasi`,
        cultivation: `${AGRONOMY.length} panduan budidaya`,
        distribution: `${PRODUCTION_BY_PROVINCE.length} baris produksi, ${OCCURRENCE.length} wilayah sebaran`,
        risk: `${FLORA.length} skor risiko konservasi`,
      },
      usage: "GET /api/export?dataset=flora",
      warning:
        "Setiap dataset menyertakan blok provenance. Jangan mengutip angka tanpa menyertakan catatan pengecualiannya.",
    });
  }

  const dataset = raw as Dataset;

  switch (dataset) {
    case "flora":
      return NextResponse.json(
        envelope(
          "flora",
          FLORA.map((f) => ({
            id: f.id,
            scientificName: f.scientificName,
            commonName: f.commonName,
            localNames: f.localNames,
            family: f.family,
            kingdoms: f.kingdoms,
            distribution: f.distribution,
            conservation: f.conservation,
            endemic: f.endemic,
            protectedId: f.protectedId,
            toxic: f.toxic,
            verified: f.verified,
            citationIds: f.citationIds,
          })),
          [
            `${FLORA.length} spesies dari perkiraan puluhan ribu tumbuhan obat Indonesia — ini sampel terkurasi, bukan sensus.`,
            "Kategori konservasi mengikuti IUCN; spesies tanpa penilaian resmi diberi kode NE.",
            "Kladifikasi kingdom adalah taksonomi fungsional aplikasi, bukan taksonomi botani formal.",
          ],
        ),
      );

    case "recipes":
      return NextResponse.json(
        envelope(
          "recipes",
          RECIPES.map((r) => ({
            id: r.id,
            title: r.title,
            manuscriptId: r.manuscriptId,
            route: r.route,
            category: r.category,
            provenance: r.provenance,
            clinicalStatus: r.clinicalStatus,
            indication: r.indication,
            ingredients: r.ingredients.map((i) => ({ floraId: i.floraId, name: i.name })),
            citationIds: r.citationIds,
            locus: r.locus ?? null,
          })),
          [
            `${RECIPE_STATS.directQuotes} resep adalah kutipan langsung; sisanya atribusi pustaka atau varian lisan.`,
            "Status klinis menggambarkan bahan utama, bukan kombinasi resepnya.",
            "Lokus naskah (tembang/kaca) hanya diisi bila kami benar-benar membacanya.",
          ],
        ),
      );

    case "manuscripts":
      return NextResponse.json(
        envelope(
          "manuscripts",
          MANUSCRIPTS.map((m) => ({
            id: m.id,
            title: m.title,
            alternateTitles: m.alternateTitles,
            kind: m.kind,
            era: m.era,
            yearApprox: m.yearApprox,
            language: m.language,
            script: m.script,
            originRegion: m.originRegion,
            digitized: m.digitized,
          })),
          [
            "Tahun bersifat perkiraan (yearApprox) karena sumber berbeda; lihat catatan ketidaksepakatan di halaman naskah.",
            "Naskah sakral yang aksesnya dibatasi dicatat keberadaannya, isinya tidak disalin.",
          ],
        ),
      );

    case "citations":
      return NextResponse.json(
        envelope(
          "citations",
          CITATIONS.map((c) => ({
            id: c.id,
            kind: c.kind,
            title: c.title,
            author: c.author,
            year: c.year,
            publisher: c.publisher,
            doi: c.doi ?? null,
            url: c.url ?? null,
            evidenceTier: c.evidenceTier,
          })),
          [
            "Tier 1 = regulasi/monografi resmi/tinjauan sistematis; Tier 5 = tradisi lisan.",
            "Tautan eksternal dapat berubah; kami tidak menjamin ketersediaan jangka panjang.",
          ],
        ),
      );

    case "cultivation":
      return NextResponse.json(
        envelope(
          "cultivation",
          AGRONOMY,
          [
            "Hanya spesies dengan pedoman resmi atau publikasi Balittro yang dipandu.",
            "Bila sumber berbeda, rentang dicatat apa adanya, bukan dirata-ratakan.",
            "Angka hasil panen bersifat rujukan, bukan jaminan.",
          ],
        ),
      );

    case "distribution":
      return NextResponse.json(
        envelope(
          "distribution",
          {
            production: PRODUCTION_BY_PROVINCE,
            occurrence: OCCURRENCE,
          },
          [
            "Produksi = luas panen komoditas BPS 2022 untuk baris yang kami transkrip; ketiadaan baris bukan nol.",
            "Sebaran = keberadaan tercatat, bukan kelimpahan atau jumlah tanaman.",
            "Tidak ada dataset publik jumlah tanaman obat per kabupaten; kami tidak menerbitkannya.",
          ],
        ),
      );

    case "risk":
      return NextResponse.json(
        envelope(
          "risk",
          riskRegister().map((r) => ({
            id: r.id,
            scientificName: r.scientificName,
            conservation: r.conservation,
            score: r.score,
            band: r.band,
            isEstimate: r.isEstimate,
            factors: r.factors,
          })),
          [
            "Ini heuristik prioritas, BUKAN penilaian IUCN. Kategori resmi tetap berlaku.",
            "Skor dibatasi agar tidak melampaui kategori IUCN resmi suatu spesies.",
            "Skor mengukur tekanan pemanfaatan, bukan penurunan populasi terukur.",
          ],
        ),
      );

    default:
      return NextResponse.json(
        {
          error: "dataset tidak dikenal",
          requested: dataset,
          available: ["flora", "recipes", "manuscripts", "citations", "cultivation", "distribution", "risk"],
        },
        { status: 400 },
      );
  }
}
