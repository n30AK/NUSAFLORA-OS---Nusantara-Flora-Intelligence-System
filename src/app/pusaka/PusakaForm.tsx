"use client";

import { useState, type FormEvent } from "react";
import { ApiError, apiPost } from "@/lib/client/api";

interface SubmitResult {
  id: string;
  registry: string;
  fpic: string;
  mat: { communityPercent: number; researchPercent: number; statePercent: number };
  evidenceHash: string;
  chainValid: boolean;
}

const EMPTY = {
  title: "",
  community: "",
  region: "",
  lat: "-7.8167",
  lng: "112.0167",
  knowledgeKeeper: "",
  fpicDoc: "",
  communityPercent: "40",
  researchPercent: "35",
  statePercent: "25",
  sensitivity: "customary" as "public" | "restricted" | "sacred" | "customary",
};

export function PusakaForm() {
  const [form, setForm] = useState({ ...EMPTY });
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [open, setOpen] = useState(false);

  const set = (key: keyof typeof EMPTY) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const shareSum = Number(form.communityPercent) + Number(form.researchPercent) + Number(form.statePercent);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors([]);
    setResult(null);
    setSubmitting(true);
    try {
      const data = await apiPost<SubmitResult>("/api/pusaka", {
        title: form.title,
        community: form.community,
        region: form.region,
        lat: Number(form.lat),
        lng: Number(form.lng),
        knowledgeKeeper: form.knowledgeKeeper,
        fpicDoc: form.fpicDoc,
        communityPercent: Number(form.communityPercent),
        researchPercent: Number(form.researchPercent),
        statePercent: Number(form.statePercent),
        sensitivity: form.sensitivity,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.details.length > 0 ? [...err.details] : [err.message]);
      } else {
        setErrors(["Gagal mengirim data. Coba lagi."]);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="daftar" className="nf-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="daftar" className="text-sm font-extrabold text-deep">
            Daftarkan pengetahuan baru
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            Wajib ada FPIC dan MAT. Tim kurator akan memverifikasi sebelum publikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="nf-btn-ghost px-3 py-1.5 text-[12px]"
        >
          {open ? "Tutup" : "Buka form"}
        </button>
      </div>

      {open ? (
        <form onSubmit={onSubmit} className="mt-3 space-y-2.5">
          <Field label="Judul pengetahuan" htmlFor="title">
            <input
              id="title"
              className="nf-input"
              value={form.title}
              onChange={(e) => set("title")(e.target.value)}
              required
              maxLength={140}
              placeholder="Contoh: Ramuan kunyit asam untuk nyeri haid"
            />
          </Field>
          <Field label="Komunitas pemegang" htmlFor="community">
            <input
              id="community"
              className="nf-input"
              value={form.community}
              onChange={(e) => set("community")(e.target.value)}
              required
              placeholder="Contoh: KWT Sari Tani"
            />
          </Field>
          <Field label="Wilayah" htmlFor="region">
            <input
              id="region"
              className="nf-input"
              value={form.region}
              onChange={(e) => set("region")(e.target.value)}
              required
              placeholder="Kediri, Jawa Timur"
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Latitude" htmlFor="lat">
              <input
                id="lat"
                type="number"
                step="0.0001"
                className="nf-input"
                value={form.lat}
                onChange={(e) => set("lat")(e.target.value)}
                required
              />
            </Field>
            <Field label="Longitude" htmlFor="lng">
              <input
                id="lng"
                type="number"
                step="0.0001"
                className="nf-input"
                value={form.lng}
                onChange={(e) => set("lng")(e.target.value)}
                required
              />
            </Field>
          </div>
          <Field label="Pemegang pengetahuan" htmlFor="keeper">
            <input
              id="keeper"
              className="nf-input"
              value={form.knowledgeKeeper}
              onChange={(e) => set("knowledgeKeeper")(e.target.value)}
              required
              placeholder="Nama atau perwakilan (boleh disamarkan)"
            />
          </Field>
          <Field
            label="Dokumen FPIC (ID/dokumen, tidak disimpan mentah — hanya hash)"
            htmlFor="fpic"
          >
            <input
              id="fpic"
              className="nf-input"
              value={form.fpicDoc}
              onChange={(e) => set("fpicDoc")(e.target.value)}
              required
              minLength={16}
              placeholder="FPIC-2026-KEDIRI-014"
            />
          </Field>

          <fieldset>
            <legend className="text-[11px] font-bold text-deep">Bagi hasil (MAT) — total {shareSum}%</legend>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {(
                [
                  ["communityPercent", "Komunitas"],
                  ["researchPercent", "Riset"],
                  ["statePercent", "Negara"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-[10px] font-semibold text-muted">{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="nf-input mt-0.5"
                    value={form[key]}
                    onChange={(e) => set(key)(e.target.value)}
                    aria-label={`Persentase ${label}`}
                  />
                </label>
              ))}
            </div>
            {shareSum !== 100 ? (
              <p className="mt-1 text-[10px] font-bold text-danger">
                Total harus tepat 100% (saat ini {shareSum}%).
              </p>
            ) : (
              <p className="mt-1 text-[10px] font-bold text-ok">✓ Total 100%</p>
            )}
          </fieldset>

          <Field label="Tingkat sensitivitas" htmlFor="sensitivity">
            <select
              id="sensitivity"
              className="nf-input"
              value={form.sensitivity}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  sensitivity: e.target.value as typeof f.sensitivity,
                }))
              }
            >
              <option value="public">Publik — boleh tampil terbuka</option>
              <option value="customary">Adat — tampil dengan anonimisasi</option>
              <option value="restricted">Terbatas — perlu izin</option>
              <option value="sacred">Sakral — tidak dipublikasikan</option>
            </select>
          </Field>

          <button type="submit" className="nf-btn-primary w-full" disabled={submitting}>
            {submitting ? "Mengirim…" : "Kirim untuk verifikasi BRIN"}
          </button>

          {errors.length > 0 ? (
            <ul role="alert" className="rounded-xl bg-danger-soft p-2 text-[11px] text-red-900">
              {errors.map((e) => (
                <li key={e}>• {e}</li>
              ))}
            </ul>
          ) : null}

          {result ? (
            <div className="rounded-xl border border-ok bg-ok-soft p-3 text-[12px]">
              <p className="font-extrabold text-green-900">✓ Terkirim — status: {result.registry}</p>
              <p className="mt-1 text-green-900">
                ID <span className="font-mono">{result.id}</span> · FPIC {result.fpic} ·{" "}
                bukti {result.chainValid ? "sah" : "rusak"}
              </p>
              <p className="mt-1 break-all font-mono text-[10px] text-green-800">
                {result.evidenceHash}
              </p>
            </div>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-[11px] font-bold text-deep">
        {label}
      </label>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}
