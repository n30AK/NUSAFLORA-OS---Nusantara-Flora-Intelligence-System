import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/brand/Icon";
import { LupaSandiForm } from "./LupaSandiForm";

export const metadata: Metadata = {
  title: "Lupa kata sandi",
  description:
    "Minta token pemulihan kata sandi NUSAFLORA, lalu pasang sandi baru.",
};

/**
 * Halaman lupa sandi.
 *
 * Kalimat "belum mengirim surel" ditulis di sini, bukan disembunyikan.
 * Menampilkan formulir yang seolah mengirim surel ketika tidak ada surel
 * terkirim akan membuat orang menunggu selamanya tanpa tahu ada yang salah.
 */
export default function LupaSandiPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-2">
      <div>
        <p className="mb-1.5 text-[10px] font-extrabold tracking-[0.28em] text-leaf uppercase">
          Pemulihan akun
        </p>
        <h1 className="font-heading text-2xl font-extrabold text-deep">
          Lupa kata sandi
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Masukkan surel akun Anda untuk mencatat permintaan pemulihan.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-card border border-gold/40 bg-gold/10 p-3">
        <Icon
          name="batas"
          size={16}
          className="mt-0.5 shrink-0 text-teal-deep"
        />
        <p className="text-[11px] leading-relaxed text-deep">
          <strong>Aplikasi ini belum mengirim surel.</strong> Karena itu token
          pemulihan tidak datang lewat kotak masuk — mintalah kepada kurator
          lewat kanal yang sudah Anda yakini miliknya. Token berlaku 24 jam dan
          hangus setelah dipakai.
        </p>
      </div>

      <LupaSandiForm />

      <p className="text-center text-[11px] text-muted">
        Belum punya akun?{" "}
        <Link href="/masuk" className="font-bold text-teal-deep underline">
          Buat di halaman masuk
        </Link>
      </p>
    </div>
  );
}
