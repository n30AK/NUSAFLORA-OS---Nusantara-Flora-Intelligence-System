import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { adminSekarang } from "@/lib/ops/sesi";
import { daftarTemuan } from "@/lib/ops/temuan";
import { AdminShell } from "../AdminShell";
import { DaftarTemuan } from "./DaftarTemuan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Temuan",
  robots: { index: false, follow: false },
};

export default async function HalamanTemuan() {
  const sesi = await adminSekarang();
  if (!sesi) redirect("/ops/masuk");

  const terbuka = await daftarTemuan({ state: "terbuka", batas: 200 }).catch(
    () => [],
  );
  const selesai = await daftarTemuan({ state: "ditangani", batas: 50 }).catch(
    () => [],
  );
  const kritis = terbuka.filter((t) => t.severity === "kritis").length;

  return (
    <AdminShell
      admin={{ name: sesi.admin.name, role: sesi.admin.role }}
      angka={{
        kritis,
        peringatan: terbuka.filter((t) => t.severity === "peringatan").length,
      }}
    >
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Temuan
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-white/55">
          Masalah yang pernah ditemukan agen, beserta sejak kapan ia ada. Temuan
          tidak hilang sendiri ketika agen berhenti melaporkannya — agen yang
          rusak berhenti melaporkan apa pun, dan dashboard yang otomatis
          membersihkan diri akan tampak paling sehat justru saat ia paling tidak
          dapat dipercaya.
        </p>
      </div>

      <DaftarTemuan
        terbuka={terbuka.map((t) => ({
          id: t.id,
          agent: t.agent,
          severity: t.severity,
          title: t.title,
          detail: t.detail,
          remedy: t.remedy,
          action: t.action,
          first_seen: t.first_seen,
          last_seen: t.last_seen,
          seen_count: t.seen_count,
        }))}
        selesai={selesai.map((t) => ({
          id: t.id,
          title: t.title,
          severity: t.severity,
          resolved_at: (t as { resolved_at?: string }).resolved_at ?? null,
        }))}
        bolehMenutup={sesi.admin.role !== "pembaca"}
      />
    </AdminShell>
  );
}
