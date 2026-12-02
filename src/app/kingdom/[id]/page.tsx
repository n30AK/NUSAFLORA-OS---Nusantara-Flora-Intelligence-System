import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { KINGDOMS, KINGDOM_BY_ID } from "@/lib/domain/kingdoms";
import { searchSpecies } from "@/lib/services/species-service";
import type { KingdomId } from "@/lib/domain/types";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { EmptyState, SectionHeader } from "@/components/ui/Cards";
import { Icon, type IconName } from "@/components/brand/Icon";

interface Props {
  params: Promise<{ id: string }>;
}

function isKingdomId(id: string): id is KingdomId {
  return KINGDOMS.some((k) => k.id === id);
}

export function generateStaticParams() {
  return KINGDOMS.map((k) => ({ id: k.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isKingdomId(id)) return { title: "Kingdom tidak ditemukan" };
  const kingdom = KINGDOM_BY_ID[id];
  return { title: kingdom.name, description: kingdom.tagline };
}

export default async function KingdomDetailPage({ params }: Props) {
  const { id } = await params;
  if (!isKingdomId(id)) notFound();

  const kingdom = KINGDOM_BY_ID[id];
  const species = searchSpecies("", { kingdom: id });
  const others = KINGDOMS.filter((k) => k.id !== id);

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link href="/kingdom" className="hover:text-deep hover:underline">
          Kingdom
        </Link>{" "}
        / <span className="font-semibold text-deep">{kingdom.name}</span>
      </nav>

      <header className="nf-card bg-gradient-to-br from-deep to-leaf text-white">
        <p className="text-[11px] font-bold tracking-[0.18em] text-gold uppercase">
          Kingdom {kingdom.order} dari 7
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
          <Icon name={kingdom.id as IconName} size={18} className="inline align-[-3px] text-leaf" />{" "}
          {kingdom.name}
        </h1>
        <p className="mt-1 text-[13px] text-white/85">{kingdom.tagline}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {kingdom.modules.map((m) => (
            <li
              key={m}
              className="rounded-pill border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold"
            >
              {m}
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="spesies">
        <SectionHeader
          title="Spesies terkurasi"
          subtitle={`${species.length} entri published di kingdom ini`}
          action={{ href: "/scan", label: "Scan" }}
        />
        <h2 id="spesies" className="sr-only">
          Spesies terkurasi
        </h2>
        {species.length === 0 ? (
          <EmptyState
            emoji="🌱"
            title="Belum ada entri published"
            body="Katalog untuk kingdom ini masih dalam kurasi. Tim kurator BRIN sedang memverifikasi rujukan FHI/BPOM sebelum publikasi."
          >
            <Link href="/pusaka" className="nf-btn-ghost mt-2">
              Lihat alur verifikasi
            </Link>
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {species.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/spesies/${s.id}`}
                  className="nf-card block h-full transition hover:border-leaf/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-deep">{s.commonName}</p>
                      <p className="text-[12px] italic text-muted">{s.scientificName}</p>
                    </div>
                    <RiskBadge
            level={s.toxicity.isToxic ? "MERAH" : s.toxicity.level}
            context="toksikologi"
          />
                  </div>
                  <p className="mt-2 text-[12px] text-muted">{s.claimAllowed}</p>
                  <p className="mt-2 text-[11px] text-muted">
                    Bagian: {s.partUsed.join(", ")} · Status IUCN: {s.conservationStatus}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="lain">
        <h2 id="lain" className="mb-2 text-sm font-extrabold text-deep">
          Kingdom lain
        </h2>
        <ul className="flex flex-wrap gap-2">
          {others.map((k) => (
            <li key={k.id}>
              <Link
                href={`/kingdom/${k.id}`}
                className="flex items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1.5 text-[12px] font-bold text-deep hover:border-leaf/40"
              >
                <Icon name={k.id as IconName} size={15} className="text-leaf" />
                {k.name.replace("Flora ", "")}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
