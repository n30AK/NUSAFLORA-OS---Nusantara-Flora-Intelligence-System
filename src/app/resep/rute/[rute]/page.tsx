import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResepView } from "@/components/codex/ResepView";
import {
  RECIPE_STATS,
  ROUTE_DESCRIPTION,
  ROUTE_LABEL,
  type RecipeRoute,
} from "@/lib/codex/recipes";

type Params = Promise<{ rute: string }>;

const VALID = Object.keys(ROUTE_LABEL) as RecipeRoute[];

export function generateStaticParams() {
  return VALID.filter((r) => (RECIPE_STATS.byRoute[r] ?? 0) > 0).map(
    (rute) => ({ rute }),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { rute } = await params;
  const label = ROUTE_LABEL[rute as RecipeRoute];
  if (!label) return { title: "Cara pakai tidak dikenal" };
  const n = RECIPE_STATS.byRoute[rute as RecipeRoute] ?? 0;
  return {
    title: `${label} — ${n} Resep · Resep & Ramuan`,
    description: `${n} resep Nusantara dengan cara pakai ${label.toLowerCase()}. ${ROUTE_DESCRIPTION[rute as RecipeRoute] ?? ""} Setiap resep menyebut naskah asal dan status buktinya.`,
  };
}

export default async function ResepRutePage({ params }: { params: Params }) {
  const { rute } = await params;
  if (!VALID.includes(rute as RecipeRoute)) notFound();
  const r = rute as RecipeRoute;
  const label = ROUTE_LABEL[r];

  return (
    <ResepView
      filter={{ kind: "rute", value: r }}
      crumbs={[
        { href: "/", label: "Beranda" },
        { href: "/resep", label: "Resep & Ramuan" },
        { label: label },
      ]}
    />
  );
}
