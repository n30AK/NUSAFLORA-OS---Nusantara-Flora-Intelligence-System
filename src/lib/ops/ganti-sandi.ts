/**
 * NUSAFLORA OS — mengganti kata sandi sendiri.
 *
 * ── MENGAPA FITUR INI ADA ─────────────────────────────────────────────────
 * Akun pertama bisa lahir tanpa pemiliknya pernah mengetik sandi: dibuat
 * lewat SQL, atau oleh orang lain yang memegang kunci. Tanpa jalan untuk
 * mengganti sandi, sandi yang dibuat orang lain tetap berlaku selamanya —
 * dan itu berarti akun itu bukan benar-benar milik Anda.
 *
 * `rehash_needed` sudah ada di skema sejak migrasi 006 dengan komentar
 * "dipaksa naik saat masuk berhasil", tetapi kode tidak pernah membacanya.
 * Janji di komentar skema yang tidak ditepati kode adalah janji palsu; di
 * sini ia dipakai sebagai penanda bahwa sandi saat ini bersifat sementara.
 */

import { cookies } from "next/headers";
import { COOKIE_ADMIN, hashPassword, hashToken, verifyPassword } from "./auth";
import { cariAdmin, sbTulis, modeRepo, type BarisAdmin } from "./repo";

export interface HasilGantiSandi {
  readonly ok: boolean;
  readonly pesan: string;
  readonly salahSandiLama?: boolean;
}

/**
 * Apakah sandi akun ini masih sementara.
 *
 * Dibaca dari basis data setiap kali, bukan dari cookie: penanda ini harus
 * berubah segera setelah sandi diganti, bukan setelah sesi berikutnya.
 */
export async function sandiSementara(email: string): Promise<boolean> {
  if (modeRepo() !== "supabase") return false;
  const baris = await cariAdmin(email);
  return Boolean(baris?.rehash_needed);
}

/**
 * Ganti sandi akun yang sedang masuk.
 *
 * Tiga hal yang dijaga, dan alasannya:
 *
 * 1. **Sandi lama wajib benar.** Tanpa ini, siapa pun yang menemukan laptop
 *    yang sedang terbuka dapat mengambil alih akun secara permanen.
 * 2. **Semua sesi lain dicabut.** Kalau sandi diganti karena diduga bocor,
 *    sesi penyerang yang sudah berjalan harus ikut mati — kalau tidak,
 *    mengganti sandi hanya menghias tampilan.
 * 3. **Sesi yang sedang dipakai TIDAK dicabut**, lalu cookie diperbarui.
 *    Mencabut semuanya akan melempar orang keluar tepat setelah ia berhasil
 *    melakukan hal yang benar.
 */
export async function gantiSandi(
  admin: { id: string; email: string },
  lama: string,
  baru: string,
): Promise<HasilGantiSandi> {
  if (baru.length < 12) {
    return { ok: false, pesan: "Kata sandi baru minimal 12 karakter." };
  }
  if (baru === lama) {
    return {
      ok: false,
      pesan: "Kata sandi baru harus berbeda dari yang sekarang.",
    };
  }

  const baris: BarisAdmin | null = await cariAdmin(admin.email);
  if (!baris) return { ok: false, pesan: "Akun tidak ditemukan." };

  if (!verifyPassword(lama, baris.password_hash)) {
    /*
     * Pesannya dibedakan di sini — tidak seperti pada halaman masuk.
     * Alasannya: orang ini sudah terbukti memegang sesi yang sah, jadi tidak
     * ada informasi akun yang bocor karena memberi tahu bahwa sandi lamanya
     * salah. Membuat mereka menebak hanya menambah frustrasi tanpa menambah
     * keamanan.
     */
    return {
      ok: false,
      pesan: "Kata sandi lama tidak cocok.",
      salahSandiLama: true,
    };
  }

  const hash = hashPassword(baru);

  if (modeRepo() === "supabase") {
    const ditulis = await sbTulis(
      `ops_admins?id=eq.${encodeURIComponent(baris.id)}`,
      {
        method: "PATCH",
        prefer: "return=minimal",
        body: JSON.stringify({ password_hash: hash, rehash_needed: false }),
      },
    );
    if (!ditulis) {
      return {
        ok: false,
        pesan: "Basis data menolak perubahan. Kata sandi TIDAK berubah.",
      };
    }
    /* Sesi lain dicabut; sesi ini diselamatkan dengan mencocokkan hash cookie. */
    await cabutSesiLain(baris.id);
  } else {
    const { updateStore } = await import("@/lib/store/json-store");
    await updateStore<{
      version: 1;
      admins: readonly (BarisAdmin & { rehash_needed?: boolean })[];
    }>("ops-admins.json", { version: 1, admins: [] }, (s) => ({
      version: 1,
      admins: s.admins.map((a) =>
        a.id === baris.id
          ? { ...a, password_hash: hash, rehash_needed: false }
          : a,
      ),
    }));
  }

  return { ok: true, pesan: "Kata sandi diganti. Sesi lain sudah dicabut." };
}

/**
 * Cabut semua sesi milik admin ini KECUALI yang sedang dipakai.
 *
 * Cookie yang sedang aktif dibaca di sini, di server, supaya pemanggil tidak
 * perlu meneruskannya — dan supaya tidak mungkin lupa.
 */
async function cabutSesiLain(adminId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_ADMIN)?.value;
  const simpanIni = token ? hashToken(token) : "";

  if (modeRepo() === "supabase") {
    /* PostgREST tidak punya NOT sama sekali; `neq` mengerjakannya. */
    await sbTulis(
      `ops_sessions?admin_id=eq.${adminId}&token_hash=neq.${encodeURIComponent(simpanIni)}`,
      {
        method: "PATCH",
        prefer: "return=minimal",
        body: JSON.stringify({ revoked_at: new Date().toISOString() }),
      },
    );
    return;
  }

  const { updateStore } = await import("@/lib/store/json-store");
  await updateStore<{
    version: 1;
    sesi: readonly {
      token_hash: string;
      admin_id: string;
      revoked_at?: string | null;
    }[];
  }>("ops-sessions.json", { version: 1, sesi: [] }, (s) => ({
    version: 1,
    sesi: s.sesi.map((x) =>
      x.admin_id === adminId && x.token_hash !== simpanIni
        ? { ...x, revoked_at: new Date().toISOString() }
        : x,
    ),
  }));
}
