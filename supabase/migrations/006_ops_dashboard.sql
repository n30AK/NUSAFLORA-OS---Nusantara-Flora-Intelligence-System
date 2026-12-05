-- ============================================================================
-- NUSAFLORA OS — Operations layer (migration 006)
-- ----------------------------------------------------------------------------
-- Kenapa lapisan ini ada
--   Aplikasi berjalan di Cloudflare Workers. Di sana tidak ada disk yang
--   bertahan: `.data/*.json` yang ditulis `node:fs` hilang pada setiap
--   deploy, dan dua replika tidak berbagi berkas apa pun. Artinya pertanyaan
--   "berapa orang memakai aplikasi ini" tidak punya jawaban jujur sebelum
--   ada tempat yang bertahan. Tabel-tabel di bawah ini adalah tempat itu.
--
-- Yang TIDAK disimpan, dan itu disengaja
--   Tidak ada alamat IP, tidak ada agen peramban, tidak ada halaman yang
--   dibuka per orang, tidak ada lintasan klik. Telemetri di sini menjawab
--   "berapa banyak, seberapa sehat, apa yang gagal" — bukan "siapa melakukan
--   apa". Sidik pengunjung adalah hash harian sekali pakai, sehingga orang
--   yang sama pada hari berbeda terhitung dua kali dan tidak dapat dilacak.
--
-- Keamanan
--   * RLS aktif di SETIAP tabel baru. `anon` tidak boleh membaca apa pun:
--     angka pemakaian bukan rahasia negara, tetapi rinciannya menyebut
--     perilaku, dan tidak ada alasan membagikannya ke publik.
--   * Aplikasi hanya memegang kunci publishable. Operasi tulis dari aplikasi
--     lewat fungsi SECURITY DEFINER yang sempit (`nf_*`), bukan lewat izin
--     tabel langsung — sehingga jalur tulis yang dapat disalahgunakan tidak
--     pernah terbuka.
--   * `service_role` menyentuh tabel ini hanya dari Edge Function ops
--     (agen pemantau), bukan dari bundel aplikasi.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
-- Catatan yang ditemukan saat menerapkan migrasi ini: di proyek ini `pgcrypto`
-- dan `citext` terpasang di skema `extensions`, bukan `public`. Karena itu
-- `citext` harus disebut dengan skema lengkap — tanpa itu Postgres mencari
-- `public.citext` dan menolak dengan 42704. `001_nusaflora_schema.sql` memakai
-- `citext` polos, dan itulah sebabnya migrasi itu tidak pernah dapat berjalan
-- utuh di proyek ini. Baris di bawah memasangnya dengan benar untuk tabel
-- baru di lapisan ini; skema lama tidak diubah oleh migrasi ini.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists extensions;
create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'ops_admin_role') then
    create type ops_admin_role as enum ('pemilik', 'operator', 'pembaca');
  end if;
  if not exists (select 1 from pg_type where typname = 'ops_severity') then
    create type ops_severity as enum ('info', 'peringatan', 'kritis');
  end if;
  if not exists (select 1 from pg_type where typname = 'ops_finding_state') then
    create type ops_finding_state as enum ('terbuka', 'ditangani', 'diabaikan');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- ops_admins — akun admin dashboard
-- ---------------------------------------------------------------------------
-- Berdiri sendiri dari tabel akun warga: peran yang berbeda, jalur masuk
-- yang berbeda, dan tidak ada alasan satu kebocoran di salah satunya
-- membuka yang lain.
create table if not exists ops_admins (
  id              uuid primary key default gen_random_uuid(),
  email           extensions.citext not null unique,
  name            text not null,
  -- Format: scrypt$N$r$p$salt$hash (base64). Tidak pernah berisi sandi.
  password_hash   text not null,
  role            ops_admin_role not null default 'operator',
  -- Diperiksa lebih dulu saat verifikasi sandi, lalu dipaksa naik saat
  -- masuk berhasil. Tidak pernah dikirim ke klien.
  rehash_needed   boolean not null default false,
  created_at      timestamptz not null default now(),
  last_login_at   timestamptz,
  disabled        boolean not null default false
);

create index if not exists ops_admins_email_idx on ops_admins (email);

