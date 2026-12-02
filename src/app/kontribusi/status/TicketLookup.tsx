"use client";

import { useEffect, useState } from "react";

interface TicketState {
  tiket: string;
  diterima: string;
  tahap: "menunggu" | "diterima" | "ditolak";
  gerbang: readonly { gate: string; passed: boolean }[];
}

const TAHAP_LABEL: Record<TicketState["tahap"], { label: string; hint: string; tone: string }> = {
  menunggu: {
    label: "Menunggu kurator",
    hint: "Kiriman sudah diterima dan sedang menunggu diperiksa manusia.",
    tone: "bg-info-soft text-info",
  },
  diterima: {
    label: "Diterima ke korpus",
    hint: "Kurator memeriksa dan menerimanya sebagai varian lisan.",
    tone: "bg-ok-soft text-ok",
  },
  ditolak: {
    label: "Belum dapat diterima",
    hint: "Kurator menolak kiriman ini. Isinya tetap tersimpan agar Anda dapat menanyakannya.",
    tone: "bg-warn-soft text-warn",
  },
};

const GATE_LABEL: Record<string, string> = {
  batas: "Batas isi",
  consent: "Izin pemilik pengetahuan",
  plausibility: "Kewajaran isi",
  safety: "Keamanan pemakaian",
};

export function TicketLookup({ initial = "" }: { initial?: string }) {
  const [tiket, setTiket] = useState(initial);
  const [state, setState] = useState<TicketState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function look(raw: string) {
    const value = raw.trim().toUpperCase();
    if (!value || busy) return;
    setBusy(true);
    setError(null);
    setState(null);
    try {
      const res = await fetch(`/api/kontribusi/${encodeURIComponent(value)}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: TicketState;
        error?: { message: string };
      };
      if (!json.ok || !json.data) {
        setError(json.error?.message ?? "Tiket tidak ditemukan.");
        return;
      }
      setState(json.data);
    } catch {
      setError("Jaringan terputus. Coba lagi sebentar.");
    } finally {
      setBusy(false);
    }
  }

  /*
   * Nomor tiket dari tautan hasil kiriman dibuka otomatis, supaya kontributor
   * tidak perlu menyalinnya sama sekali.
   *
   * Pemeriksaan dijadwalkan sebagai tugas, bukan dipanggil langsung di badan
   * efek: `look` memanggil `setBusy`/`setState` lebih dulu, dan memanggilnya
   * serempak di dalam efek memicu render berantai yang ditolak aturan
   * `react-hooks/set-state-in-effect`.
   */
  useEffect(() => {
    if (!initial) return;
    const id = setTimeout(() => void look(initial), 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tahap = state ? TAHAP_LABEL[state.tahap] : null;

  return (
    <div className="max-w-xl space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void look(tiket);
        }}
        className="flex flex-wrap gap-2"
      >
        <label className="min-w-0 flex-1">
          <span className="mb-1 block text-[11px] font-bold text-muted">Nomor tiket</span>
          <input
            value={tiket}
            onChange={(e) => setTiket(e.target.value)}
            placeholder="NF-K-2026-0001"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-btn border border-line bg-white px-3 py-2 font-mono text-[13px] text-deep uppercase placeholder:normal-case placeholder:text-muted/60"
          />
        </label>
        <button type="submit" disabled={busy || !tiket.trim()} className="nf-btn-primary self-end disabled:opacity-60">
          {busy ? "Memeriksa…" : "Periksa"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="rounded-xl border-2 border-warn/40 bg-warn-soft/50 px-3 py-2.5 text-[12px] font-bold text-deep">
          {error}
        </p>
      ) : null}

      {state && tahap ? (
        <section className="rounded-card border border-line/80 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`nf-badge ${tahap.tone}`}>{tahap.label}</span>
            <span className="font-mono text-[12px] font-extrabold text-deep">{state.tiket}</span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">{tahap.hint}</p>
          <p className="mt-1 font-mono text-[11px] text-muted">
            Diterima {new Date(state.diterima).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
          </p>

          <h2 className="mt-3 text-[12px] font-extrabold text-deep">Gerbang yang dilewati</h2>
          <ul className="mt-1.5 space-y-1">
            {state.gerbang.map((g) => (
              <li key={g.gate} className="flex items-center gap-2 text-[12px]">
                <span
                  aria-hidden="true"
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${
                    g.passed ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"
                  }`}
                >
                  {g.passed ? "✓" : "!"}
                </span>
                <span className="text-ink/85">{GATE_LABEL[g.gate] ?? g.gate}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-[11px] leading-relaxed text-muted">
        Nomor tiket berurutan, jadi orang lain dapat menebaknya. Karena itu halaman ini hanya
        menampilkan tahap dan gerbang — tidak pernah isi kiriman, nama, atau alamat surel.
      </p>
    </div>
  );
}
