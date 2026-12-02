import type { Metadata } from "next";
import Link from "next/link";
import {
  companionCoverage,
  COMPANION_DISCLAIMER,
} from "@/lib/agents/companion";
import { COMPANION_AGENTS } from "@/lib/agents/companion-agents";
import { Breadcrumb } from "@/components/codex/Breadcrumb";
import { ModuleHeader } from "@/components/codex/ModuleHeader";
import { SectionHeading } from "@/components/codex/CodexUI";
import { CompanionChat } from "./CompanionChat";
import { FLORA } from "@/lib/codex/flora";

export const metadata: Metadata = {
  title: "Pustaka Taru — Pendamping Korpus",
  description:
    "Pendamping yang menjelaskan isi korpus NUSAFLORA dalam teks dan suara. Setiap jawaban menunjuk halaman yang dapat Anda buka sendiri.",
};

export default function PustakaTaruPage() {
  const cov = companionCoverage();

  return (
    <div className="space-y-7">
      <Breadcrumb
        items={[{ href: "/", label: "Beranda" }, { label: "Pustaka Taru" }]}
      />

      <ModuleHeader
        hero="default"
        eyebrow="Pendamping"
        title="Pustaka Taru"
        stats={[
          {
            value: COMPANION_AGENTS.length,
            label: "Agen",
            hint: "satu tugas masing-masing",
          },
          {
            value: companionCoverage().species,
            label: "Spesies",
            hint: "dikenali",
          },
          {
            value: companionCoverage().recipes,
            label: "Resep",
            hint: "dikutip langsung",
          },
          {
            value: "0",
            label: "Jawaban karangan",
            hint: "tidak ada di luar korpus",
          },
        ]}
      >
        Ia menemani Anda di setiap modul — buka panelnya dari tombol di kanan
        bawah pada halaman mana pun. Tanyakan nama tumbuhan, nama resep, atau
        keluhan; jawabannya dikutip dari korpus dan dapat Anda baca sendiri
        dalam suara.
      </ModuleHeader>

      {/* ── The honesty box: what it is and what it is not ──────────── */}
      <section className="grid gap-2.5 md:grid-cols-2">
        <div className="rounded-card border border-ok/40 bg-ok-soft/40 p-3.5">
          <p className="text-[10px] font-extrabold tracking-wide text-green-900 uppercase">
            Yang ia lakukan
          </p>
          <ul className="mt-1.5 space-y-1">
            {[
              `Menjawab dari ${cov.species} monograf spesies dan ${cov.recipes} resep terkurasi.`,
              `Menemukan tanda bahaya untuk ${cov.symptoms} simpul gejala, sebelum resep apa pun.`,
              "Menunjuk halaman sumber setiap jawaban — Anda dapat memeriksa sendiri.",
              "Membacakan jawaban dengan suara browser, dalam Bahasa Indonesia.",
            ].map((x) => (
              <li
                key={x}
                className="flex gap-1.5 text-[11px] leading-relaxed text-green-950"
              >
                <span aria-hidden="true" className="text-ok">
                  ✓
                </span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-card border border-line/70 bg-white p-3.5">
          <p className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
            Yang ia tidak lakukan
          </p>
          <ul className="mt-1.5 space-y-1">
            {[
              "Tidak mendiagnosis, tidak meresepkan, tidak menentukan dosis.",
              "Tidak menyusun jawaban dari dugaan. Bila korpus tidak memuatnya, pendamping mengatakan tidak tahu dan menunjukkan ke mana harus melihat.",
              "Tidak menjawab bila korpus tidak punya catatan; ia akan mengatakannya.",
              "Tidak mengarang sitasi, angka, atau nama ilmiah.",
              "Tidak menyebut dirinya tabib — kata itu dari bahasa Arab, dan menyiratkan kewenangan medis.",
            ].map((x) => (
              <li
                key={x}
                className="flex gap-1.5 text-[11px] leading-relaxed text-muted"
              >
                <span aria-hidden="true">·</span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CompanionChat />

      {/* ── How the answer is built ─────────────────────────────────── */}
      <section aria-labelledby="mesin">
        <h2 id="mesin" className="sr-only">
          Cara jawaban disusun
        </h2>
        <SectionHeading
          eyebrow="Mesin"
          title="Cara satu jawaban disusun"
          description="Lima langkah yang selalu berjalan sama. Tidak ada langkah yang dapat mengarang."
        />
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COMPANION_AGENTS.map((a) => (
            <li
              key={a.n}
              className="rounded-card border border-line/80 bg-white p-3"
            >
              <p className="font-mono text-[10px] font-extrabold text-teal-deep">
                {a.n}
              </p>
              <p className="mt-0.5 text-[12px] font-extrabold text-deep">
                {a.t}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {a.d}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <div className="rounded-card border-l-4 border-warn bg-warn-soft/40 p-3.5">
        <p className="text-[11px] leading-relaxed text-amber-950">
          {COMPANION_DISCLAIMER}
        </p>
        <p className="mt-1 text-[11px] font-extrabold text-amber-950">
          Bila ada tanda bahaya — kejang, sesak, perdarahan, tidak sadar —
          hubungi{" "}
          <a href="tel:119" className="underline">
            119
          </a>{" "}
          sekarang, bukan chatbot.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-4">
        <Link href="/triage" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Triage gejala
        </Link>
        <Link href="/kitab" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Kitab {FLORA.length} spesies
        </Link>
        <Link href="/resep" className="nf-btn-ghost min-h-10 px-3.5 text-xs">
          Resep & ramuan
        </Link>
        <Link
          href="/pustaka-taru/cakupan"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Hitung cakupan
        </Link>
        <Link
          href="/pustaka-taru/istilah"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Sebutan pengobat Nusantara
        </Link>
        <Link
          href="/kontribusi"
          className="nf-btn-ghost min-h-10 px-3.5 text-xs"
        >
          Kirim pengetahuan
        </Link>
      </div>
    </div>
  );
}
