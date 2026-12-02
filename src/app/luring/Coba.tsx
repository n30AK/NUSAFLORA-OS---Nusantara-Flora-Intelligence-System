"use client";

/**
 * Tombol "coba lagi". Dipisah menjadi komponen klien karena handler klik tidak
 * dapat dipasang di Server Component — tombol yang tidak bereaksi saat
 * diklik adalah cacat yang sulit terlihat sampai seseorang benar-benar
 * kehilangan koneksi.
 */
export function Coba() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="nf-btn-gold w-full"
    >
      Coba lagi
    </button>
  );
}
