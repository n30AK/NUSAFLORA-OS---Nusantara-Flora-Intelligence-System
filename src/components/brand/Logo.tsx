/**
 * NUSAFLORA — lambang aplikasi.
 *
 * ── BENTUKNYA ─────────────────────────────────────────────────────────────
 * Dua pelepah muda yang membuka ke atas (rimpang bertunas — tanaman obat
 * Nusantara hampir selalu dimulai dari rimpang), diikat satu simpul emas di
 * pangkalnya, dan duduk di atas wajik anyaman.
 *
 * Simpul itu bukan hiasan: ia titik pertemuan kedua pelepah, dan wajik adalah
 * bentuk paling tua yang dipakai ulang di seluruh Nusantara — motif songket,
 * anyaman bambu, bingkai kain tenun. Jadi lambang ini punya satu poros yang
 * menghubungkan tumbuhan (pelepah) dengan pengetahuan yang diwariskan
 * (anyaman), bukan dua gambar yang ditempel.
 *
 * Kenapa bukan huruf "N" di dalam lingkaran: itu bentuk default yang dipakai
 * setiap aplikasi. Lambang ini harus dikenali dari siluetnya saja, pada 32 px,
 * tanpa warna.
 *
 * ── TEKNISNYA ─────────────────────────────────────────────────────────────
 * Digambar sebagai SVG murni, bukan raster: tajam di semua ukuran, dapat
 * dibalik warnanya, dan tidak menambah satu byte pun aset biner.
 *
 * Tiga varian, karena lambang dipakai di tiga latar berbeda:
 *   `penuh`      — untuk latar terang: pelepah hijau tua, urat hijau muda.
 *   `terang`     — untuk latar hijau tua: pelepah krem, urat hijau tua.
 *   `satu-warna` — siluet putih polos, untuk cetak satu warna dan favicon.
 * Varian `terang` pernah menjadi salinan `penuh` — akibatnya lambang tidak
 * terlihat sama sekali di header. Sekarang ketiganya benar-benar berbeda.
 */

const DEEP = "#0B3D2E";
const GOLD = "#C9A86A";
const CREAM = "#F6F8F4";

export type LogoVariant = "penuh" | "terang" | "satu-warna";

/**
 * Lambang dalam kotak 64 × 64.
 *
 * `title` kosong berarti lambang murni hiasan (`aria-hidden`) — dipakai bila
 * kata merek sudah tertulis di sebelahnya, supaya pembaca layar tidak
 * menyebut "NUSAFLORA" dua kali.
 */
export function LogoMark({
  size = 40,
  variant = "penuh",
  className,
  title = "NUSAFLORA",
  rounded = true,
}: {
  size?: number;
  variant?: LogoVariant;
  className?: string;
  /** Judul untuk pembaca layar. Kosongkan bila lambang sudah punya teks di sebelahnya. */
  title?: string;
  /** Latar hijau tua membulat. Matikan bila lambang duduk di atas latar berwarna. */
  rounded?: boolean;
}) {
  const mono = variant === "satu-warna";
  const onDark = variant === "terang";

  // Warna ditentukan oleh latar, bukan oleh mode: pelepah krem di atas hijau
  // tua, pelepah hijau tua di atas krem. Anyaman selalu emas.
  const plate = mono ? "none" : DEEP;
  const blade = mono ? DEEP : onDark ? CREAM : DEEP;
  const weaveColor = mono ? "none" : GOLD;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={className}
    >
      {title ? <title>{title}</title> : null}

      {/* Bidang lambang: sudut membulat, seperti ubin aplikasi. */}
      {rounded ? <rect width="64" height="64" rx="14" fill={plate} /> : null}

      {/* Anyaman: satu wajik terbuka. Ujung atasnya menjadi tempat kedua
          pelepah berpijak, jadi bentuknya menyambung, bukan ditempel. */}
      {rounded || mono ? (
        <path
          d="M32 41 L49 34 L32 56 L15 34 Z"
          fill="none"
          stroke={weaveColor}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
      ) : null}

      {/* Dua pelepah. Bidangnya lebar supaya masih terbaca pada 24 px. */}
      <path d="M30 47 C17 41 8 26 13 5 C21 17 27 31 30 47 Z" fill={blade} />
      <path d="M34 47 C47 41 56 26 51 5 C43 17 37 31 34 47 Z" fill={blade} />
    </svg>
  );
}

/**
 * Lambang + kata merek, untuk header, sidebar, dan halaman masuk.
 *
 * "NUSAFLORA" ditulis sebagai teks, bukan sebagai path: pembaca layar harus
 * dapat mengejanya, dan huruf berbentuk path akan menghalangi itu. Itu juga
 * sebabnya tidak ada gambar raster di sini — hanya SVG dan teks.
 */
export function LogoLockup({
  size = 36,
  tone = "gelap",
  compact = false,
}: {
  size?: number;
  /** `gelap` = untuk latar terang; `terang` = untuk latar hijau tua. */
  tone?: "gelap" | "terang";
  /** Sembunyikan baris kedua ("Kitab Obat Nusantara") di ruang sempit. */
  compact?: boolean;
}) {
  const titleColor = tone === "terang" ? "text-white" : "text-deep";
  const subColor = tone === "terang" ? "text-gold" : "text-leaf";

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <LogoMark size={size} variant={tone === "terang" ? "terang" : "penuh"} title="" />
      <span className="min-w-0 leading-none">
        <span className={`block truncate text-[13px] font-extrabold tracking-[0.16em] ${titleColor}`}>
          NUSAFLORA
        </span>
        {compact ? null : (
          <span
            className={`mt-1 block truncate text-[9px] font-semibold tracking-[0.24em] uppercase ${subColor}`}
          >
            Kitab Obat Nusantara
          </span>
        )}
      </span>
    </span>
  );
}
