/**
 * NUSAFLORA OS — ingatan sesi Pustaka Taru.
 *
 * ── APA YANG DIPECAHKAN ────────────────────────────────────────────────────
 * Sebelumnya setiap pertanyaan berdiri sendiri. Orang bertanya "apa itu
 * kunyit?", lalu "bagaimana menanamnya?" — dan yang kedua tidak nyambung,
 * karena tidak ada yang mengingat bahwa "nya" merujuk kunyit.
 *
 * ── BATAS YANG TETAP DIPEGANG ──────────────────────────────────────────────
 * 1. Hanya di perangkat ini. Tidak ada yang dikirim ke server, tidak ada akun,
 *    tidak ada sinkronisasi. Keluar dari tab, hilang.
 * 2. Hanya menyimpan hal yang bisa disebutkan kembali tanpa salah: entitas
 *    terakhir (spesies/resep), bukan kesimpulan. "Anda tadi menanyakan kunyit"
 *    adalah fakta; "Anda punya masalah hati" adalah diagnosis, dan itu tidak
 *    disimpan.
 * 3. Bisa dihapus kapan saja, dan penghapusannya benar-benar menghapus.
 *
 * ── KENAPA TIDAK MEMAKAI MODEL BAHASA ──────────────────────────────────────
 * Ingatan sesi adalah pengganti paling berguna dari "memori percakapan" yang
 * biasanya butuh LLM. Dengan menyimpan satu entitas saja, rujukan seperti
 * "nya", "itu", "tadi" bisa diselesaikan tanpa satu pun tebakan semantik.
 */

const STORAGE_KEY = "nf.pustaka-taru.memory.v1";
/** Batas keras: jangan sampai ingatan sesi tumbuh tanpa kendali. */
const MAX_TURNS = 6;

export interface SessionTurn {
  readonly q: string;
  /** The entity the turn resolved to, if any — never an interpretation. */
  readonly entityId: string | null;
  readonly entityLabel: string | null;
  readonly kind: string;
}

export interface SessionMemory {
  readonly turns: readonly SessionTurn[];
  /** Route of the last entity, used to resolve "nya" / "itu". */
  readonly lastEntityId: string | null;
  readonly lastEntityLabel: string | null;
}

export const EMPTY_MEMORY: SessionMemory = {
  turns: [],
  lastEntityId: null,
  lastEntityLabel: null,
};

/** Bentuk minimal yang dibutuhkan — supaya berkas ini tidak mengimpor companion. */
export interface Rememberable {
  readonly kind: string;
  readonly entityId?: string | null;
  readonly entityLabel?: string | null;
}

export function remember(
  memory: SessionMemory,
  question: string,
  answer: Rememberable,
): SessionMemory {
  const turn: SessionTurn = {
    q: question.slice(0, 160),
    entityId: answer.entityId ?? null,
    entityLabel: answer.entityLabel ?? null,
    kind: answer.kind,
  };
  return {
    turns: [...memory.turns, turn].slice(-MAX_TURNS),
    lastEntityId: turn.entityId ?? memory.lastEntityId,
    lastEntityLabel: turn.entityLabel ?? memory.lastEntityLabel,
  };
}

/**
 * Kata rujukan yang boleh diselesaikan dari ingatan sesi.
 * Sengaja sempit: hanya kata ganti dan penunjuk, bukan kata benda.
 */
/**
 * Dua bentuk, dan bedanya penting:
 *   - akhiran "-nya" MENEMPEL pada kata sebelumnya ("menanamnya"), sehingga
 *     `\bnya\b` tidak pernah cocok dengan benar;
 *   - kata penunjuk ("itu", "tersebut") berdiri sendiri.
 * Mencampur keduanya dalam satu pola adalah bug yang sudah pernah terjadi.
 */
const SUFFIX_NYA = /\w+nya\b/i;
/**
 * Kata penunjuk yang berdiri sendiri.
 *
 * "itu" SENGAJA tidak masuk daftar: dalam "apa itu kunyit", kata itu adalah
 * kopula ("apakah X"), bukan rujukan ke belakang. Menjadikannya rujukan
 * mengubah setiap pertanyaan definisi menjadi rujukan — bug yang sudah
 * pernah terjadi di sini. Rujukan mundur yang sah selalu berbentuk
 * "tumbuhan itu", "resep itu", "tadi", "tersebut".
 */
const STANDALONE =
  /\b(tumbuhan itu|tanaman itu|resep itu|yang tadi|tadi itu|tersebut|sebelumnya|tadi)\b/i;

export function isAnaphoric(question: string): boolean {
  return SUFFIX_NYA.test(question) || STANDALONE.test(question);
}

/**
 * Gabungkan rujukan dengan entitas terakhir sehingga pencocokan biasa bisa
 * memakainya. "bagaimana menanamnya?" → "bagaimana menanam kunyit".
 *
 * Mengembalikan pertanyaan asli bila tidak ada ingatan atau tidak ada rujukan.
 */
export function resolveReference(question: string, memory: SessionMemory): string {
  if (!isAnaphoric(question)) return question;
  if (!memory.lastEntityLabel) return question;

  const label = memory.lastEntityLabel;

  // Ganti akhiran -nya pada kata kerja, mis. "menanamnya" → "menanam kunyit".
  // Hanya kata yang diakhiri -nya dan lebih panjang dari 3 huruf, supaya
  // kata seperti "nya" sendiri tidak ikut dipotong.
  let out = question.replace(/\b([a-z]{3,})nya\b/gi, (_m, stem: string) => `${stem} ${label}`);
  out = out.replace(STANDALONE, label);

  return out.trim().length > 0 ? out : `${question} ${label}`;
}

/* ── Penyimpanan: hanya di perangkat, dan gagal dengan tenang ───────────── */

export function loadMemory(): SessionMemory {
  if (typeof window === "undefined") return EMPTY_MEMORY;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_MEMORY;
    const parsed = JSON.parse(raw) as SessionMemory;
    if (!Array.isArray(parsed.turns)) return EMPTY_MEMORY;
    return {
      turns: parsed.turns.slice(-MAX_TURNS),
      lastEntityId: parsed.lastEntityId ?? null,
      lastEntityLabel: parsed.lastEntityLabel ?? null,
    };
  } catch {
    // Storage bisa diblokir (mode privat, kebijakan). Jangan pernah menjatuhkan UI.
    return EMPTY_MEMORY;
  }
}

export function saveMemory(memory: SessionMemory): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* diam: ingatan sesi adalah kenyamanan, bukan fitur yang boleh merusak */
  }
}

export function clearMemory(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* diam */
  }
}

export { MAX_TURNS, STORAGE_KEY, SUFFIX_NYA, STANDALONE };