-- ---------------------------------------------------------------------------
-- ops_sessions — sesi dashboard
-- ---------------------------------------------------------------------------
-- `token_hash`, bukan tokennya: salinan skema ini yang bocor tidak cukup
-- untuk mengambil alih sesi siapa pun.
create table if not exists ops_sessions (
  token_hash      text primary key,
  admin_id        uuid not null references ops_admins (id) on delete cascade,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null,
  user_agent_hash text,
  revoked_at      timestamptz
);

create index if not exists ops_sessions_admin_idx on ops_sessions (admin_id);
create index if not exists ops_sessions_expiry_idx on ops_sessions (expires_at);

-- ---------------------------------------------------------------------------
-- ops_events — peristiwa operasional (append-only)
-- ---------------------------------------------------------------------------
-- Satu baris untuk satu hal yang TERJADI dan perlu diketahui operator:
-- login gagal, deploy terdeteksi, agen menemukan masalah, tindakan dijalankan.
-- Bukan log permintaan: menghitung request per detik adalah urusan penyedia
-- hosting, bukan urusan basis data ini.
create table if not exists ops_events (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  kind        text not null,
  severity    ops_severity not null default 'info',
  actor       text not null default 'sistem',
  subject     text,
  message     text not null,
  data        jsonb not null default '{}'::jsonb
);

create index if not exists ops_events_at_idx on ops_events (at desc);
create index if not exists ops_events_kind_idx on ops_events (kind, at desc);
create index if not exists ops_events_severity_idx on ops_events (severity, at desc);

-- ---------------------------------------------------------------------------
-- ops_daily_usage — telemetri harian, tanpa identitas
-- ---------------------------------------------------------------------------
create table if not exists ops_daily_usage (
  day            date primary key,
  visits         integer not null default 0,
  visitors       integer not null default 0,
  sessions       integer not null default 0,
  ai_scans       integer not null default 0,
  ai_failures    integer not null default 0,
  updated_at     timestamptz not null default now(),
  constraint ops_daily_usage_nonneg check (
    visits >= 0 and visitors >= 0 and sessions >= 0 and ai_scans >= 0 and ai_failures >= 0
  )
);

-- ---------------------------------------------------------------------------
-- ops_visitor_day — sidik pengunjung harian (tidak dapat dibalik)
-- ---------------------------------------------------------------------------
-- `fingerprint` = sha256(pepper_harian || tanggal || ip || user_agent), dipotong.
-- Disimpan hanya untuk menghitung "berapa orang berbeda hari ini"; tidak ada
-- kolom yang memungkinkan menyusun kembali IP. Baris dibersihkan otomatis
-- setelah 35 hari oleh `nf_purge_ops()`.
create table if not exists ops_visitor_day (
  day         date not null,
  fingerprint text not null,
  first_seen  timestamptz not null default now(),
  primary key (day, fingerprint)
);

create index if not exists ops_visitor_day_idx on ops_visitor_day (day desc);

-- ---------------------------------------------------------------------------
-- ops_ai_runs — setiap panggilan pengenal tanaman
-- ---------------------------------------------------------------------------
-- Tanpa foto, tanpa IP. Yang dicatat: berhasil/tidak, latensi, jumlah
-- kandidat, sisa kuota, dan kode galat bila ada. Cukup untuk menjawab
-- "apakah AI sehat" dan "berapa kuota tersisa".
create table if not exists ops_ai_runs (
  id              bigint generated always as identity primary key,
  at              timestamptz not null default now(),
  ok              boolean not null,
  latency_ms      integer,
  candidates      smallint,
  top_score       numeric(5,4),
  quota_remaining integer,
  error_code      text,
  note            text
);

create index if not exists ops_ai_runs_at_idx on ops_ai_runs (at desc);
create index if not exists ops_ai_runs_ok_idx on ops_ai_runs (ok, at desc);

