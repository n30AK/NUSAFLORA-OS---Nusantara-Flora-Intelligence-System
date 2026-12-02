import type { MetadataRoute } from "next";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import { listPublished } from "@/lib/services/species-service";
import { CATEGORY_SLUG } from "@/lib/codex/farming";
import { FLORA } from "@/lib/codex/flora";
import { CATEGORY_LABEL, RECIPE_STATS, ROUTE_LABEL } from "@/lib/codex/recipes";
import { MANUSCRIPTS } from "@/lib/codex/manuscripts";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/**
 * The sitemap lists real, navigable pages — the same set the app links to.
 *
 * It used to list nine routes and none of the corpus, so search engines could
 * not reach the 19 monographs, the 101 recipes, or the practice categories.
 * Anything enumerated here is generated from the same data the pages read,
 * so the sitemap cannot drift from the routes.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entry = (
    path: string,
    priority: number,
    changeFrequency: "daily" | "weekly" | "monthly" = "weekly",
  ) => ({ url: `${BASE}${path}`, lastModified: now, changeFrequency, priority });

  /* ── Top-level modules ─────────────────────────────────────────────── */
  const staticRoutes = [
    ["", 1],
    ["/kitab", 0.9],
    ["/resep", 0.9],
    ["/naskah", 0.8],
    ["/budidaya", 0.8],
    ["/lahan", 0.8],
    ["/triage", 0.9],
    ["/konservasi", 0.8],
    ["/sertifikasi", 0.7],
    ["/jelajah", 0.7],
    ["/lacak", 0.7],
    ["/toko", 0.7],
    ["/pustaka-taru", 0.7],
    ["/pustaka-taru/istilah", 0.5],
    ["/pustaka-taru/cakupan", 0.5],
    ["/pamer", 0.5],
    ["/media", 0.5],
    ["/arsip", 0.5],
    ["/telusur", 0.7],
    ["/cari", 0.7],
    ["/batas", 0.6],
    ["/spesies", 0.8],
    ["/sertifikat", 0.7],
    ["/kontribusi", 0.6],
    ["/riset", 0.6],
    ["/interaksi", 0.8],
    ["/sebaran", 0.6],
    ["/data", 0.5],
    ["/pusaka", 0.6],
    ["/mitra", 0.5],
    ["/pemerintah", 0.5],
    ["/kingdom", 0.6],
    ["/tania", 0.5],
    ["/saya", 0.5],
    ["/profil", 0.4],
    ["/scan", 0.5],
  ].map(([p, pr]) => entry(p as string, pr as number));

  /* ── Corpus ────────────────────────────────────────────────────────── */
  const speciesRoutes = FLORA.map((f) => entry(`/kitab/${f.id}`, 0.8, "monthly"));
  const cultivationRoutes = FLORA.map((f) => entry(`/budidaya/${f.id}`, 0.7, "monthly"));
  const certRoutes = FLORA.map((f) => entry(`/sertifikat/cert-${f.id}`, 0.6, "monthly"));
  const speciesProfileRoutes = listPublished().map((s) => entry(`/spesies/${s.id}`, 0.5, "monthly"));

  /* ── Recipes and every real filter route ───────────────────────────── */
  const recipeFilterRoutes = [
    ...(Object.keys(ROUTE_LABEL) as (keyof typeof ROUTE_LABEL)[])
      .filter((k) => (RECIPE_STATS.byRoute[k] ?? 0) > 0)
      .map((k) => entry(`/resep/rute/${k}`, 0.6, "monthly")),
    ...(Object.keys(CATEGORY_LABEL) as (keyof typeof CATEGORY_LABEL)[])
      .filter((k) => (RECIPE_STATS.byCategory[k] ?? 0) > 0)
      .map((k) => entry(`/resep/untuk/${k}`, 0.6, "monthly")),
    ...MANUSCRIPTS.map((m) => entry(`/resep/asal/${m.id}`, 0.5, "monthly")),
  ];

  /* ── Ten practice categories — the M6 fix ──────────────────────────── */
  const practiceCategoryRoutes = Object.values(CATEGORY_SLUG).map((slug) =>
    entry(`/lahan/kategori/${slug}`, 0.7, "monthly"),
  );

  const kingdomRoutes = KINGDOMS.map((k) => entry(`/kingdom/${k.id}`, 0.6, "monthly"));

  return [
    ...staticRoutes,
    ...speciesRoutes,
    ...speciesProfileRoutes,
    ...cultivationRoutes,
    ...certRoutes,
    ...practiceCategoryRoutes,
    ...recipeFilterRoutes,
    ...kingdomRoutes,
  ];
}
