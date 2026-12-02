import type { Metadata } from "next";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/Logo";
import { AccountForms } from "./AccountForms";

export const metadata: Metadata = {
  title: "Masuk atau Buat Akun",
  description:
    "Akun NUSAFLORA menyimpan kiriman kontribusi Anda dan riwayat pemeriksaannya. Tidak ada iklan dan tidak ada penjualan data.",
};

export default function MasukPage() {
  return (
    <div className="mx-auto max-w-md space-y-5 py-2">
      <div className="text-center">
        <div className="mb-3 flex justify-center">
          <LogoLockup size={44} />
        </div>
        <h1 className="text-2xl font-extrabold text-deep">Masuk atau buat akun</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Akun diperlukan untuk menyimpan kiriman kontribusi dan memeriksa statusnya. Membaca
          seluruh kitab tidak memerlukan akun, dan tidak akan pernah.
        </p>
      </div>

      <AccountForms />

      <p className="text-center text-[11px] leading-relaxed text-muted">
        Dengan membuat akun, Anda menyetujui{" "}
        <Link href="/kebijakan" className="font-bold text-leaf underline">
          syarat dan kebijakan privasi
        </Link>
        . Kami tidak mengirim surel promosi, dan tidak ada pihak ketiga yang menerima data Anda.
      </p>
    </div>
  );
}
