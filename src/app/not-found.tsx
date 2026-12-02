import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <LogoMark size={72} variant="penuh" title="" />
      <h1 className="mt-2 text-2xl font-extrabold text-deep">Halaman tidak ditemukan</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted">
        Tautan mungkin sudah berubah atau spesies belum masuk katalog publik. Coba jelajahi
        kingdom atau kembali ke beranda.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/" className="nf-btn-primary">
          Ke beranda
        </Link>
        <Link href="/kingdom" className="nf-btn-ghost">
          Jelajah kingdom
        </Link>
      </div>
    </div>
  );
}
