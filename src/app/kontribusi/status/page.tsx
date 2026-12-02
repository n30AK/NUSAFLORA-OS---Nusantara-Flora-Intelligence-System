import type { Metadata } from "next";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { TicketLookup } from "./TicketLookup";

export const metadata: Metadata = {
  title: "Cek Tiket Kontribusi",
  description:
    "Periksa status kiriman Anda dengan nomor tiket NF-K. Status yang tampil hanya tahap dan gerbang — bukan isi kiriman.",
};

export default async function StatusPage({
  searchParams,
}: {
  searchParams: Promise<{ tiket?: string }>;
}) {
  const { tiket } = await searchParams;
  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { href: "/", label: "Beranda" },
          { href: "/kontribusi", label: "Kontribusi" },
          { label: "Cek tiket" },
        ]}
      />
      <header>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Antrean kurasi
        </p>
        <h1 className="text-2xl font-extrabold text-deep md:text-3xl">
          Cek tiket kontribusi
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Setiap kiriman yang masuk antrean mendapat nomor tiket. Masukkan
          nomornya untuk melihat sampai tahap mana ia sampai. Isi kiriman tidak
          pernah ditampilkan di halaman ini.
        </p>
      </header>
      <TicketLookup initial={tiket ?? ""} />
    </div>
  );
}
