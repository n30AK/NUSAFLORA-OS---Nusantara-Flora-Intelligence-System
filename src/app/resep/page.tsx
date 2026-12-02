import type { Metadata } from "next";
import { ResepView, type ResepFilter } from "@/components/codex/ResepView";
import type {
  RecipeCategory,
  RecipeProvenance,
  RecipeRoute,
} from "@/lib/codex/recipes";

export const metadata: Metadata = {
  title: "Resep & Ramuan — Kitab Nusantara",
  description:
    "Resep terkurasi dari naskah Nusantara: obat dalam, obat luar, kumur, uap, rendaman, dan rajah — dengan label provenans dan status bukti.",
};

type SearchParams = Promise<{
  rute?: string;
  kat?: string;
  sumber?: string;
  bukti?: string;
}>;

/**
 * The index also honours the legacy ?rute= / ?kat= / ?bukti= / ?sumber=
 * parameters so that links published before the filter pages existed still
 * land on the right result set instead of a 404.
 */
export default async function ResepPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;

  let filter: ResepFilter;
  if (sp.rute) filter = { kind: "rute", value: sp.rute as RecipeRoute };
  else if (sp.kat)
    filter = { kind: "kategori", value: sp.kat as RecipeCategory };
  else if (sp.bukti)
    filter = { kind: "bukti", value: sp.bukti as RecipeProvenance };
  else if (sp.sumber) filter = { kind: "asal", value: sp.sumber };

  return (
    <ResepView
      filter={filter}
      crumbs={[{ href: "/", label: "Beranda" }, { label: "Resep & Ramuan" }]}
    />
  );
}
