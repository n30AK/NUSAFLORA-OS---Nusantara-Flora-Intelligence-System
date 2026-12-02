"use client";

import { useEffect, useState } from "react";

/**
 * Pendaftaran service worker.
 *
 * ── MENGAPA PENDAFTARANNYA DI KLIEN, BUKAN DI TATA LETAK ──────────────────
 * `navigator.serviceWorker` hanya ada di peramban. Mendaftarkannya di Server
 * Component berarti kode itu tidak pernah berjalan sama sekali, tanpa galat
 * yang terlihat — aplikasi akan "terpasang" tetapi tetap mati saat luring.
 *
 * ── MENGAPA DILEWATI DI ALAMAT NON-HTTPS ──────────────────────────────────
 * Service worker butuh konteks aman. `localhost` dihitung aman oleh peramban;
 * alamat IP jaringan lokal tidak. Karena itu pendaftaran dilewati bila
 * protokolnya bukan https dan hostnya bukan localhost — supaya tidak ada
 * kegagalan senyap saat pengujian di ponsel lewat `http://192.168.x.x`.
 */
export function ServiceWorker() {
  useEffect(() => {
    /*
     * Catat satu pembukaan aplikasi.
     *
     * Dikirim sebagai POST tanpa isi: server yang membuat sidik harian dari
     * alamat dan agen permintaan, lalu membuang keduanya. Peramban tidak
     * mengirim apa pun tentang pembaca selain yang memang selalu dikirim
     * setiap permintaan HTTP.
     *
     * `keepalive` supaya penghitung tetap terkirim walau orang langsung
     * berpindah halaman. Kegagalannya diabaikan: statistik tidak boleh
     * menghalangi pembacaan.
     */
    void fetch("/api/statistik", { method: "POST", keepalive: true }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator))
      return;
    const aman =
      window.location.protocol === "https:" ||
      ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    if (!aman) return;

    const daftar = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* Gagal mendaftar bukan alasan menghalangi pembacaan. */
      });
    };

    // Tunggu halaman selesai memuat: mendaftar saat muat awal ikut memperlambat
    // hal pertama yang dilihat orang, dan tidak ada yang mendesak.
    if (document.readyState === "complete") daftar();
    else window.addEventListener("load", daftar, { once: true });
  }, []);

  return null;
}

/**
 * Tombol "Pasang aplikasi".
 *
 * Peramban hanya mengirim `beforeinstallprompt` bila aplikasi memenuhi
 * syaratnya, dan peristiwa itu tidak dapat dipicu sendiri. Selama belum
 * datang, komponen ini tidak menampilkan apa pun — tombol yang selalu ada
 * tetapi tidak pernah bekerja lebih buruk daripada tidak ada tombol.
 */
interface PromptPasang extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function TombolPasang({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<PromptPasang | null>(null);
  const [sudah, setSudah] = useState(false);

  useEffect(() => {
    /*
     * Sudah berjalan sebagai aplikasi terpasang? Tidak perlu ditawari lagi.
     *
     * Ditunda satu putaran (pola yang sama dipakai di berkas lain proyek ini):
     * membaca `matchMedia` di dalam effect lalu langsung memanggil setState
     * memicu render tambahan sebelum cat pertama, dan aturan
     * `react-hooks/set-state-in-effect` menolaknya — bukan tanpa alasan.
     */
    const t = window.setTimeout(() => {
      if (window.matchMedia("(display-mode: standalone)").matches)
        setSudah(true);
    }, 0);

    const simpan = (e: Event) => {
      // Cegah bilah bawaan peramban; kita tampilkan tombol sendiri di tempat
      // yang masuk akal, bukan di bagian bawah layar yang menutupi navigasi.
      e.preventDefault();
      setPrompt(e as PromptPasang);
    };
    window.addEventListener("beforeinstallprompt", simpan);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", simpan);
    };
  }, []);

  if (sudah || !prompt) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        if (outcome === "accepted") setSudah(true);
        setPrompt(null);
      }}
      className={`nf-btn-ghost ${className}`}
    >
      ⬇ Pasang aplikasi
    </button>
  );
}
