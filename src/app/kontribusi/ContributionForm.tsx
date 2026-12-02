"use client";

import { useState } from "react";
import {
  evaluateSubmission,
  GATE_INTRO,
  type ConsentBasis,
  type ContributionDraft,
} from "@/lib/codex/contribution";
import { FLORA } from "@/lib/codex/flora";

const EMPTY: ContributionDraft = {
  kind: "resep",
  title: "",
  plantLocalName: "",
  floraId: null,
  partUsed: "",
  preparation: "",
  indication: "",
  region: "",
  consent: "sendiri",
  consentNote: "",
  sourceNote: "",
  caveats: "",
};

const CONSENT_OPTIONS: { id: ConsentBasis; label: string; hint: string }[] = [
  { id: "sendiri", label: "Praktik keluarga saya", hint: "Anda sendiri yang memakainya" },
  { id: "penutur-izin", label: "Dari penutur, dengan izin", hint: "Orang tua, dukun, tabib — sudah mengizinkan" },
  { id: "pustaka", label: "Dari buku atau jurnal", hint: "Sebutkan judul dan penulis" },
  { id: "komunal", label: "Pengetahuan komunitas/adat", hint: "Harus lewat NUSA-PUSAKA + FPIC" },
];

export function ContributionForm() {
  const [form, setForm] = useState<ContributionDraft>(EMPTY);
  /*
   * `ticket` menggantikan bendera "sudah kirim". Bedanya penting: versi
   * sebelumnya hanya menyetel `true` dan menampilkan "Masuk antrean kurasi"
   * tanpa ada apa pun yang terkirim. Sekarang nomor tiket hanya ada bila
   * server benar-benar menerima kiriman.
   */
  const [ticket, setTicket] = useState<string | null>(null);
  const [seal, setSeal] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [serverErrors, setServerErrors] = useState<readonly string[]>([]);

  async function submit() {
    if (sending || !verdict.canQueue) return;
    setSending(true);
    setServerErrors([]);
    try {
      const res = await fetch("/api/kontribusi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { tiket?: string; sidik?: string };
        error?: { message: string; details?: string[] };
      };
      if (!json.ok || !json.data?.tiket) {
        setServerErrors(json.error?.details?.length ? json.error.details : [json.error?.message ?? "Kiriman gagal dikirim."]);
        return;
      }
      setTicket(json.data.tiket);
      setSeal(json.data.sidik ?? null);
    } catch {
      setServerErrors(["Jaringan terputus. Kiriman Anda belum terkirim — coba lagi."]);
    } finally {
      setSending(false);
    }
  }

  const set = <K extends keyof ContributionDraft>(k: K) => (
    v: ContributionDraft[K],
  ) => setForm((f) => ({ ...f, [k]: v }));

  /*
   * Dihitung langsung, bukan lewat `useMemo`. Empat gerbang ini murni dan
   * murah (beberapa regex atas beberapa ratus karakter), dan memoisasi di
   * dalam komponen yang kini juga memuat fungsi async membuat React Compiler
   * melewati optimasinya untuk seluruh komponen — lebih mahal daripada yang
   * dihemat.
   */
  const verdict = evaluateSubmission(form);
  const touched = form.title.length > 0 || form.preparation.length > 0;

  return (
    <div className="space-y-5">
      {/* ── Live gate panel ─────────────────────────────────────────── */}
      <section
        aria-live="polite"
        className="rounded-card border border-line/70 bg-white p-4"
      >
        <p className="text-[10px] font-extrabold tracking-[0.16em] text-deep uppercase">
          Tiga gerbang · dinilai sambil Anda menulis
        </p>
        <ul className="mt-2.5 space-y-2">
          {verdict.gates.map((g) => (
            <li
              key={g.gate}
              className={`rounded-xl border p-2.5 ${
                g.passed
                  ? g.warnings.length > 0
                    ? "border-warn/40 bg-warn-soft/40"
                    : "border-ok/40 bg-ok-soft/40"
                  : "border-danger/40 bg-danger-soft/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-extrabold text-deep">{g.label}</p>
                <span
                  className={`rounded-pill px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                    g.passed
                      ? g.warnings.length > 0
                        ? "bg-warn text-white"
                        : "bg-ok text-white"
                      : "bg-danger text-white"
                  }`}
                >
                  {g.passed ? (g.warnings.length > 0 ? "catatan" : "lolos") : "tertahan"}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-muted">{GATE_INTRO[g.gate]}</p>
              {g.blockers.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {g.blockers.map((b) => (
                    <li key={b} className="flex gap-1.5 text-[11px] leading-snug text-danger">
                      <span aria-hidden="true">✕</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {g.warnings.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {g.warnings.map((w) => (
                    <li key={w} className="flex gap-1.5 text-[11px] leading-snug text-amber-900">
                      <span aria-hidden="true">!</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        {touched ? (
          <p
            className={`mt-2.5 rounded-lg p-2 text-[11px] font-bold leading-snug ${
              verdict.canQueue ? "bg-ok-soft text-green-900" : "bg-cream text-muted"
            }`}
          >
            {verdict.summary}
          </p>
        ) : null}
      </section>

      {/* ── Form ────────────────────────────────────────────────────── */}
      <section className="rounded-card border border-line/70 bg-white p-4">
        <h2 className="text-sm font-extrabold text-deep">Isi pengetahuan Anda</h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
          Tidak ada satu pun kolom yang menjadi bukti. Yang Anda kirim adalah usulan —
          kurator manusia yang memutuskan.
        </p>

        <div className="mt-3 space-y-3">
          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Jenis kontribusi
            </span>
            <select
              className="nf-input mt-1"
              value={form.kind}
              onChange={(e) => set("kind")(e.target.value as ContributionDraft["kind"])}
            >
              <option value="resep">Resep / ramuan</option>
              <option value="budidaya">Cara budidaya</option>
              <option value="lahan">Praktik lahan</option>
              <option value="koreksi">Koreksi data yang ada</option>
              <option value="sumber">Sumber pustaka baru</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Judul
            </span>
            <input
              className="nf-input mt-1"
              value={form.title}
              onChange={(e) => set("title")(e.target.value)}
              placeholder="Jamu kunyit asam untuk nyeri haid"
              maxLength={140}
            />
          </label>

          <div>
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Tumbuhan
            </span>
            <select
              className="nf-input mt-1"
              value={form.floraId ?? ""}
              onChange={(e) => set("floraId")(e.target.value || null)}
            >
              <option value="">— pilih dari korpus —</option>
              {FLORA.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.commonName} · {f.scientificName}
                </option>
              ))}
            </select>
            <input
              className="nf-input mt-1.5"
              value={form.plantLocalName}
              onChange={(e) => set("plantLocalName")(e.target.value)}
              placeholder="Nama lokal bila berbeda (mis. temu ireng)"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Bagian yang dipakai
              </span>
              <input
                className="nf-input mt-1"
                value={form.partUsed}
                onChange={(e) => set("partUsed")(e.target.value)}
                placeholder="rimpang, daun, akar"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Wilayah
              </span>
              <input
                className="nf-input mt-1"
                value={form.region}
                onChange={(e) => set("region")(e.target.value)}
                placeholder="Kediri, Jawa Timur"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Cara pembuatan
            </span>
            <textarea
              className="nf-input mt-1 min-h-24 py-2"
              value={form.preparation}
              onChange={(e) => set("preparation")(e.target.value)}
              placeholder="Tuliskan jumlah, langkah, dan lama perebusan/pengeringan. Tanpa ini resep tidak dapat diulang maupun diuji."
            />
          </label>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Untuk keluhan apa
            </span>
            <input
              className="nf-input mt-1"
              value={form.indication}
              onChange={(e) => set("indication")(e.target.value)}
              placeholder="Nyeri haid ringan"
            />
          </label>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Yang TIDAK Anda klaim
            </span>
            <textarea
              className="nf-input mt-1 min-h-16 py-2"
              value={form.caveats}
              onChange={(e) => set("caveats")(e.target.value)}
              placeholder="Belum diuji klinis; tidak untuk ibu hamil; tidak menggantikan obat dokter."
            />
          </label>

          {/* Consent */}
          <fieldset>
            <legend className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Dasar persetujuan
            </legend>
            <ul className="mt-1.5 space-y-1">
              {CONSENT_OPTIONS.map((o) => (
                <li key={o.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 transition ${
                      form.consent === o.id ? "border-leaf bg-leaf/5" : "border-line bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="consent"
                      checked={form.consent === o.id}
                      onChange={() => set("consent")(o.id)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-[12px] font-bold text-deep">{o.label}</span>
                      <span className="block text-[10px] text-muted">{o.hint}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <label className="block">
            <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
              Catatan persetujuan / sumber
            </span>
            <input
              className="nf-input mt-1"
              value={form.consentNote}
              onChange={(e) => set("consentNote")(e.target.value)}
              placeholder="Dari siapa, dan atas dasar apa boleh dibagikan"
            />
          </label>

          {form.consent === "pustaka" ? (
            <label className="block">
              <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Judul & penulis sumber
              </span>
              <input
                className="nf-input mt-1"
                value={form.sourceNote}
                onChange={(e) => set("sourceNote")(e.target.value)}
                placeholder="Heyne, De Nuttige Planten van Indonesië (1927)"
              />
            </label>
          ) : null}

          <button
            type="button"
            disabled={!verdict.canQueue || sending}
            onClick={submit}
            className="nf-btn-primary w-full disabled:opacity-60"
          >
            {sending
              ? "Mengirim…"
              : verdict.canQueue
                ? "Kirim untuk kurasi"
                : "Perbaiki dulu yang tertahan"}
          </button>

          {serverErrors.length > 0 ? (
            <div
              role="alert"
              className="rounded-xl border-2 border-danger/40 bg-danger-soft/60 p-3"
            >
              <p className="text-[12px] font-extrabold text-deep">Belum terkirim</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-ink/85">
                {serverErrors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {ticket ? (
            <div className="rounded-xl border-2 border-ok/50 bg-ok-soft p-3">
              <p className="text-[12px] font-extrabold text-green-900">
                Masuk antrean kurasi — bukan publikasi
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-green-900/85">
                Kontribusi Anda belum tampil di korpus dan belum dihitung sebagai pengetahuan.
                Kurator manusia akan memeriksa identifikasi tumbuhan, kewajaran takaran, dan
                sumbernya. Bila lolos, ia tampil sebagai <strong>varian lisan</strong> dengan nama
                Anda — tidak pernah dilabeli &ldquo;terbukti&rdquo;.
              </p>
              <dl className="mt-2 space-y-1 rounded-lg bg-white/60 px-2.5 py-2 font-mono text-[11px]">
                <div className="flex flex-wrap gap-x-2">
                  <dt className="font-sans font-bold text-green-900">Nomor tiket</dt>
                  <dd className="font-extrabold text-deep">{ticket}</dd>
                </div>
                {seal ? (
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-sans font-bold text-green-900">Sidik isi</dt>
                    <dd className="break-all text-muted">{seal.slice(0, 24)}…</dd>
                  </div>
                ) : null}
              </dl>
              <p className="mt-1.5 text-[11px] leading-relaxed text-green-900/85">
                Simpan nomor tiket itu. Anda dapat memeriksa statusnya kapan saja di halaman{" "}
                <a href={`/kontribusi/status?tiket=${ticket}`} className="font-extrabold underline">
                  Cek tiket
                </a>
                .
              </p>
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY);
                  setTicket(null);
                  setSeal(null);
                }}
                className="mt-2 text-[11px] font-extrabold text-green-900 underline"
              >
                Kirim kontribusi lain
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
