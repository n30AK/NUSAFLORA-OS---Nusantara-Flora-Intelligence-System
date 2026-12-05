import { redirect } from "next/navigation";
import { adminSekarang } from "@/lib/ops/sesi";
import { bacaKorpus } from "@/lib/ops/korpus";
import { BIDANG_TERSUNTING } from "@/lib/ops/korpus";
import { EditorKorpus } from "./EditorKorpus";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Korpus",
  robots: { index: false, follow: false },
};

export default async function HalamanKorpus() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const { flora, sumber, disunting } = await bacaKorpus();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Korpus
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-white/60">
          Isi monograf yang tampil di aplikasi. Dasar dari kode; suntingan
          disimpan di basis data sebagai lapisan di atasnya.
        </p>
        <p className="mt-2 text-[11px] text-white/45">
          Sumber yang berlaku:{" "}
          <span className="font-semibold text-gold">{sumber}</span>
          {sumber === "supabase"
            ? ` · ${disunting} dari ${flora.length} entri memakai suntingan basis data`
            : " · suntingan tidak dapat disimpan tanpa basis data"}
        </p>
      </header>

      <EditorKorpus
        flora={flora.map((f) => ({
          id: f.id,
          scientificName: f.scientificName,
          commonName: f.commonName,
          localNames: f.localNames,
          family: f.family,
          habitat: f.habitat,
          conservation: f.conservation,
          claimAllowed: f.claimAllowed,
          doseNote: f.doseNote,
          toxic: f.toxic,
          endemic: f.endemic,
          protectedId: f.protectedId,
          sitasi: f.citationIds.length,
        }))}
        bidang={BIDANG_TERSUNTING}
        bolehUbah={sesi.admin.role !== "pembaca"}
        adaBasisData={sumber === "supabase"}
      />

      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-white/45">
        <p>
          <strong className="text-white/70">
            Yang tidak dapat diubah dari sini.
          </strong>{" "}
          Identitas entri, status verifikasi, dan sitasi. Verifikasi hanya naik
          lewat peninjauan sitasi; suntingan yang menyentuh klaim tanpa
          menyentuh rujukannya akan memunculkan temuan dari agen Korpus.
        </p>
        <p className="mt-2">
          Spesies baru <strong className="text-white/70">tidak</strong> dapat
          dibuat dari dashboard: setiap monograf wajib punya sitasi di Git lebih
          dulu, dan itu penjagaan ilmiah yang tidak boleh dilewati lewat
          formulir.
        </p>
      </div>
    </div>
  );
}
