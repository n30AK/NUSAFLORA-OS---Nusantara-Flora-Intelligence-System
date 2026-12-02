import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResepView } from "@/components/codex/ResepView";
import {
  CATEGORY_LABEL,
  RECIPE_STATS,
  type RecipeCategory,
} from "@/lib/codex/recipes";

type Params = Promise<{ kat: string }>;

const VALID = Object.keys(CATEGORY_LABEL) as RecipeCategory[];

export function generateStaticParams() {
  return VALID.filter((k) => (RECIPE_STATS.byCategory[k] ?? 0) > 0).map(
    (kat) => ({ kat }),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { kat } = await params;
  const label = CATEGORY_LABEL[kat as RecipeCategory];
  if (!label) return { title: "Tujuan tidak dikenal" };
  const n = RECIPE_STATS.byCategory[kat as RecipeCategory] ?? 0;
  return {
    title: `${label} — ${n} Resep · Resep & Ramuan`,
    description: `${n} resep Nusantara untuk ${label.toLowerCase()}, dengan naskah asal, label provenans, dan status bukti yang tidak dinaikkan.`,
  };
}

export default async function ResepKategoriPage({
  params,
}: {
  params: Params;
}) {
  const { kat } = await params;
  if (!VALID.includes(kat as RecipeCategory)) notFound();
  const k = kat as RecipeCategory;

  return (
    <ResepView
      filter={{ kind: "kategori", value: k }}
      crumbs={[
        { href: "/", label: "Beranda" },
        { href: "/resep", label: "Resep & Ramuan" },
        { label: CATEGORY_LABEL[k] },
      ]}
    />
  );
}
