"use client";

import { DRUG_GROUPS, DRUG_PRESETS } from "@/lib/domain/drug-groups";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { RiskBadge } from "@/components/ui/RiskBadge";
import { ApiError, apiPost } from "@/lib/client/api";

interface SpeciesOption {
  id: string;
  commonName: string;
  scientificName: string;
  toxic: boolean;
}

interface Verdict {
  level: "MERAH" | "KUNING" | "HIJAU" | "TIDAK_DIKETAHUI";
  headline: string;
  detail: string;
  action: string;
  advisory: string;
  citations: string[];
}

interface TriageItem extends Verdict {
  matchedSpecies: string[];
}

/**
 * Obat resep yang paling sering ditanyakan dalam kaitannya dengan jamu.
 *
 * ── MENGAPA DAFTAR INI PANJANG, DAN MENGAPA DIKELOMPOKKAN ─────────────────
 * Versi sebelumnya berisi enam obat tanpa pengelompokan. Enam terlalu sedikit:
 * pengguna yang minum obat jantung, pengencer darah, atau obat tidur hampir
 * selalu tidak menemukan obatnya, lalu berhenti memeriksa — padahal justru
 * merekalah yang paling perlu peringatan.
 *
 * Sekarang dikelompokkan menurut golongan terapi, karena orang mengenali
 * obatnya lewat penyakitnya ("obat darah tinggi saya"), bukan lewat nama
 * generiknya. Daftar ini BUKAN daftar lengkap obat dunia — ia pintu masuk yang
 * lebih sering kena, dan kolom "Obat lain" tetap menerima nama apa pun.
 */
