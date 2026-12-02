import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ResepView,
  type ClinicalStatusFilter,
} from "@/components/codex/ResepView";
import { RECIPES } from "@/lib/codex/recipes";

type Params = Promise<{ status: string }>;

/**
 * Status bukti (clinical status) is a different axis from provenans.
 *
 *   provenans  = where the text came from (manuscript / attribution / oral)
 *   status uji = how far the evidence goes (traditional → clinical)
 *
 * A recipe can be a verbatim manuscript quote AND have no clinical support.
 * Keeping these separate is the whole point of the corpus.
 */

export const STATUS_LABEL: Readonly<Record<ClinicalStatusFilter, string>> = {
  traditional_only: "Tradisional saja",
  preclinical: "Pra-klinis",
  clinical_early: "Klinis awal",
  clinical_supported: "Didukung klinis",
};

export const STATUS_EXPLAIN: Readonly<Record<ClinicalStatusFilter, string>> = {
  traditional_only:
    "Dipakai secara turun-temurun, tetapi belum ada uji pra-klinis maupun klinis yang kami pegang. Ini bukan berarti tidak berkhasiat — ini berarti belum diuji.",
  preclinical:
    "Ada uji laboratorium atau hewan yang mendukung, tetapi belum ada uji pada manusia. Efek pada manusia belum dapat disimpulkan.",
  clinical_early:
    "Ada uji klinis awal pada manusia dengan jumlah peserta kecil. Menjanjikan, tetapi belum cukup untuk menjadi rekomendasi.",
  clinical_supported:
    "Ada uji klinis yang cukup kuat. Ini tingkat bukti tertinggi yang kami catat.",
};

const VALID = Object.keys(STATUS_LABEL) as ClinicalStatusFilter[];

function countOf(s: ClinicalStatusFilter) {
  return RECIPES.filter((r) => r.clinicalStatus === s).length;
}

export function generateStaticParams() {
  return VALID.filter((s) => countOf(s) > 0).map((status) => ({ status }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { status } = await params;
  const label = STATUS_LABEL[status as ClinicalStatusFilter];
  if (!label) return { title: "Status bukti tidak dikenal" };
  const n = countOf(status as ClinicalStatusFilter);
  return {
    title: `${label} — ${n} Resep · Status Bukti`,
    description: `${n} resep dengan status bukti ${label.toLowerCase()}. ${STATUS_EXPLAIN[status as ClinicalStatusFilter]}`,
  };
}

export default async function ResepBuktiUjiPage({
  params,
}: {
  params: Params;
}) {
  const { status } = await params;
  if (!VALID.includes(status as ClinicalStatusFilter)) notFound();
  const s = status as ClinicalStatusFilter;

  return (
    <ResepView
      filter={{ kind: "uji", value: s }}
      crumbs={[
        { href: "/", label: "Beranda" },
        { href: "/resep", label: "Resep & Ramuan" },
        { label: STATUS_LABEL[s] },
      ]}
    />
  );
}