-- ---------------------------------------------------------------------------
-- ops_findings — temuan agen
-- ---------------------------------------------------------------------------
-- Sebuah temuan punya identitas stabil (`fingerprint`) supaya menjalankan
-- agen dua kali tidak menghasilkan dua baris untuk masalah yang sama.
-- `first_seen`/`last_seen` menunjukkan apakah masalah itu baru atau menahun.
create table if not exists ops_findings (
  id            uuid primary key default gen_random_uuid(),
  fingerprint   text not null unique,
  agent         text not null,
  severity      ops_severity not null,
  title         text not null,
  detail        text not null,
  remedy        text,
  -- Tindakan aman yang boleh dijalankan mesin tanpa persetujuan manusia.
  action        text,
  state         ops_finding_state not null default 'terbuka',
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  seen_count    integer not null default 1,
  resolved_at   timestamptz,
  resolved_by   text,
  data          jsonb not null default '{}'::jsonb
);

create index if not exists ops_findings_open_idx
  on ops_findings (state, severity, last_seen desc);

-- ---------------------------------------------------------------------------
-- ops_agent_runs — riwayat pemeriksaan agen
-- ---------------------------------------------------------------------------
create table if not exists ops_agent_runs (
  id          uuid primary key default gen_random_uuid(),
  at          timestamptz not null default now(),
  agent       text not null,
  ok          boolean not null,
  findings    smallint not null default 0,
  duration_ms integer,
  summary     text,
  detail      jsonb not null default '{}'::jsonb
);

create index if not exists ops_agent_runs_at_idx on ops_agent_runs (at desc);

-- ---------------------------------------------------------------------------
-- ops_actions — tindakan yang dijalankan atau diusulkan
-- ---------------------------------------------------------------------------
-- `mode` membedakan yang dijalankan mesin sendiri dan yang menunggu izin.
-- Setiap baris menyimpan hasil beserta keluaran mentahnya, sehingga tindakan
-- yang merusak dapat ditelusuri ke pemicunya.
create table if not exists ops_actions (
  id           uuid primary key default gen_random_uuid(),
  at           timestamptz not null default now(),
  kind         text not null,
  mode         text not null check (mode in ('otomatis', 'manual')),
  actor        text not null default 'sistem',
  finding_id   uuid references ops_findings (id) on delete set null,
  ok           boolean,
  summary      text not null,
  output       text,
  finished_at  timestamptz
);

create index if not exists ops_actions_at_idx on ops_actions (at desc);

-- ---------------------------------------------------------------------------
-- RLS — tutup semuanya untuk anon; aplikasi memakai fungsi di bawah
-- ---------------------------------------------------------------------------
alter table ops_admins        enable row level security;
alter table ops_sessions      enable row level security;
alter table ops_events        enable row level security;
alter table ops_daily_usage   enable row level security;
alter table ops_visitor_day   enable row level security;
alter table ops_ai_runs       enable row level security;
alter table ops_findings      enable row level security;
alter table ops_agent_runs    enable row level security;
alter table ops_actions       enable row level security;

-- Tidak ada policy untuk `anon` maupun `authenticated` di tabel admin/sesi:
-- hanya service_role yang dapat membacanya. Aplikasi memakai fungsi sempit.

