/**
 * NUSAFLORA OS — antrean kontribusi yang benar-benar menerima kiriman.
 *
 * ── MASALAH YANG DIPECAHKAN ───────────────────────────────────────────────
 * Formulir kontribusi sebelumnya memanggil `setSubmitted(true)` lalu
 * menampilkan "Masuk antrean kurasi". Tidak ada yang terkirim, tidak ada yang
 * tersimpan, dan tidak ada kurator yang akan pernah melihatnya. Itu bukan
 * bug kecil: seluruh janji aplikasi ini adalah bahwa pengetahuan warga
 * dihormati dan dicatat — dan pintu masuknya menelan kiriman tanpa jejak.
 *
 * Modul ini menutup pintu itu: setiap kiriman yang lolos empat gerbang
 * disimpan dengan nomor tiket, cap waktu, serta sidik SHA-256 dari isinya,
 * sehingga kontributor dapat menyebut nomornya dan kurator dapat memeriksa
 * bahwa isinya tidak berubah sejak diterima.
 *
 * ── YANG SENGAJA TIDAK DILAKUKAN ──────────────────────────────────────────
 * Kiriman TIDAK langsung masuk korpus. Ia masuk antrean `menunggu`, dan
 * hanya manusia yang dapat mengubahnya menjadi pengetahuan terbit. Aplikasi
 * ini tidak akan pernah menaikkan status kiriman sendiri.
 */

import { createHash } from "node:crypto";
import { readStore, updateStore } from "@/lib/store/json-store";
import {
  evaluateSubmission,
  type ContributionDraft,
  type SubmissionVerdict,
} from "@/lib/codex/contribution";

export type SubmissionState = "menunggu" | "diterima" | "ditolak";

export interface StoredSubmission {
  /** Nomor tiket yang dapat disebut kontributor: NF-K-2026-0001. */
  readonly ticket: string;
  readonly receivedAt: string;
  readonly state: SubmissionState;
  /** Sidik isi kiriman. Bila berubah, sidiknya juga berubah. */
  readonly seal: string;
  readonly draft: ContributionDraft;
  /** Hasil empat gerbang SAAT diterima, disimpan sebagai bukti. */
  readonly gates: readonly { readonly gate: string; readonly passed: boolean }[];
  /** IP tidak disimpan mentah — hanya sidiknya, cukup untuk menolak banjir. */
  readonly originSeal: string;
}

interface Store {
  readonly version: 1;
  readonly nextTicket: number;
  readonly items: readonly StoredSubmission[];
}

const FILE = "submissions.json";
const EMPTY: Store = { version: 1, nextTicket: 1, items: [] };

/** Batas kiriman per sidik asal per hari. Mencegah satu orang membanjiri antrean. */
const DAILY_LIMIT = 8;

function sealOf(draft: ContributionDraft): string {
  // Urutan kunci distabilkan supaya sidik tidak berubah hanya karena urutan
  // properti berbeda antar-versi TypeScript.
  const canonical = JSON.stringify([
    draft.kind,
    draft.title.trim(),
    draft.plantLocalName.trim(),
    draft.floraId,
    draft.partUsed.trim(),
    draft.preparation.trim(),
    draft.indication.trim(),
    draft.region.trim(),
    draft.consent,
    draft.consentNote.trim(),
    draft.sourceNote.trim(),
    draft.caveats.trim(),
  ]);
  return createHash("sha256").update(canonical).digest("hex");
}

function originSeal(ip: string): string {
  return createHash("sha256").update(`nf-origin:${ip}`).digest("hex").slice(0, 16);
}

function ticketFor(n: number): string {
  return `NF-K-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`;
}

function sameDay(iso: string, now: Date): boolean {
  const d = new Date(iso);
  return (
    d.getUTCFullYear() === now.getUTCFullYear() &&
    d.getUTCMonth() === now.getUTCMonth() &&
    d.getUTCDate() === now.getUTCDate()
  );
}

export interface AcceptResult {
  readonly accepted: boolean;
  readonly ticket?: string;
  readonly seal?: string;
  readonly verdict: SubmissionVerdict;
  /** Diisi bila kiriman ditolak karena batas harian, bukan karena isinya. */
  readonly throttled?: boolean;
}

/**
 * Terima kiriman bila lolos gerbang.
 *
 * Gerbang dijalankan DI SERVER, bukan hanya di peramban. Formulir sudah
 * menjalankannya untuk memberi umpan balik langsung, tetapi klien dapat
 * melewatinya — jadi keputusan akhir selalu di sini.
 */
export async function acceptSubmission(
  draft: ContributionDraft,
  ip: string,
  now = new Date(),
): Promise<AcceptResult> {
  const verdict = evaluateSubmission(draft);
  if (!verdict.canQueue) return { accepted: false, verdict };

  const origin = originSeal(ip);
  const seal = sealOf(draft);

  let result: AcceptResult | null = null;

  await updateStore<Store>(FILE, EMPTY, (store) => {
    const today = store.items.filter((s) => s.originSeal === origin && sameDay(s.receivedAt, now));

    if (today.length >= DAILY_LIMIT) {
      result = { accepted: false, verdict, throttled: true };
      return store; // tidak ada yang ditulis
    }

    // Kiriman identik yang sudah masuk tidak diduplikasi: nomor tiket yang
    // sama dikembalikan, supaya menekan tombol dua kali tidak menghasilkan
    // dua entri di antrean kurator.
    const duplicate = today.find((s) => s.seal === seal);
    if (duplicate) {
      result = { accepted: true, ticket: duplicate.ticket, seal, verdict };
      return store;
    }

    const ticket = ticketFor(store.nextTicket);
    const item: StoredSubmission = {
      ticket,
      receivedAt: now.toISOString(),
      state: "menunggu",
      seal,
      draft,
      gates: verdict.gates.map((g) => ({ gate: g.gate, passed: g.passed })),
      originSeal: origin,
    };

    result = { accepted: true, ticket, seal, verdict };
    return { ...store, nextTicket: store.nextTicket + 1, items: [item, ...store.items] };
  });

  return result ?? { accepted: false, verdict };
}

/** Antrean untuk kurator. Hanya kiriman, tanpa sidik asal. */
export async function listSubmissions(): Promise<readonly Omit<StoredSubmission, "originSeal">[]> {
  const store = await readStore<Store>(FILE, EMPTY);
  return store.items.map(({ originSeal: _origin, ...rest }) => rest);
}

/** Cari satu tiket — dipakai kontributor untuk memeriksa kirimannya sendiri. */
export async function findSubmission(ticket: string): Promise<StoredSubmission | undefined> {
  const store = await readStore<Store>(FILE, EMPTY);
  return store.items.find((s) => s.ticket === ticket);
}

export async function countSubmissions(): Promise<number> {
  const store = await readStore<Store>(FILE, EMPTY);
  return store.items.length;
}
