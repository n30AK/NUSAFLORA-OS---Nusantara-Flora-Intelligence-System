import { redirect } from "next/navigation";
import { adminSekarang } from "@/lib/ops/sesi";
import { bacaUbahanMenu } from "@/lib/ops/cms";
import { NAV_GROUPS } from "@/lib/nav";
import { tautanBermasalah } from "@/lib/ops/nav-hidup";
import { EditorMenu } from "./EditorMenu";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Menu",
  robots: { index: false, follow: false },
};

export default async function HalamanMenu() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const ubahan = await bacaUbahanMenu(true);
  const bermasalah = tautanBermasalah(ubahan);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Menu</h1>
        <p className="mt-1 max-w-2xl text-sm text-white/60">
          Susunan navigasi aplikasi Nusaflora. Menu aslinya ada di kode; halaman
          ini menyimpan apa yang berbeda darinya.
        </p>
      </header>

      <EditorMenu
        dasar={NAV_GROUPS}
        ubahan={ubahan}
        bolehUbah={sesi.admin.role !== "pembaca"}
        bermasalah={bermasalah}
      />

      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-white/45">
        <p>
          <strong className="text-white/70">
            Menyembunyikan menu tidak mengunci halaman.
          </strong>{" "}
          Halaman yang disembunyikan tetap dapat dibuka lewat alamatnya
          langsung. Ini disengaja: menu adalah cara menavigasi, bukan izin
          akses. Bila Anda perlu membatasi akses, itu keputusan yang berbeda dan
          belum ada di sini.
        </p>
        <p className="mt-2">
          Bila basis data tidak dapat dihubungi, aplikasi kembali memakai
          susunan dari kode — tidak pernah tampil tanpa menu. Perubahan yang
          baru disimpan berlaku paling lambat satu menit kemudian.
        </p>
      </div>
    </div>
  );
}