-- ---------------------------------------------------------------------------
-- Fungsi bantu: pencatat peristiwa
-- ---------------------------------------------------------------------------
create or replace function nf_ops_event(
  p_kind text,
  p_severity ops_severity,
  p_message text,
  p_actor text default 'sistem',
  p_subject text default null,
  p_data jsonb default '{}'::jsonb
) returns void
language sql
security definer
set search_path = public
as $$
  insert into ops_events (kind, severity, actor, subject, message, data)
  values (p_kind, p_severity, p_message, p_actor, p_subject, coalesce(p_data, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------
-- Fungsi: catat kunjungan (dipanggil app, bukan lewat izin tabel)
-- ---------------------------------------------------------------------------
-- `p_fingerprint` sudah berupa hash dari aplikasi. Fungsi ini TIDAK menerima
-- IP: kalau suatu saat pemanggil keliru mengirim IP, kolomnya tetap bernama
-- fingerprint dan isinya tetap hash — tetapi lebih baik tidak pernah.
create or replace function nf_record_visit(
  p_day date,
  p_fingerprint text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_visitor boolean := false;
begin
  if p_fingerprint is null or length(p_fingerprint) < 16 then
    raise exception 'fingerprint tidak sah';
  end if;

  insert into ops_visitor_day (day, fingerprint)
  values (p_day, p_fingerprint)
  on conflict do nothing;

  v_new_visitor := found;

  insert into ops_daily_usage (day, visits, visitors)
  values (p_day, 1, case when v_new_visitor then 1 else 0 end)
  on conflict (day) do update
    set visits     = ops_daily_usage.visits + 1,
        visitors   = ops_daily_usage.visitors + case when v_new_visitor then 1 else 0 end,
        updated_at = now();

  return jsonb_build_object('dihitung', true, 'pengunjungBaru', v_new_visitor);
end;
$$;

-- ---------------------------------------------------------------------------
-- Fungsi: catat satu panggilan AI (menggantikan usage.json lokal)
-- ---------------------------------------------------------------------------
create or replace function nf_record_ai_run(
  p_ok boolean,
  p_latency_ms integer,
  p_candidates smallint,
  p_top_score numeric,
  p_quota_remaining integer,
  p_error_code text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into ops_ai_runs (
    ok, latency_ms, candidates, top_score, quota_remaining, error_code
  ) values (
    p_ok, p_latency_ms, p_candidates, p_top_score, p_quota_remaining, p_error_code
  );

  insert into ops_daily_usage (day, ai_scans, ai_failures)
  values (
    (now() at time zone 'utc')::date,
    case when p_ok then 1 else 0 end,
    case when p_ok then 0 else 1 end
  )
  on conflict (day) do update
    set ai_scans     = ops_daily_usage.ai_scans + case when p_ok then 1 else 0 end,
        ai_failures  = ops_daily_usage.ai_failures + case when p_ok then 0 else 1 end,
        updated_at   = now();
end;
$$;

-- ---------------------------------------------------------------------------
-- Fungsi: bersihkan data kedaluwarsa (tindakan aman yang boleh otomatis)
-- ---------------------------------------------------------------------------
-- Yang dibersihkan   : sidik pengunjung > 35 hari, sesi kedaluwarsa.
-- Yang TIDAK dibersihkan: ops_events, ops_ai_runs, ops_actions — riwayat
--   insiden tidak boleh hilang sendiri; operator yang memutuskan.
create or replace function nf_purge_ops(p_keep_visitor_days integer default 35)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visitors integer;
  v_sessions integer;
begin
  delete from ops_visitor_day
   where day < ((now() at time zone 'utc')::date - greatest(p_keep_visitor_days, 1));
  get diagnostics v_visitors = row_count;

  delete from ops_sessions
   where expires_at < now() - interval '1 day'
      or revoked_at < now() - interval '7 days';
  get diagnostics v_sessions = row_count;

  return jsonb_build_object(
    'sidikDihapus', v_visitors,
    'sesiDihapus', v_sessions
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Fungsi: ringkasan pemakaian untuk dashboard
-- ---------------------------------------------------------------------------
-- Satu panggilan, satu jawaban: angka hari ini, kemarin, 7/30 hari, dan
-- deret harian yang siap digambar. Dijalankan sebagai definer supaya
-- dashboard tidak perlu memegang kunci yang dapat membaca seluruh tabel.
create or replace function nf_usage_summary(p_days integer default 30)
returns jsonb
language sql
security definer
set search_path = public
as $$
  with hari as (
    select generate_series(
      (now() at time zone 'utc')::date - (least(greatest(p_days, 1), 365) - 1),
      (now() at time zone 'utc')::date,
      interval '1 day'
    )::date as day
  ),
  deret as (
    select h.day,
           coalesce(u.visits, 0)      as kunjungan,
           coalesce(u.visitors, 0)    as pengunjung,
           coalesce(u.ai_scans, 0)    as ai,
           coalesce(u.ai_failures, 0) as ai_gagal
      from hari h
      left join ops_daily_usage u on u.day = h.day
  )
  select jsonb_build_object(
    'hariIni', jsonb_build_object(
      'tanggal',    (now() at time zone 'utc')::date,
      'kunjungan',  coalesce((select visits   from ops_daily_usage where day = (now() at time zone 'utc')::date), 0),
      'pengunjung', coalesce((select visitors from ops_daily_usage where day = (now() at time zone 'utc')::date), 0),
      'ai',         coalesce((select ai_scans from ops_daily_usage where day = (now() at time zone 'utc')::date), 0)
    ),
    'kemarin', jsonb_build_object(
      'kunjungan',  coalesce((select visits   from ops_daily_usage where day = (now() at time zone 'utc')::date - 1), 0),
      'pengunjung', coalesce((select visitors from ops_daily_usage where day = (now() at time zone 'utc')::date - 1), 0)
    ),
    'tujuhHari', jsonb_build_object(
      'kunjungan',  coalesce((select sum(visits)   from ops_daily_usage where day > (now() at time zone 'utc')::date - 7), 0),
      'pengunjung', coalesce((select sum(visitors) from ops_daily_usage where day > (now() at time zone 'utc')::date - 7), 0)
    ),
    'tigaPuluhHari', jsonb_build_object(
      'kunjungan',  coalesce((select sum(visits)   from ops_daily_usage where day > (now() at time zone 'utc')::date - 30), 0),
      'pengunjung', coalesce((select sum(visitors) from ops_daily_usage where day > (now() at time zone 'utc')::date - 30), 0)
    ),
    'total', jsonb_build_object(
      'kunjungan',  coalesce((select sum(visits)   from ops_daily_usage), 0),
      'pengunjung', coalesce((select sum(visitors) from ops_daily_usage), 0)
    ),
    'deret', coalesce((select jsonb_agg(jsonb_build_object(
                'tanggal', day, 'kunjungan', kunjungan,
                'pengunjung', pengunjung, 'ai', ai, 'aiGagal', ai_gagal
              ) order by day) from deret), '[]'::jsonb),
    'ai', jsonb_build_object(
      'hariIni',  coalesce((select count(*) from ops_ai_runs where at >= (now() at time zone 'utc')::date), 0),
      'gagal24',  coalesce((select count(*) from ops_ai_runs where not ok and at > now() - interval '24 hours'), 0),
      'sukses24', coalesce((select count(*) from ops_ai_runs where ok and at > now() - interval '24 hours'), 0),
      'latensiP50', (select percentile_disc(0.5) within group (order by latency_ms)
                       from ops_ai_runs where latency_ms is not null and at > now() - interval '24 hours'),
      'latensiP95', (select percentile_disc(0.95) within group (order by latency_ms)
                       from ops_ai_runs where latency_ms is not null and at > now() - interval '24 hours'),
      'kuotaTerakhir', (select quota_remaining from ops_ai_runs
                         where quota_remaining is not null order by at desc limit 1)
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Izin fungsi: hanya jalur yang memang dimaksudkan
-- ---------------------------------------------------------------------------
-- `anon` boleh mencatat kunjungan dan hasil AI (keduanya menulis, tidak
-- membaca). Membaca ringkasan hanya lewat Edge Function dengan
-- service_role, karena angka per hari menyebut perilaku.
revoke all on function nf_record_visit(date, text) from public;
revoke all on function nf_record_ai_run(boolean, integer, smallint, numeric, integer, text) from public;
revoke all on function nf_usage_summary(integer) from public;
revoke all on function nf_purge_ops(integer) from public;
revoke all on function nf_ops_event(text, ops_severity, text, text, text, jsonb) from public;

grant execute on function nf_record_visit(date, text) to anon, authenticated, service_role;
grant execute on function nf_record_ai_run(boolean, integer, smallint, numeric, integer, text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Komentar tabel — supaya siapa pun yang membuka skema paham maksudnya
-- ---------------------------------------------------------------------------
comment on table ops_daily_usage is 'Angka harian tanpa identitas: kunjungan, pengunjung unik, panggilan AI.';
comment on table ops_visitor_day is 'Sidik pengunjung harian sekali pakai; dibersihkan setelah 35 hari.';
comment on table ops_ai_runs is 'Metrik tiap panggilan pengenal tanaman. Tanpa foto dan tanpa IP.';
comment on table ops_findings is 'Temuan agen pemantau; identitas stabil lewat fingerprint.';
comment on table ops_actions is 'Tindakan otomatis atau manual, beserta hasil dan keluarannya.';
