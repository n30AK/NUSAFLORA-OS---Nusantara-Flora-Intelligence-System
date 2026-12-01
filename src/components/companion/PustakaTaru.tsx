"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSpeech } from "@/components/companion/useSpeech";
import {
  askCompanion,
  COMPANION_DISCLAIMER,
  COMPANION_PROMPTS,
  companionCoverage,
  type CompanionAnswer,
} from "@/lib/agents/companion";

interface Turn {
  readonly q: string;
  readonly a: CompanionAnswer;
}

/**
 * Pustaka Taru — a dockable explainer.
 *
 * "Pustaka" = book/library (Skt. pustaka); "taru" = tree (Skt. taru, Jw. taru).
 * The name is a promise about the mechanism, not just decoration: it is a
 * *library of trees* you consult, not an authority who pronounces.
 *
 * Two hard design constraints:
 *  1. It reads only from the corpus. `askCompanion` is deterministic, so the
 *     UI has no "thinking" state to fake — answers are instant or absent.
 *  2. Voice uses the browser SpeechSynthesis API. Nothing is spoken that was
 *     not first rendered as vetted text on screen.
 */
export function PustakaTaru() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { supported: voiceSupported, speak: speakRaw, stop: stopRaw } = useSpeech();

  // Focus the composer when the panel opens. No setState here — the dock is
  // closed on mount and only the user's click opens it.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const speak = useCallback(
    (text: string) => {
      setSpeaking(true);
      speakRaw(text, () => setSpeaking(false));
    },
    [speakRaw],
  );

  const stop = useCallback(() => {
    stopRaw();
    setSpeaking(false);
  }, [stopRaw]);

  // Stop speech when the panel closes — a voice that keeps talking after you
  // dismissed it is a bug, not a feature. Runs on a user-driven transition.
  const close = useCallback(() => {
    setOpen(false);
    stop();
  }, [stop]);

  const ask = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const a = askCompanion(text);
      setTurns((t) => [...t.slice(-4), { q: text, a }]);
      setQ("");
      if (voiceOn) speak([a.text, ...a.details].join(". "));
    },
    [speak, voiceOn],
  );

  const cov = companionCoverage();

  return (
    <>
      {/* ── Launcher ─────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="pustaka-taru-panel"
        className="fixed right-3 z-40 flex min-h-12 max-lg:bottom-[calc(var(--nf-spacing-nav,76px)+0.75rem)] lg:bottom-3 items-center gap-2 rounded-pill bg-deep px-4 py-2.5 text-left text-white shadow-lg transition hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold text-[13px] font-extrabold text-deep">
          ᮔ
        </span>
        <span className="min-w-0">
          <span className="block text-[12px] leading-tight font-extrabold">Pustaka Taru</span>
          <span className="block text-[10px] leading-tight text-white/70">
            {open ? "Tutup pendamping" : "Tanya isi korpus"}
          </span>
        </span>
      </button>

      {/* ── Panel ────────────────────────────────────────────────── */}
      {open ? (
        <div
          id="pustaka-taru-panel"
          role="dialog"
          aria-label="Pustaka Taru"
          aria-modal="false"
          className="fixed inset-x-2 z-40 flex max-h-[calc(100dvh-var(--nf-spacing-nav,76px)-6rem)] flex-col max-lg:bottom-[calc(var(--nf-spacing-nav,76px)+4.5rem)] lg:bottom-20 lg:max-h-[72vh] overflow-hidden rounded-card border border-line bg-white shadow-2xl sm:inset-x-auto sm:right-3 sm:w-[26rem]"
        >
          <header className="flex items-start justify-between gap-2 border-b border-line/70 bg-deep px-3.5 py-2.5 text-white">
            <div className="min-w-0">
              <p className="text-[12px] leading-tight font-extrabold">Pustaka Taru</p>
              <p className="text-[10px] leading-tight text-white/70">
                {cov.species} spesies · {cov.recipes} resep · {cov.socialIntents} niat · tanpa model bahasa
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-white/80 hover:bg-white/10"
            >
              Tutup
            </button>
          </header>

          {/* Disclaimer sits above the conversation, permanently. */}
          <p className="border-b border-line/70 bg-warn-soft/50 px-3.5 py-2 text-[10px] leading-relaxed text-amber-950">
            {COMPANION_DISCLAIMER} <strong>Bukan pengganti dokter.</strong> Darurat:{" "}
            <a href="tel:119" className="font-extrabold underline">
              119
            </a>
          </p>

          <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
            {turns.length === 0 ? (
              <div>
                <p className="text-[11px] leading-relaxed text-muted">
                  Saya hanya tahu isi korpus. Coba salah satu:
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {COMPANION_PROMPTS.map((p) => (
                    <li key={p}>
                      <button
                        type="button"
                        onClick={() => ask(p)}
                        className="rounded-pill border border-line bg-cream px-2.5 py-1 text-[11px] font-bold text-deep transition hover:border-leaf/60"
                      >
                        {p}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <ul className="space-y-3">
              {turns.map((t, i) => (
                <li key={`${t.q}-${i}`} className="space-y-1.5">
                  <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-deep px-3 py-1.5 text-[11px] font-bold text-white">
                    {t.q}
                  </p>
                  <div
                    className={`rounded-2xl rounded-bl-sm border px-3 py-2 ${
                      t.a.empty ? "border-dashed border-line bg-cream/60" : "border-line bg-white"
                    }`}
                  >
                    <p className="text-[12px] leading-relaxed text-ink/90">{t.a.text}</p>
                    {t.a.details.length > 0 ? (
                      <ul className="mt-1.5 space-y-1">
                        {t.a.details.map((d) => (
                          <li key={d} className="flex gap-1.5 text-[11px] leading-snug text-muted">
                            <span aria-hidden="true" className="text-leaf">
                              ·
                            </span>
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {t.a.sources.length > 0 ? (
                      <ul className="mt-2 flex flex-wrap gap-1.5 border-t border-line/60 pt-1.5">
                        {t.a.sources.map((s) => (
                          <li key={s.href}>
                            <Link
                              href={s.href}
                              className="inline-block rounded-pill bg-leaf/10 px-2 py-0.5 text-[10px] font-bold text-leaf hover:bg-leaf/20"
                            >
                              {s.label} →
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {t.a.href ? (
                      <Link
                        href={t.a.href}
                        className="mt-2 inline-flex min-h-8 items-center text-[11px] font-extrabold text-deep underline underline-offset-2"
                      >
                        Buka halaman lengkap →
                      </Link>
                    ) : null}
                    {voiceSupported ? (
                      <button
                        type="button"
                        onClick={() =>
                          speaking
                            ? stop()
                            : speak([t.a.text, ...t.a.details].join(". "))
                        }
                        className="mt-1.5 text-[10px] font-bold text-muted underline hover:text-deep"
                      >
                        {speaking ? "■ Hentikan suara" : "▶ Bacakan"}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
            className="border-t border-line/70 bg-cream/50 px-2.5 py-2"
          >
            <div className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tanya nama tumbuhan, resep, atau keluhan…"
                aria-label="Pertanyaan untuk Pustaka Taru"
                className="nf-input min-h-10 flex-1 text-[12px]"
              />
              <button
                type="submit"
                disabled={!q.trim()}
                className="nf-btn-primary min-h-10 shrink-0 px-3 text-[11px]"
              >
                Tanya
              </button>
            </div>
            {voiceSupported ? (
              <label className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-muted">
                <input
                  type="checkbox"
                  checked={voiceOn}
                  onChange={(e) => {
                    setVoiceOn(e.target.checked);
                    if (!e.target.checked) stop();
                  }}
                />
                Bacakan jawaban otomatis (suara browser)
              </label>
            ) : (
              <p className="mt-1 text-[10px] text-muted">
                Browser ini tidak menyediakan suara. Teks tetap tersedia.
              </p>
            )}
          </form>
        </div>
      ) : null}
    </>
  );
}