export function InteraksiClient({ species }: { species: SpeciesOption[] }) {
  const params = useSearchParams();
  const initial = params.get("species");
  const [selected, setSelected] = useState<string[]>(
    initial && species.some((s) => s.id === initial) ? [initial] : [],
  );
  const [drugs, setDrugs] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [mode, setMode] = useState<"species" | "catalogue">("species");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [triage, setTriage] = useState<TriageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (list: string[], value: string, max: number) =>
    list.includes(value)
      ? list.filter((v) => v !== value)
      : [...list, value].slice(0, max);

  const addCustom = () => {
    const v = custom.trim();
    if (v.length < 2) return;
    setDrugs((cur) => (cur.includes(v) ? cur : [...cur, v].slice(0, 8)));
    setCustom("");
  };

  const check = useCallback(async () => {
    setError(null);
    setVerdict(null);
    setTriage([]);
    if (drugs.length === 0) {
      setError("Pilih atau tulis minimal satu obat dokter terlebih dahulu.");
      return;
    }
    if (mode === "species" && selected.length === 0) {
      setError("Pilih minimal satu herbal yang Anda konsumsi.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "species") {
        const results = await Promise.all(
          selected.map((id) =>
            apiPost<{ verdict: Verdict }>("/api/interactions", {
              speciesId: id,
              drugs,
            }),
          ),
        );
        const worst = results
          .map((r) => r.verdict)
          .sort((a, b) => rank(b.level) - rank(a.level))[0]!;
        setVerdict(worst);
      } else {
        const data = await apiPost<{ results: TriageItem[] }>(
          "/api/interactions",
          { drugs },
        );
        setTriage(data.results);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal memeriksa interaksi.",
      );
    } finally {
      setLoading(false);
    }
  }, [drugs, mode, selected]);

  return (
    <div className="space-y-4">
      <div className="nf-card bg-danger-soft border-danger/40">
        <p className="text-[12px] font-extrabold text-red-900">
          Darurat? Jika terjadi perdarahan, sesak, atau pingsan setelah minum
          herbal + obat:
        </p>
        <p className="mt-1 text-[12px] text-red-900">
          Hubungi <strong>119</strong> atau datang ke IGD terdekat. Untuk
          keracunan tanaman, bawa sisa bahan. SIKER Kemenkes: 021-522-4946 (24
          jam).
        </p>
      </div>

      <section aria-labelledby="obat-saya" className="nf-card">
        <h2 id="obat-saya" className="text-sm font-extrabold text-deep">
          1. Obat dokter Anda
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Pilih semua yang sedang Anda minum. {DRUG_PRESETS.length} obat
          tersering, dikelompokkan menurut golongan — atau tulis sendiri di
          kolom paling bawah.
        </p>

        {/*
          Dikelompokkan, bukan satu daftar panjang. Tiga puluh enam tombol
          berderet tanpa judul lebih sulit dipindai daripada delapan kelompok
          kecil: orang mencari lewat penyakitnya ("obat darah tinggi saya"),
          bukan lewat nama generik yang belum tentu ia hafal.
        */}
        <div className="mt-3 space-y-3">
          {DRUG_GROUPS.map((g) => (
            <div key={g.grup}>
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">
                {g.grup}
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {g.obat.map((d) => {
                  const active = drugs.includes(d);
                  return (
                    <li key={d}>
                      <button
                        type="button"
                        onClick={() => setDrugs((cur) => toggle(cur, d, 8))}
                        aria-pressed={active}
                        className={`rounded-pill border px-2.5 py-1.5 text-[12px] font-bold transition ${
                          active
                            ? "border-danger bg-danger-soft text-red-900"
                            : "border-line bg-white text-deep hover:border-leaf/40"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {d}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <label htmlFor="obat-custom" className="sr-only">
            Nama obat lain
          </label>
          <input
            id="obat-custom"
            className="nf-input"
            placeholder="Obat lain, mis. Simvastatin…"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            maxLength={60}
          />
          <button
            type="button"
            className="nf-btn-ghost shrink-0 px-3"
            onClick={addCustom}
          >
            Tambah
          </button>
        </div>
        {drugs.length > 0 ? (
          <p className="mt-2 text-[11px] text-muted">
            Terpilih: <strong className="text-deep">{drugs.join(" · ")}</strong>{" "}
            <button
              type="button"
              className="font-bold text-danger underline"
              onClick={() => setDrugs([])}
            >
              hapus semua
            </button>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="herbal" className="nf-card">
        <h2 id="herbal" className="text-sm font-extrabold text-deep">
          2. Herbal yang dikonsumsi
        </h2>
        <div className="mt-2 flex gap-1 rounded-xl bg-cream p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "species"}
            onClick={() => setMode("species")}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[12px] font-bold ${
              mode === "species"
                ? "bg-white text-deep shadow-card"
                : "text-muted"
            }`}
          >
            Pilih herbal
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "catalogue"}
            onClick={() => setMode("catalogue")}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[12px] font-bold ${
              mode === "catalogue"
                ? "bg-white text-deep shadow-card"
                : "text-muted"
            }`}
          >
            Periksa seluruh katalog
          </button>
        </div>

        {mode === "species" ? (
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {species.map((s) => {
              const active = selected.includes(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelected((cur) => toggle(cur, s.id, 4))}
                    aria-pressed={active}
                    className={`w-full rounded-xl border px-2.5 py-2 text-left transition ${
                      active
                        ? "border-leaf bg-ok-soft"
                        : "border-line bg-white hover:border-leaf/40"
                    }`}
                  >
                    <span className="block text-[12px] font-extrabold text-deep">
                      {active ? "✓ " : ""}
                      {s.commonName}
                    </span>
                    <span className="block truncate text-[10px] italic text-muted">
                      {s.scientificName}
                    </span>
                    {s.toxic ? (
                      <span className="mt-0.5 inline-block text-[10px] font-bold text-danger">
                        ⚠ beracun
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-[12px] text-muted">
            Sistem akan memeriksa semua herbal published terhadap obat Anda dan
            menampilkan yang berisiko KUNING atau MERAH saja.
          </p>
        )}
      </section>

      <button
        type="button"
        onClick={check}
        disabled={loading}
        className="nf-btn-danger w-full"
      >
        {loading ? "Memeriksa…" : "🩺 Periksa interaksi"}
      </button>

      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft p-3 text-[13px] font-semibold text-red-900"
        >
          {error}
        </p>
      ) : null}

      {verdict ? <VerdictCard verdict={verdict} /> : null}

      {triage.length > 0 ? (
        <section aria-labelledby="hasil-katalog" className="space-y-2">
          <h2 id="hasil-katalog" className="text-sm font-extrabold text-deep">
            {triage.length} herbal berisiko dengan obat Anda
          </h2>
          {triage.map((t) => (
            <div key={t.matchedSpecies.join("-")} className="nf-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-extrabold text-deep">
                  {t.matchedSpecies
                    .map(
                      (id) =>
                        species.find((s) => s.id === id)?.commonName ?? id,
                    )
                    .join(", ")}
                </p>
                <RiskBadge level={t.level} />
              </div>
              <p className="mt-1 text-[12px] text-muted">{t.detail}</p>
              <p className="mt-1 text-[11px] font-semibold text-deep">
                {t.action}
              </p>
            </div>
          ))}
        </section>
      ) : null}

      <p className="rounded-card border border-line bg-white p-3 text-[11px] leading-relaxed text-muted">
        Daftar interaksi ini bersumber dari FHI Edisi II, EMA HMPC, dan tinjauan
        klinis terpublikasi. Hasil <strong>TIDAK_DIKETAHUI</strong> berarti data
        belum tersedia — bukan berarti aman. Informasi edukasi, bukan pengganti
        resep dokter (UU 17/2023).
      </p>

      <Link href="/scan" className="nf-btn-ghost w-full">
        Punya tanaman? Pindai dulu dengan Herba-Scan →
      </Link>
    </div>
  );
}

function rank(level: Verdict["level"]): number {
  return { MERAH: 3, KUNING: 2, HIJAU: 1, TIDAK_DIKETAHUI: 0 }[level];
}

function VerdictCard({ verdict }: { verdict: Verdict }) {
  const tone =
    verdict.level === "MERAH"
      ? "border-danger bg-danger-soft"
      : verdict.level === "KUNING"
        ? "border-warn bg-warn-soft"
        : verdict.level === "HIJAU"
          ? "border-ok bg-ok-soft"
          : "border-line bg-cream";
  return (
    <section
      aria-live="polite"
      className={`rounded-card border-2 p-4 ${tone}`}
      role="alert"
    >
      <RiskBadge level={verdict.level} />
      <h2 className="mt-2 text-base font-extrabold text-deep">
        {verdict.headline}
      </h2>
      <p className="mt-1 text-[13px] text-ink">{verdict.detail}</p>
      <p className="mt-2 rounded-xl bg-white/70 p-2 text-[12px] font-semibold text-deep">
        {verdict.action}
      </p>
      {verdict.citations.length > 0 ? (
        <p className="mt-2 text-[10px] text-muted">
          Sitasi: {verdict.citations.join(", ")}
        </p>
      ) : null}
      <p className="mt-1 text-[10px] text-muted">{verdict.advisory}</p>
    </section>
  );
}
