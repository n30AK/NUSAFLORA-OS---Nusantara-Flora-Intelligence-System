import type { MetadataRoute } from "next";
import { KINGDOMS } from "@/lib/domain/kingdoms";
import { listPublished } from "@/lib/services/species-service";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes = [
    "",
    "/kingdom",
    "/scan",
    "/interaksi",
    "/toko",
    "/pusaka",
    "/tania",
    "/pemerintah",
    "/profil",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const kingdomRoutes = KINGDOMS.map((k) => ({
    url: `${BASE}/kingdom/${k.id}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const speciesRoutes = listPublished().map((s) => ({
    url: `${BASE}/spesies/${s.id}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...kingdomRoutes, ...speciesRoutes];
}
