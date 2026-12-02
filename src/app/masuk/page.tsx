import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { LogoLockup } from "@/components/brand/Logo";
import { Icon } from "@/components/brand/Icon";
import { SESSION_COOKIE, sessionAccount } from "@/lib/services/account-service";
import { TombolPasang } from "@/components/pwa/ServiceWorker";
import { AccountForms } from "./AccountForms";

export const metadata: Metadata = {
  title: "Masuk — NUSAFLORA OS",
  description:
    "Masuk untuk menyimpan kiriman kontribusi dan riwayatnya. Membaca seluruh kitab tetap tidak memerlukan akun, dan tidak akan pernah.",
};

export const dynamic = "force-dynamic";

/**
 * Landing page masuk.
 *
 * ── KEPUTUSAN: GERBANG YANG TIDAK MENGUNCI PINTU ──────────────────────────
 * Halaman ini adalah yang pertama dilihat saat aplikasi dibuka, sesuai
 * permintaan. Tetapi ia TIDAK boleh menjadi dinding: seluruh korpus dapat
 * dibaca tanpa akun, dan janji itu tertulis di halaman kebijakan. Gerbang yang
 * mengunci pintu berarti aplikasi ini membatalkan janjinya sendiri pada
 * ketukan pertama.
 *
 * Jadi bentuknya: satu layar penuh yang menjelaskan manfaat akun dan
 * menyediakan formulir, dengan satu jalur jelas bernama "Baca tanpa akun".
 *
 * ── TENTANG GAMBAR ────────────────────────────────────────────────────────
 * Latar memakai `hero-kitab.jpg` yang sudah ada di repo — dibuat sendiri untuk
 * proyek ini, bukan foto pihak ketiga. Gambar ini diberi panel gelap di
 * atasnya supaya teks tetap terbaca; kontras teks diukur terhadap panel, bukan
 * terhadap fotonya.
 */
export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Sudah masuk? Tidak ada gunanya menampilkan formulir lagi.
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (token && (await sessionAccount(token))) {
    redirect(
      next && next.startsWith("/") && !next.startsWith("//") ? next : "/saya",
    );
  }

  const tujuan =
    next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  const manfaat = [
    {
      icon: "kontribusi" as const,
      judul: "Kiriman punya jejak",
      isi: "Setiap kiriman tercatat dengan nomor tiket dan dapat Anda periksa kapan saja.",
    },
    {
      icon: "sertifikat" as const,
      judul: "Riwayat pemeriksaan",
      isi: "Lihat status tinjauan kurator — belum diperiksa, perlu perbaikan, atau diterima.",
    },
    {
      icon: "batas" as const,
      judul: "Tanpa iklan, tanpa jual data",
      isi: "Tidak ada surel promosi dan tidak ada pihak ketiga yang menerima data Anda.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="overflow-hidden rounded-card border border-line/80 bg-white shadow-card">
        <div className="grid lg:grid-cols-[1.05fr_1fr]">
          {/* ── Panel kiri: merek + alasan punya akun ─────────────────────── */}
          <div className="relative isolate overflow-hidden bg-deep p-6 text-white sm:p-8">
            <Image
              src="/img/hero-kitab.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="-z-20 object-cover opacity-45"
            />
            {/* Panel gelap: kontras teks diukur terhadap lapisan ini. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-gradient-to-br from-deep/95 via-deep/90 to-leaf/70"
            />

            <LogoLockup size={40} tone="terang" />

            <p className="mt-6 text-[10px] font-extrabold tracking-[0.28em] text-gold uppercase">
              Kitab obat nusantara
            </p>
            <h1 className="mt-2 font-heading text-2xl leading-tight font-extrabold sm:text-3xl">
              Setiap entri menyebut sumbernya
            </h1>
            <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-white/80">
              Akun menyimpan kiriman Anda dan cara memeriksanya. Korpusnya
              sendiri tetap terbuka untuk siapa pun, tanpa akun.
            </p>

            <ul className="mt-6 space-y-3">
              {manfaat.map((m) => (
                <li key={m.judul} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-gold">
                    <Icon name={m.icon} size={15} />
                  </span>
                  <span>
                    <strong className="block text-[12px] font-bold">
                      {m.judul}
                    </strong>
                    <span className="block text-[11px] leading-relaxed text-white/70">
                      {m.isi}
                    </span>
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-btn bg-gold px-3 py-2 text-[12px] font-semibold text-deep transition hover:bg-gold-soft"
              >
                Baca tanpa akun
                <span aria-hidden="true">→</span>
              </Link>
              <TombolPasang className="!min-h-0 !border-white/25 !bg-white/10 !px-3 !py-2 !text-[12px] !text-white hover:!bg-white/20" />
            </div>
          </div>

          {/* ── Panel kanan: formulir ─────────────────────────────────────── */}
          <div className="p-6 sm:p-8">
            <h2 className="font-heading text-lg font-extrabold text-deep">
              Masuk atau buat akun
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Butuh akun hanya untuk mengirim kontribusi dan memeriksa
              statusnya.
            </p>

            <div className="mt-4">
              <AccountForms next={tujuan} />
            </div>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
              Dengan membuat akun, Anda menyetujui{" "}
              <Link
                href="/kebijakan"
                className="font-bold text-teal-deep underline"
              >
                syarat dan kebijakan privasi
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
