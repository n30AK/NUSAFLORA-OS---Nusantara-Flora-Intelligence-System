"use client";

import { DRUG_GROUPS } from "@/lib/domain/drug-groups";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AGENTS } from "@/lib/services/scan-engine";
import { observeLeaf, type LeafObservation } from "@/lib/services/vision";
import { HUE_LABEL, MARGIN_PROSE, SHAPE_LABEL, VENATION_LABEL } from "./labels";
import { readImagePixels } from "@/lib/client/image";
import { ApiError, apiPost } from "@/lib/client/api";
import type {
  ScanAgentResult as AgentResult,
  ScanResult,
} from "@/lib/domain/types";
import { ScanResultView } from "./ScanResultView";
import { CandidatePicker } from "./CandidatePicker";
import { readPlantOffline, type FamilyGuess } from "@/lib/client/offline-scan";
import { AiIdentify } from "./AiIdentify";

/**
 * Hasil pembacaan golongan yang hanya hidup di peramban.
 *
 * Dipakai ketika pemeriksaan penuh tidak dapat dihubungi. Bentuknya sengaja
 * dibuat sama dengan jawaban /api/scan supaya layar yang sama dapat
 * menampilkannya tanpa cabang kode kedua.
 */
interface LocalReading {
  readonly families: readonly FamilyGuess[];
  readonly confidence: number;
  readonly basis: string;
}

type Phase = "idle" | "ready" | "running" | "confirm" | "done" | "error";

/**
 * Layar pemilihan golongan.
 *
 * Dipisahkan dari komponen utama karena komponen utama memegang ref (kamera,
 * pratinjau). Membaca nilai turunan dari ref saat render membuat React tidak
 * dapat menjamin urutan pembaruan; di sini semuanya props biasa.
 */
function ConfirmScreen({
  observation,
  families,
  drugs,
  offline,
  onChoose,
  onRetry,
}: {
  observation: LeafObservation | null;
  families: readonly FamilyGuess[];
  drugs: readonly string[];
  offline: boolean;
  onChoose: (speciesId: string) => void;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-4">
      {offline ? (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-warn-soft p-3 text-[12px] leading-relaxed text-amber-950"
        >
          <strong>Tidak ada sambungan.</strong> Foto Anda tetap terbaca di
          perangkat ini — golongan di bawah ini hasil ukuran sungguhan dari
          fotonya, bukan tebakan. Yang tertunda hanyalah pemeriksaan dosis,
          racun, dan aturan izin edar; sambungkan kembali lalu periksa ulang
          untuk melihatnya.
        </p>
      ) : null}
      <CandidatePicker
        observation={observation}
        families={families}
        drugs={drugs}
        onChoose={onChoose}
        onRetry={onRetry}
      />
    </div>
  );
}

/** Jawaban /api/scan — hasil scan ditambah apa yang terbaca dari foto. */
interface ScanResponse extends ScanResult {
  readonly observation: LeafObservation | null;
  readonly families: readonly FamilyGuess[];
  readonly needsConfirmation: boolean;
}

