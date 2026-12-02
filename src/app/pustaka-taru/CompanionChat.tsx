"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSpeech } from "@/components/companion/useSpeech";
import {
  askWithMemory,
  COMPANION_PROMPTS,
  type CompanionAnswer,
} from "@/lib/agents/companion";
import {
  EMPTY_MEMORY,
  clearMemory,
  loadMemory,
  remember,
  saveMemory,
  type SessionMemory,
} from "@/lib/agents/session-memory";

interface Turn {
  readonly q: string;
  readonly a: CompanionAnswer;
}

export function CompanionChat() {
  const [q, setQ] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [memory, setMemory] = useState<SessionMemory>(EMPTY_MEMORY);
  const endRef = useRef<HTMLDivElement>(null);
  const { supported, speak: speakRaw, stop } = useSpeech();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns]);

  // Muat ingatan sesi sekali, di klien. Dibungkus try di dalam helper.
  const [hydrated, setHydrated] = useState(false);
  if (!hydrated) {
    setHydrated(true);
    const loaded = loadMemory();
    if (loaded.turns.length > 0) setMemory(loaded);
  }

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (text: string, idx: number) => {
      setSpeakingIdx(idx);
      speakRaw(text, () => setSpeakingIdx(null));
    },
    [speakRaw],
  );

  const halt = useCallback(() => {
    stop();
    setSpeakingIdx(null);
  }, [stop]);

  const ask = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      const a = askWithMemory(text, memory);
      const next = remember(memory, text, a);
      setMemory(next);
      saveMemory(next);
      setTurns((t) => {
        const idx = t.length;
        if (voiceOn && supported) speak([a.text, ...a.details].join(". "), idx);
        return [...t, { q: text, a }];
      });
      setQ("");
    },
    [speak, supported, voiceOn, memory],
  );

  return (
    <section className="overflow-hidden rounded-card border border-line/80 bg-white">
      <div className="min-h-[20rem] space-y-4 px-4 py-4">
        {turns.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-[13px] font-extrabold text-deep">Mulai dengan salah satu</p>
            <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
              Saya tidak tahu hal di luar korpus. Pertanyaan yang tidak ada catatannya akan saya
              tolak — itu memang tujuannya.
            </p>
            <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
              {COMPANION_PROMPTS.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => ask(p)}
                    className="min-h-9 rounded-pill border border-line bg-cream px-3 py-1 text-[11px] font-bold text-deep transition hover:border-leaf/60"
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <ul className="space-y-4">
          {turns.map((t, i) => (
            <li key={`${t.q}-${i}`} className="space-y-2">
              <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-deep px-3.5 py-2 text-[12px] font-bold text-white">
                {t.q}
              </p>
              <div
                className={`max-w-[92%] rounded-2xl rounded-bl-sm border px-3.5 py-2.5 ${
                  t.a.empty ? "border-dashed border-line bg-cream/60" : "border-line bg-white"
                }`}
              >
                <p className="text-[13px] leading-relaxed text-ink/90">{t.a.text}</p>

                {t.a.details.length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {t.a.details.map((d) => (
                      <li key={d} className="flex gap-1.5 text-[11px] leading-relaxed text-muted">
                        <span aria-hidden="true" className="mt-0.5 text-leaf">
                          ·
                        </span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {t.a.sources.length > 0 ? (
                  <div className="mt-2.5 border-t border-line/60 pt-2">
                    <p className="text-[9px] font-extrabold tracking-wide text-muted uppercase">
                      Sumber di korpus
                    </p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {t.a.sources.map((s) => (
                        <li key={s.href}>
                          <Link
                            href={s.href}
                            className="inline-block rounded-pill bg-leaf/10 px-2.5 py-1 text-[10px] font-bold text-leaf hover:bg-leaf/20"
                          >
                            {s.label} →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {t.a.href ? (
                  <Link
                    href={t.a.href}
                    className="mt-2 inline-flex min-h-8 items-center text-[11px] font-extrabold text-deep underline underline-offset-2"
                  >
                    Buka halaman lengkap →
                  </Link>
                ) : null}

                {supported ? (
                  <button
                    type="button"
                    onClick={() =>
                      speakingIdx === i
                        ? halt()
                        : speak([t.a.text, ...t.a.details].join(". "), i)
                    }
                    className="mt-2 inline-flex min-h-8 items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-[10px] font-bold text-deep transition hover:border-leaf/60"
                  >
                    {speakingIdx === i ? "■ Hentikan suara" : "▶ Bacakan jawaban"}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
        className="border-t border-line/70 bg-cream/50 px-3 py-2.5"
      >
        <div className="flex items-center gap-2">
          <label htmlFor="pustaka-taru-q" className="sr-only">
            Pertanyaan
          </label>
          <input
            id="pustaka-taru-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Contoh: apa itu sambiloto?"
            className="nf-input min-h-11 flex-1 text-[13px]"
          />
          <button type="submit" disabled={!q.trim()} className="nf-btn-primary min-h-11 px-4 text-xs">
            Tanya
          </button>
          {turns.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setTurns([]);
                halt();
                setMemory(EMPTY_MEMORY);
                clearMemory();
              }}
              className="min-h-11 px-2 text-[11px] font-bold text-muted underline"
            >
              Bersihkan
            </button>
          ) : null}
        </div>
        {memory.lastEntityLabel ? (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
            <span>
              Ingat sesi ini:{" "}
              <strong className="text-deep">{memory.lastEntityLabel}</strong> · hanya di
              perangkat ini
            </span>
            <button
              type="button"
              onClick={() => {
                setMemory(EMPTY_MEMORY);
                clearMemory();
              }}
              className="rounded-pill border border-line px-1.5 py-0.5 font-bold text-deep hover:border-leaf/60"
            >
              lupakan
            </button>
          </p>
        ) : null}
        {supported ? (
          <label className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-muted">
            <input
              type="checkbox"
              checked={voiceOn}
              onChange={(e) => {
                setVoiceOn(e.target.checked);
                if (!e.target.checked) halt();
              }}
            />
            Bacakan setiap jawaban otomatis · suara bawaan browser, Bahasa Indonesia
          </label>
        ) : (
          <p className="mt-1 text-[10px] text-muted">
            Browser ini tidak menyediakan suara. Teks tetap berfungsi penuh.
          </p>
        )}
      </form>
    </section>
  );
}
