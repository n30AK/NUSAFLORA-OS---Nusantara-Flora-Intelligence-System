"use client";

import { usePreferences } from "@/components/providers/PreferencesProvider";

export function PreferencesPanel() {
  const { prefs, setPref, reset, hydrated } = usePreferences();

  const toggles = [
    {
      key: "senior" as const,
      label: "Mode Mbah",
      hint: "Teks lebih besar, jarak baris lega, tombol lebih tinggi.",
      emoji: "👵",
    },
    {
      key: "highContrast" as const,
      label: "Kontras tinggi",
      hint: "Palet hitam-putih untuk penglihatan lemah / di bawah matahari.",
      emoji: "◐",
    },
    {
      key: "reduceMotion" as const,
      label: "Kurangi animasi",
      hint: "Matikan transisi dan animasi berulang.",
      emoji: "🎞️",
    },
  ];

  return (
    <section id="aksesibilitas" aria-labelledby="pref" className="nf-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="pref" className="text-sm font-extrabold text-deep">
            Preferensi tampilan
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Tersimpan di perangkat ini saja (localStorage).
          </p>
        </div>
        <button type="button" onClick={reset} className="nf-btn-ghost px-3 py-1.5 text-[11px]">
          Reset
        </button>
      </div>

      {!hydrated ? (
        <div className="mt-3 space-y-2" aria-hidden="true">
          <div className="nf-skeleton h-12 w-full" />
          <div className="nf-skeleton h-12 w-full" />
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {toggles.map((t) => (
            <li key={t.key}>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line p-3">
                <span>
                  <span className="block text-[12px] font-extrabold text-deep">
                    <span aria-hidden="true" className="mr-1">
                      {t.emoji}
                    </span>
                    {t.label}
                  </span>
                  <span className="block text-[11px] text-muted">{t.hint}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={prefs[t.key]}
                  onChange={(e) => setPref(t.key, e.target.checked)}
                  className="peer sr-only"
                  aria-label={t.label}
                />
                <span
                  aria-hidden="true"
                  className={`relative h-6 w-11 shrink-0 rounded-pill transition ${
                    prefs[t.key] ? "bg-leaf" : "bg-line"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                      prefs[t.key] ? "left-[1.375rem]" : "left-0.5"
                    }`}
                  />
                </span>
              </label>
            </li>
          ))}
          <li>
            <label className="block rounded-xl border border-line p-3">
              <span className="text-[12px] font-extrabold text-deep">Bahasa antarmuka</span>
              <select
                className="nf-input mt-1"
                value={prefs.language}
                onChange={(e) => setPref("language", e.target.value as "id" | "jv")}
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="jv">Basa Jawa (istilah lokal)</option>
              </select>
            </label>
          </li>
        </ul>
      )}
    </section>
  );
}