export function ScanClient() {
  const params = useSearchParams();
  const preselectId = params.get("species");

  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [observation, setObservation] = useState<LeafObservation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ScanResponse | null>(null);
  const [drugs, setDrugs] = useState<string[]>([]);
  const [hint, setHint] = useState("");
  const [activeAgent, setActiveAgent] = useState(-1);
  const [nameQuery, setNameQuery] = useState("");
  const [nameBusy, setNameBusy] = useState(false);
  const [localReading, setLocalReading] = useState<LocalReading | null>(null);
  const localReadingRef = useRef<LocalReading | null>(null);
  const [offline, setOffline] = useState(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const timers = useRef<number[]>([]);
  const previewRef = useRef<string | null>(null);

  /* ── Kamera langsung di dalam halaman ─────────────────────────────── */
  const [live, setLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  /**
   * Kamera langsung terbukti tidak dapat dipakai di lingkungan ini.
   *
   * Dibedakan dari `liveError`: galat bisa hilang percobaan berikutnya,
   * sedangkan keadaan ini berarti peramban sudah menjawab "tidak akan
   * pernah diizinkan". Saat ini aktif, tombol utama TIDAK lagi mencoba
   * `getUserMedia` — ia langsung membuka aplikasi kamera perangkat, karena
   * itu satu-satunya jalur yang berhasil di sana.
   */
  const [kameraLangsungMati, setKameraLangsungMati] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopLive = useCallback(() => {
    for (const t of streamRef.current?.getTracks() ?? []) t.stop();
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
  }, []);

  /**
   * Membuka kamera.
   *
   * Urutannya sengaja: kamera langsung lebih dulu, berkas cadangan kedua.
   * Sebelum ini tombol utama memakai input[type=file][capture], dan di
   * komputer itu justru membuka jendela folder — bukan kamera. Cacat itulah
   * yang membuat "pindai" terasa bohong.
   */
  const openCamera = useCallback(async () => {
    setLiveError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setLiveError(
        "Peramban ini tidak dapat membuka kamera langsung di halaman. Pakai tombol di bawah untuk membuka kamera perangkat, atau pilih dari galeri.",
      );
      return;
    }
    /*
     * ── DETEKSI SEBELUM MEMINTA, BUKAN SESUDAH GAGAL ─────────────────────
     *
     * Di dalam <iframe>, `navigator.permissions.query({name:"camera"})`
     * mengembalikan state "denied" bila bingkai tidak diizinkan memakai
     * kamera — berbeda dari "prompt" yang berarti peramban akan bertanya.
     * Meminta lebih dulu hanya menghasilkan NotAllowedError yang tidak dapat
     * dibedakan dari penolakan pengguna. Bertanya lebih dulu membuat kita
     * dapat langsung menunjuk jalur yang memang berhasil.
     */
    const kebijakanMenolak = await (async () => {
      try {
        if (!navigator.permissions?.query) return false;
        const st = await navigator.permissions.query({
          name: "camera" as PermissionName,
        });
        return st.state === "denied";
      } catch {
        /* Peramban tanpa dukungan query kamera: biarkan jalur normal. */
        return false;
      }
    })();
    if (kebijakanMenolak) {
      setKameraLangsungMati(true);
      setLiveError(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setLive(true);
      // Video baru terpasang setelah render berikutnya.
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      }, 0);
    } catch (err) {
      const nama = err instanceof Error ? err.name : "";
      /*
       * ── PESAN LAMA SALAH, DAN JUSTRU ITU MASALAHNYA ────────────────────
       *
       * Versi sebelumnya menulis "Izin kamera ditolak. Kamera bawaan perangkat
       * akan dibuka…" untuk SEMUA kegagalan yang bukan NotAllowedError, dan
       * membuka pemilih berkas tepat setelahnya. Akibatnya, di peramban yang
       * tidak mengizinkan akses kamera sama sekali — termasuk halaman yang
       * dibuka di dalam bingkai pratinjau — pengguna melihat pesan "izin
       * ditolak" tanpa pernah menekan "Izinkan", lalu jendela galeri muncul
       * seolah kamera sedang dibuka. Dua hal yang membingungkan sekaligus,
       * dan keduanya datang dari satu kalimat yang menebak.
       *
       * Perbaikannya: pisahkan penyebab yang benar-benar berbeda.
       *
       *   NotAllowedError     — pengguna (atau kebijakan) menolak. Tidak ada
       *                         gunanya meminta lagi; arahkan ke galeri.
       *   NotFoundError       — perangkat tidak punya kamera.
       *   NotReadableError    — kamera sedang dipakai aplikasi lain.
       *   SecurityError       — halaman tidak dianggap aman (bukan HTTPS).
       *   Kebijakan peramban  — MediaDevices tidak ada sama sekali. Di sini
       *                         "izin ditolak" adalah tuduhan yang salah:
       *                         tidak ada yang ditolak, peramban memang tidak
       *                         menawarkan aksesnya.
       *
       * Tidak ada jalur yang membuka kamera perangkat secara otomatis tanpa
       * diketuk pengguna. `cameraRef.current?.click()` yang dulu dipanggil di
       * sini sudah dihapus: membuka jendela kamera tanpa permintaan adalah
       * hal yang mengejutkan, dan di sebagian peramban dianggap penyalahgunaan.
       */
      /*
       * Bingkai pratinjau: `getUserMedia` diblokir kebijakan induk bila
       * bingkai tidak diberi `allow="camera"`. Peramban melaporkannya sebagai
       * NotAllowedError — sama persis dengan "pengguna menekan Tolak". Tanpa
       * membedakannya, pesan kita menuduh pengguna melakukan sesuatu yang
       * tidak pernah ia lakukan. Cek `window.self !== window.top` lebih dulu.
       */
      const dalamBingkai = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();
      /*
       * Kegagalan NotAllowedError di dalam bingkai adalah bukti yang sama
       * kuatnya dengan permissions.query: KEBIJAKAN induk yang menolak, bukan
       * pengguna. Tanamkan keadaan "kamera langsung mati" supaya tombol utama
       * berhenti mencoba jalan buntu itu dan langsung membuka kamera
       * perangkat. Tanpa ini, pengguna menekan tombol yang sama berulang kali
       * dan menerima pesan yang sama — persis keluhan yang dilaporkan.
       */
      if (
        dalamBingkai &&
        (nama === "NotAllowedError" || nama === "PermissionDeniedError")
      ) {
        setKameraLangsungMati(true);
        setLiveError(null);
        return;
      }
      const pesan =
        nama === "NotAllowedError" || nama === "PermissionDeniedError"
          ? "Akses kamera tidak diberikan. Anda tetap bisa memilih foto dari galeri, atau membuka kamera perangkat lewat tautan di bawah."
          : nama === "NotFoundError" || nama === "DevicesNotFoundError"
            ? "Perangkat ini tidak melaporkan adanya kamera. Pilih foto dari galeri."
            : nama === "NotReadableError" || nama === "TrackStartError"
              ? "Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, atau pilih foto dari galeri."
              : nama === "SecurityError"
                ? "Kamera hanya dapat dibuka pada koneksi aman (https). Pilih foto dari galeri."
                : "Peramban ini tidak menyediakan kamera langsung di halaman. Pilih foto dari galeri, atau buka kamera perangkat lewat tautan di bawah.";
      setLiveError(pesan);
    }
  }, []);

  useEffect(() => stopLive, [stopLive]);

  const clearTimers = useCallback(() => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const setPreviewUrl = useCallback((url: string | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url;
    setPreview(url);
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    stopLive();
    setPhase("idle");
    setObservation(null);
    setLocalReading(null);
    setOffline(false);
    setResponse(null);
    setError(null);
    setActiveAgent(-1);
    setPreviewUrl(null);
    setFileName("");
    setHint("");
    if (cameraRef.current) cameraRef.current.value = "";
    if (galleryRef.current) galleryRef.current.value = "";
  }, [clearTimers, setPreviewUrl, stopLive]);

  /* ── Menjalankan pemeriksaan ───────────────────────────────────────── */

  const runPipeline = useCallback(
    (payload: Record<string, unknown>, elapsedBase: number) => {
      clearTimers();
      setPhase("running");
      setError(null);
      setResponse(null);
      setActiveAgent(-1);
      AGENTS.forEach((_, i) => {
        timers.current.push(
          window.setTimeout(() => setActiveAgent(i), i * elapsedBase),
        );
      });
    },
    [clearTimers],
  );

  const finishWith = useCallback((data: ScanResponse) => {
    const settle = AGENTS.length * 210 + 260;
    timers.current.push(
      window.setTimeout(() => {
        setResponse(data);
        setActiveAgent(AGENTS.length - 1);
        setPhase(data.needsConfirmation ? "confirm" : "done");
      }, settle),
    );
  }, []);

  const submit = useCallback(
    async (payload: Record<string, unknown>) => {
      runPipeline(payload, 210);
      try {
        const data = await apiPost<ScanResponse>("/api/scan", payload);
        finishWith(data);
      } catch (err) {
        clearTimers();
        setActiveAgent(-1);
        /*
         * Server tidak terhubung (atau terlalu lama menjawab) dan foto sudah
         * dibaca di perangkat: tampilkan golongannya sekarang, jangan buang
         * kerja yang sudah benar. Yang menunggu hanya pemeriksaan agen.
         */
        if (
          err instanceof ApiError &&
          err.code === "NETWORK" &&
          localReadingRef.current
        ) {
          setLocalReading(localReadingRef.current);
          setOffline(true);
          setPhase("confirm");
          return;
        }
        setError(
          err instanceof ApiError
            ? err.message
            : "Pemeriksaan gagal. Periksa sambungan lalu coba lagi.",
        );
        setPhase("error");
      }
    },
    [clearTimers, finishWith, runPipeline],
  );

  /* ── Memilih foto ──────────────────────────────────────────────────── */

  const onChoose = useCallback(
    async (f: File | null) => {
      if (!f) return;
      stopLive();
      setError(null);
      setResponse(null);
      setFileName(f.name || "foto kamera");
      setPreviewUrl(URL.createObjectURL(f));
      setPhase("ready");
      try {
        const pixels = await readImagePixels(f);
        const obs = observeLeaf(pixels);
        setObservation(obs);
        if (obs.usableFeatures === 0) {
          setError(obs.qualityNote);
        } else {
          /*
           * Pembacaan golongan dihitung SAAT INI, di perangkat, sebelum ada
           * jaringan apa pun. Hasilnya sudah benar walaupun sambungan mati;
           * yang menunggu hanya pemeriksaan sepuluh agen.
           */
          try {
            const reading = readPlantOffline(obs);
            localReadingRef.current = reading;
            setLocalReading(reading);
          } catch {
            localReadingRef.current = null;
            setLocalReading(null);
          }
        }
      } catch (err) {
        setObservation(null);
        setError(
          err instanceof Error ? err.message : "Foto tidak dapat dibaca.",
        );
        setPhase("error");
      }
    },
    [setPreviewUrl, stopLive],
  );

  const captureLive = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setLiveError(
        "Kamera belum siap. Tunggu sebentar lalu tekan tombol Jepret lagi.",
      );
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!blob) return;
    stopLive();
    await onChoose(new File([blob], "kamera.jpg", { type: "image/jpeg" }));
  }, [onChoose, stopLive]);

  const runOnPhoto = useCallback(() => {
    if (!observation) {
      setError("Foto belum terbaca. Pilih ulang atau pakai pencarian nama.");
      return;
    }
    if (observation.usableFeatures === 0) {
      setError(observation.qualityNote);
      return;
    }
    if (!navigator.onLine) {
      setOffline(true);
      setPhase("confirm");
      return;
    }
    void submit({
      observation,
      hint: hint.trim() ? hint.trim() : undefined,
      drugs,
    });
  }, [drugs, hint, observation, submit]);

  const runByName = useCallback(async () => {
    const q = nameQuery.trim();
    if (q.length < 2) return;
    if (!navigator.onLine) {
      setError(
        "Pencarian nama memerlukan sambungan, karena pemeriksaan dosis dan racun berjalan di server. Tanpa sambungan, foto daun tetap bisa dibaca menjadi golongan.",
      );
      return;
    }
    setNameBusy(true);
    setError(null);
    void submit({ hint: q, drugs });
    setNameBusy(false);
  }, [drugs, nameQuery, submit]);

  /* Dari tautan /scan?species=sp-kunyit — langsung periksa spesies itu. */
  const startedFromLink = useRef(false);
  useEffect(() => {
    if (!preselectId || startedFromLink.current) return;
    startedFromLink.current = true;
    void submit({ speciesId: preselectId, drugs });
    // drugs sengaja tidak masuk dependensi: jalur tautan hanya berjalan sekali.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectId]);

  const chooseCandidate = useCallback(
    (speciesId: string) => {
      void submit({ speciesId, drugs });
    },
    [drugs, submit],
  );

  const toggleDrug = (drug: string) => {
    setDrugs((cur) =>
      cur.includes(drug)
        ? cur.filter((d) => d !== drug)
        : [...cur, drug].slice(0, 8),
    );
  };

  const progress = useMemo(() => {
    if (phase !== "running") return 0;
    return Math.min(activeAgent + 1, AGENTS.length);
  }, [activeAgent, phase]);

  const qualityChip = observation
    ? observation.usableFeatures >= 4
      ? { tone: "ok", label: "Foto layak dibaca" }
      : observation.usableFeatures >= 2
        ? { tone: "warn", label: "Foto terbaca sebagian" }
        : { tone: "danger", label: "Foto belum terbaca" }
    : null;

  if (phase === "done" && response) {
    return (
      <ScanResultView
        result={response}
        observation={response.observation}
        drugs={drugs}
        onReset={reset}
      />
    );
  }

  /*
   * Layar pemilihan golongan — dua jalur, satu tampilan.
   *
   *  • daring — daftar golongan datang dari jawaban server
   *  • luring — daftar golongan dihitung di perangkat dari foto yang sama
   */
  if (phase === "confirm") {
    if (offline) {
      return localReading ? (
        <ConfirmScreen
          observation={observation}
          families={localReading.families}
          drugs={drugs}
          offline
          onChoose={chooseCandidate}
          onRetry={reset}
        />
      ) : null;
    }
    if (response) {
      return (
        <ConfirmScreen
          observation={response.observation}
          families={response.families ?? []}
          drugs={drugs}
          offline={false}
          onChoose={chooseCandidate}
          onRetry={reset}
        />
      );
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold text-deep">Herba-Scan</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Foto daun dibaca langsung di ponsel: bentuk, tepi, pertulangan, dan
          warnanya diukur. Dari situ aplikasi dapat memastikan{" "}
          <strong>golongan</strong> tumbuhan — jahe-jahean, terong-terongan, dan
          seterusnya. Jenisnya Anda yang memilih, karena kunyit dan temulawak
          tidak dapat dipisahkan dari satu foto. Sepuluh pemeriksa menimbang
          sisanya.
        </p>
        <p className="mt-2 rounded-lg border border-line bg-cream px-2.5 py-2 text-[11px] leading-relaxed text-muted">
          <strong className="text-deep">Ini bukan AI pengenal tanaman.</strong>{" "}
          Tidak ada model pembelajaran mesin di sini — tidak ada foto yang
          dikirim ke layanan mana pun. Yang berjalan adalah pengukuran piksel
          di ponsel Anda sendiri: rasio bentuk, kepadatan tepi, arah
          pertulangan, rona warna. Dari situ ia menyempitkan <em>golongan</em>,
          bukan menebak jenis.
        </p>
      </header>

      <section aria-label="Kamera dan foto" className="nf-card">
        {/* ── Bingkai foto ───────────────────────────────────────────── */}
        <div
          className="relative flex h-64 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gold bg-cream"
          style={{ borderWidth: 2 }}
        >
          {live ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full object-cover"
                aria-label="Pratinjau kamera langsung"
              />
              <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-deep/60 p-2">
                <button
                  type="button"
                  onClick={captureLive}
                  className="nf-btn-gold flex-1"
                >
                  📸 Jepret
                </button>
                <button
                  type="button"
                  onClick={stopLive}
                  className="nf-btn-ghost flex-1 bg-white"
                >
                  Tutup kamera
                </button>
              </div>
            </>
          ) : preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal, tidak pernah diunggah
            <img
              src={preview}
              alt="Pratinjau foto tanaman yang akan diperiksa"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="px-6 text-center">
              <p className="text-4xl" aria-hidden="true">
                🍃
              </p>
              <p className="mt-2 text-base font-extrabold text-deep">
                Isi bingkai dengan satu helai daun
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                Daun · bunga · buah · rimpang. Dekat, terang, dan latar yang
                tenang membuat pembacaan jauh lebih tepat.
              </p>
            </div>
          )}

          {phase === "running" ? (
            <div
              className="absolute inset-0 grid place-items-center bg-deep/70 text-center text-white"
              role="status"
              aria-live="polite"
            >
              <div>
                <p className="animate-pulse text-2xl" aria-hidden="true">
                  🔬
                </p>
                <p className="mt-1 text-sm font-bold">
                  {activeAgent >= 0
                    ? `${AGENTS[Math.min(activeAgent, AGENTS.length - 1)]!.name} memeriksa…`
                    : "Menyiapkan pemeriksa…"}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Dua jalur masuk yang BERBEDA. Sebelumnya keduanya menunjuk tombol
            yang sama, sehingga «Pilih galeri» ikut membuka kamera. */}
        <input
          ref={cameraRef}
          id="herba-kamera"
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => void onChoose(e.target.files?.[0] ?? null)}
        />
        <input
          ref={galleryRef}
          id="herba-galeri"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => void onChoose(e.target.files?.[0] ?? null)}
        />

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            /*
             * Tombol ini harus SELALU melakukan hal yang berhasil.
             *
             * Bila kamera langsung sudah terbukti diblokir (pratinjau di
             * dalam bingkai), menekannya sekali lagi hanya akan menghasilkan
             * pesan galat yang sama. Karena itu ia langsung membuka aplikasi
             * kamera perangkat — satu ketukan, bukan dua, dan tanpa jalan
             * buntu.
             */
            onClick={() => {
              if (live) return stopLive();
              if (kameraLangsungMati) return cameraRef.current?.click();
              void openCamera();
            }}
            className="nf-btn-primary"
            disabled={phase === "running"}
          >
            {live
              ? "Tutup kamera"
              : kameraLangsungMati
                ? "📷 Ambil foto"
                : "📷 Buka kamera"}
          </button>
          <label
            htmlFor="herba-galeri"
            className="nf-btn-ghost cursor-pointer text-center"
          >
            🖼️ Pilih galeri
          </label>
        </div>
        {kameraLangsungMati ? null : (
          <p className="mt-1.5 text-center text-[11px] text-muted">
            Kamera terbuka langsung di halaman ini. Tidak dapat dipakai?{" "}
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="font-bold text-leaf underline"
            >
              Buka kamera perangkat
            </button>
            .
          </p>
        )}

        {kameraLangsungMati ? (
          /*
           * Bukan galat — ini batasan lingkungan, dan ada jalur yang pasti
           * berhasil. Karena itu tampil sebagai penjelasan tenang dengan
           * tombol besar, bukan kotak peringatan merah yang membuat orang
           * mengira ada yang rusak.
           */
          <div
            role="status"
            className="mt-2 rounded-xl border border-line bg-cream p-3 text-[12px] leading-relaxed text-deep"
          >
            <p>
              <strong>Kamera langsung di halaman tidak tersedia di sini.</strong>{" "}
              Ini batasan pratinjau, bukan izin yang Anda tolak — kamera
              memang diblokir sebelum sempat bertanya.
            </p>
            <p className="mt-1 text-muted">
              Gunakan tombol di bawah: kamera Android akan terbuka, Anda
              memotret, lalu kembali ke halaman ini otomatis.
            </p>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="nf-btn-primary mt-2 w-full"
            >
              📷 Buka kamera perangkat
            </button>
          </div>
        ) : null}

        {liveError ? (
          <p
            role="alert"
            className="mt-2 rounded-xl bg-warn-soft p-2 text-[12px] text-amber-950"
          >
            {liveError}
          </p>
        ) : null}

        {/*
         * Panel AI sengaja diletakkan SETELAH pemindai ciri daun, bukan
         * menggantikannya. Pemindai luring adalah jalur yang lebih dulu
         * berjalan dan tidak mengirim apa pun; AI adalah peningkatan
         * opsional yang menyatakan sendiri bahwa ia mengirim foto.
         *
         * `onChoose` sama dengan yang dipakai pemilih kandidat: memilih
         * spesies membuka pemeriksaan penuh (dosis, racun, interaksi,
         * sitasi). Jadi jawaban AI bermuara ke korpus, bukan ke layar
         * terpisah yang tidak terhubung.
         */}
        <div className="mt-3">
          <AiIdentify onChoose={chooseCandidate} />
        </div>

        {/* ── Hasil pembacaan foto ───────────────────────────────────── */}
        {phase === "ready" && observation && qualityChip ? (
          <div className="mt-3 rounded-xl border border-line bg-cream p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold text-deep">
                {fileName} · {observation.usableFeatures} dari 6 ciri terbaca
              </p>
              <span
                className={`nf-badge ${
                  qualityChip.tone === "ok"
                    ? "bg-ok-soft text-green-800"
                    : qualityChip.tone === "warn"
                      ? "bg-warn-soft text-amber-900"
                      : "bg-danger-soft text-red-900"
                }`}
              >
                {qualityChip.label}
              </span>
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted">
              <li>Bentuk: {SHAPE_LABEL[observation.shape]}</li>
              <li>Pertulangan: {VENATION_LABEL[observation.venation]}</li>
              <li>Tepi: {MARGIN_PROSE(observation.marginSmoothness)}</li>
              <li>Warna daun: {HUE_LABEL[observation.leafHue]}</li>
            </ul>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              {observation.qualityNote}
            </p>
            {localReading ? (
              <p className="mt-1.5 rounded-lg bg-ok-soft p-2 text-[11px] leading-relaxed text-green-900">
                <strong>Terbaca di perangkat ini, tanpa internet:</strong>{" "}
                {localReading.families[0]?.label} ·{" "}
                {Math.round((localReading.families[0]?.score ?? 0) * 100)}%
                cocok. Daftar golongan dan ciri pembedanya sudah tersedia
                luring; pemeriksaan sepuluh agen memerlukan sambungan.
              </p>
            ) : null}

            <label className="mt-2 block">
              <span className="text-[10px] font-extrabold tracking-wide text-muted uppercase">
                Nama tumbuhan, bila Anda sudah mencurigainya (opsional)
              </span>
              <input
                className="nf-input mt-1"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                maxLength={60}
                placeholder="Contoh: kunyit"
              />
            </label>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="nf-btn-primary"
                onClick={runOnPhoto}
                disabled={observation.usableFeatures === 0}
              >
                Periksa foto ini
              </button>
              <button type="button" className="nf-btn-ghost" onClick={reset}>
                Ganti foto
              </button>
            </div>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-danger-soft p-3 text-[13px] font-semibold text-red-900"
          >
            {error}
          </p>
        ) : null}
      </section>

      {/* ── Tanpa foto: cari dengan nama ─────────────────────────────── */}
      <section aria-labelledby="cari-nama" className="nf-card">
        <h2 id="cari-nama" className="text-sm font-extrabold text-deep">
          Tidak bisa memfoto? Sebutkan namanya
        </h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Nama yang tepat menghasilkan pemeriksaan yang lebih lengkap daripada
          foto yang kabur. Tulis nama yang Anda kenal — Indonesia, Jawa, atau
          Latin.
        </p>
        <div className="mt-2 flex gap-2">
          <input
            className="nf-input flex-1"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void runByName();
            }}
            maxLength={60}
            placeholder="Contoh: sambiloto, kunyit, kecubung"
            aria-label="Nama tumbuhan"
          />
          <button
            type="button"
            className="nf-btn-primary shrink-0 px-4"
            onClick={() => void runByName()}
            disabled={
              nameQuery.trim().length < 2 || nameBusy || phase === "running"
            }
          >
            Periksa
          </button>
        </div>
        <p className="mt-2 text-[11px] text-muted">
          Atau buka{" "}
          <Link href="/spesies" className="font-bold text-leaf underline">
            daftar 19 tumbuhan kitab
          </Link>{" "}
          dan pilih dari sana.
        </p>
      </section>

      {/* ── Obat dokter ──────────────────────────────────────────────── */}
      <section aria-labelledby="obat" className="nf-card">
        <h2 id="obat" className="text-sm font-extrabold text-deep">
          Obat dokter yang sedang Anda minum (opsional)
        </h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Dipakai pemeriksa Farmakologi &amp; Toksikologi untuk menyaring
          interaksi berbahaya sebelum Anda meminum apa pun.
        </p>
        {/* Delapan golongan, empat puluh tombol: daftar bergulir pendek lebih
            mudah dipindai daripada kisi dua kolom yang memanjang ke bawah. */}
        <div className="mt-2 max-h-64 space-y-2.5 overflow-y-auto rounded-xl border border-line/70 bg-cream/50 p-2.5">
          {DRUG_GROUPS.map((g) => (
            <div key={g.grup}>
              <p className="text-[10px] font-extrabold tracking-[0.14em] text-muted uppercase">
                {g.grup}
              </p>
              <ul className="mt-1 grid grid-cols-2 gap-1.5">
                {g.obat.map((d) => {
                  const active = drugs.includes(d);
                  return (
                    <li key={d}>
                      <button
                        type="button"
                        onClick={() => toggleDrug(d)}
                        aria-pressed={active}
                        className={`w-full rounded-btn border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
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
      </section>

      {/* ── Progres pemeriksa ────────────────────────────────────────── */}
      {phase === "running" ? (
        <section aria-labelledby="agen" className="nf-card" aria-busy="true">
          <h2 id="agen" className="text-sm font-extrabold text-deep">
            Sepuluh pemeriksa sedang bekerja
          </h2>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-pill bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={AGENTS.length}
            aria-valuenow={progress}
            aria-label="Progres pemeriksaan"
          >
            <div
              className="h-full rounded-pill bg-leaf transition-all duration-300"
              style={{ width: `${(progress / AGENTS.length) * 100}%` }}
            />
          </div>
          <ul className="mt-3 space-y-1.5">
            {AGENTS.map((a, i) => {
              const state =
                activeAgent > i
                  ? "done"
                  : activeAgent === i
                    ? "active"
                    : "wait";
              return (
                <li
                  key={a.id}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[12px] ${
                    state === "active"
                      ? "border-leaf bg-ok-soft font-bold"
                      : "border-line bg-white"
                  }`}
                >
                  <span>
                    <span className="font-bold text-deep">{a.name}</span>
                    <span className="text-muted"> · {a.role}</span>
                  </span>
                  <span aria-hidden="true">
                    {state === "done" ? "✅" : state === "active" ? "⏳" : "…"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <aside className="rounded-card border border-line bg-white p-3 text-[11px] leading-relaxed text-muted">
        <p className="font-bold text-deep">Privasi (UU PDP 27/2022)</p>
        <p className="mt-0.5">
          Foto dibaca <strong>di perangkat Anda</strong>. Yang dikirim ke server
          hanya angka ciri — bentuk, tepi, warna — bukan gambarnya. Tidak ada
          foto yang disimpan di mana pun. Hasil bersifat edukasi, bukan
          diagnosis.
        </p>
      </aside>

      <Link href="/interaksi" className="nf-btn-ghost w-full">
        Periksa interaksi tanpa memindai apa pun →
      </Link>
    </div>
  );
}

/** Dipakai halaman untuk menampilkan nama pemeriksa tanpa mengimpor mesin. */
export type { AgentResult };
