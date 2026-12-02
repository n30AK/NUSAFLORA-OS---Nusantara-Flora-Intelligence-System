import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResepView } from "@/components/codex/ResepView";
import { RECIPE_STATS } from "@/lib/codex/recipes";
import { getManuscript } from "@/lib/codex";

type Params = Promise<{ sumber: string }>;

export function generateStaticParams() {
  return Object.keys(RECIPE_STATS.byManuscript).map((sumber) => ({ sumber }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { sumber } = await params;
  const m = getManuscript(sumber);
  if (!m) return { title: "Naskah tidak dikenal" };
  const n = RECIPE_STATS.byManuscript[sumber] ?? 0;
  return {
    title: `${m.title} — ${n} Resep`,
    description: `${n} resep terkurasi yang bersumber dari ${m.title}${m.yearApprox ? ` (± ${m.yearApprox})` : ""}. ${m.summary}`,
  };
}

export default async function ResepAsalPage({ params }: { params: Params }) {
  const { sumber } = await params;
  const m = getManuscript(sumber);
  if (!m) notFound();

  return (
    <ResepView
      filter={{ kind: "asal", value: sumber }}
      crumbs={[
        { href: "/", label: "Beranda" },
        { href: "/resep", label: "Resep & Ramuan" },
        { label: m.title },
      ]}
    />
  );
}
