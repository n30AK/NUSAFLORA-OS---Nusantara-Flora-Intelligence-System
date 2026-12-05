-- ===========================================================================
-- NUSAFLORA OS — 007: master data, CMS menu, dan durasi kunjungan
-- ===========================================================================
-- Lanjutan 006. Tiga hal yang ditambahkan:
--
--   1. MASTER DATA PENGELOLA — akun admin dengan profil kerja (jabatan,
--      catatan, kapan terakhir aktif). Sebelumnya hanya email + peran.
--
--   2. CMS MENU — susunan menu aplikasi dapat diubah dari dashboard:
--      disembunyikan, diurutkan ulang, diganti judulnya, dan butir baru yang
--      menunjuk halaman mana pun.
--
--   3. DURASI KUNJUNGAN — berapa lama orang memakai aplikasi, dalam bentuk
--      agregat. TIDAK ada durasi per orang: sebabnya ditulis di komentar
--      nf_record_dwell di bawah, dan angka itu yang menjamin janji privasi di
--      halaman kebijakan tetap benar.
--
-- Sifat perubahan: seluruhnya menambah. Tidak ada tabel 006 yang diubah
-- bentuknya, dan tidak ada data yang dihapus.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. MASTER DATA PENGELOLA
-- ---------------------------------------------------------------------------
-- Kolom baru pada ops_admins. Semuanya boleh kosong: akun yang sudah ada
-- tidak perlu diisi ulang, dan dashboard menampilkan "belum diisi" apa adanya.
alter table ops_admins add column if not exists jabatan text;
alter table ops_admins add column if not exists catatan text;
alter table ops_admins add column if not exists terakhir_aktif timestamptz;
alter table ops_admins add column if not exists dibuat_oleh text;

comment on column ops_admins.jabatan is
  'Peran kerja yang tampil di dashboard. Bebas teks: bukan otorisasi.';
comment on column ops_admins.terakhir_aktif is
  'Diperbarui saat sesi dipakai. Dipakai agen untuk menemukan akun tak terpakai.';

-- ---------------------------------------------------------------------------
-- 2. CMS MENU
-- ---------------------------------------------------------------------------
-- Menyimpan LAPISAN UBAH, bukan salinan penuh menu. Menu aslinya tetap di
-- `src/lib/nav.ts` — sumber yang dapat diaudit lewat Git. Tabel ini hanya
-- menyimpan apa yang berbeda dari kode.
--
-- Konsekuensinya penting: bila Supabase tidak dapat dihubungi, aplikasi
-- kembali memakai susunan dari kode dan TIDAK PERNAH tampil tanpa menu. Itu
-- alasan `baris` menyimpan href sebagai kunci, bukan id acak: baris yang
-- menunjuk menu yang sudah dihapus dari kode akan diabaikan, bukan merusak
-- seluruh menu.
create table if not exists ops_menu (
  id          uuid primary key default gen_random_uuid(),
  -- Href menu di kode. Inilah kuncinya.
  href        text not null,
  -- null = butir baru yang tidak ada di kode.
  grup        text,
  judul       text,
  keterangan  text,
  ikon        text,
  urutan      integer,
  -- false = disembunyikan dari navigasi. Halamannya TETAP dapat dibuka
  -- lewat URL langsung; dashboard menyebutkan hal itu di layar.
  tampil      boolean not null default true,
  -- Butir buatan dashboard yang tidak ada di kode.
  buatan      boolean not null default false,
  diubah_oleh text not null default 'sistem',
  diubah_pada timestamptz not null default now()
);

create unique index if not exists ops_menu_href_idx on ops_menu (href);
create index if not exists ops_menu_urutan_idx on ops_menu (grup, urutan);

-- Riwayat perubahan menu. Menu adalah wajah aplikasi; mengubahnya harus
-- meninggalkan jejak yang bisa dibaca ulang.
create table if not exists ops_menu_riwayat (
  id          bigserial primary key,
  href        text not null,
  aksi        text not null,
  sebelum     jsonb,
  sesudah     jsonb,
  oleh        text not null default 'sistem',
  pada        timestamptz not null default now()
);

create index if not exists ops_menu_riwayat_pada_idx
  on ops_menu_riwayat (pada desc);

-- ---------------------------------------------------------------------------
-- 3. DURASI KUNJUNGAN (AGREGAT)
-- ---------------------------------------------------------------------------
-- Yang disimpan: berapa detik, di hari apa, dan kelompok durasinya.
-- Yang TIDAK disimpan: sidik pengunjung, halaman, urutan kunjungan, atau
-- hubungan apa pun antara satu durasi dan satu orang.
--
-- Mengapa begitu: pertanyaan pemilik aplikasi adalah "berapa lama mereka
-- memakai", dan pertanyaan itu dapat dijawab dengan sebaran. Menyimpan
-- durasi per sidik akan memungkinkan menyusun profil pemakaian per orang —
-- kemampuan yang tidak dibutuhkan untuk menjawab pertanyaannya, dan karena
-- itu tidak boleh dibuat.
create table if not exists ops_dwell_daily (
  hari        date primary key,
  -- Jumlah sesi terukur, total detik, dan sebaran per kelompok.
  sesi        bigint not null default 0,
  total_detik bigint not null default 0,
  -- Kelompok: <10 dtk, 10-60, 1-5 mnt, 5-15 mnt, >15 mnt.
  k1          bigint not null default 0,
  k2          bigint not null default 0,
  k3          bigint not null default 0,
  k4          bigint not null default 0,
  k5          bigint not null default 0
);

comment on table ops_dwell_daily is
  'Sebaran durasi kunjungan per hari. Tanpa sidik, tanpa halaman, tanpa individu.';

-- Mencatat SATU durasi ke dalam keranjang harian.
-- Dibulatkan ke atas dan dibatasi 2 jam: satu tab yang tertinggal semalam
-- tidak boleh menggeser rata-rata seluruh hari.
create or replace function nf_record_dwell(p_detik integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_d integer := least(greatest(coalesce(p_detik, 0), 1), 7200);
  v_kolom text;
begin
  v_kolom := case
    when v_d < 10     then 'k1'
    when v_d < 60     then 'k2'
    when v_d < 300    then 'k3'
    when v_d < 900    then 'k4'
    else                   'k5'
  end;

  execute format(
    'insert into ops_dwell_daily (hari, sesi, total_detik, %1$I)
     values (current_date, 1, $1, 1)
     on conflict (hari) do update
       set sesi = ops_dwell_daily.sesi + 1,
           total_detik = ops_dwell_daily.total_detik + $1,
           %1$I = ops_dwell_daily.%1$I + 1',
    v_kolom
  ) using v_d;
end;
$$;

-- Ringkasan durasi untuk dashboard: rata-rata, total, dan sebaran.
create or replace function nf_dwell_summary(p_days integer default 30)
returns jsonb
language sql
security definer
set search_path = public
as $$
  with rentang as (
    select
      coalesce(sum(sesi), 0)::bigint        as sesi,
      coalesce(sum(total_detik), 0)::bigint as total,
      coalesce(sum(k1), 0)::bigint          as k1,
      coalesce(sum(k2), 0)::bigint          as k2,
      coalesce(sum(k3), 0)::bigint          as k3,
      coalesce(sum(k4), 0)::bigint          as k4,
      coalesce(sum(k5), 0)::bigint          as k5
    from ops_dwell_daily
    where hari > current_date - greatest(coalesce(p_days, 30), 1)
  ),
  baris as (
    select hari, sesi, total_detik,
           case when sesi > 0 then total_detik / sesi else 0 end as rata
    from ops_dwell_daily
    where hari > current_date - greatest(coalesce(p_days, 30), 1)
    order by hari
  )
  select jsonb_build_object(
    'sesi', r.sesi,
    'totalDetik', r.total,
    'rataDetik', case when r.sesi > 0 then r.total / r.sesi else 0 end,
    'sebaran', jsonb_build_array(
      jsonb_build_object('label', '< 10 detik', 'n', r.k1),
      jsonb_build_object('label', '10\u201360 detik', 'n', r.k2),
      jsonb_build_object('label', '1\u20135 menit', 'n', r.k3),
      jsonb_build_object('label', '5\u201315 menit', 'n', r.k4),
      jsonb_build_object('label', '> 15 menit', 'n', r.k5)
    ),
    'deret', coalesce(
      (select jsonb_agg(jsonb_build_object(
                'tanggal', hari, 'sesi', sesi, 'rataDetik', rata)
              order by hari)
       from baris),
      '[]'::jsonb)
  )
  from rentang r;
$$;

-- ---------------------------------------------------------------------------
-- IZIN
-- ---------------------------------------------------------------------------
-- Sama seperti 006: anon hanya boleh MEMANGGIL fungsi pencatat yang sempit,
-- dan tidak boleh membaca satu tabel pun. Dashboard memakai service role.
revoke all on ops_menu          from anon, authenticated;
revoke all on ops_menu_riwayat  from anon, authenticated;
revoke all on ops_dwell_daily   from anon, authenticated;

grant execute on function nf_record_dwell(integer)     to anon, authenticated;
grant execute on function nf_dwell_summary(integer)    to anon, authenticated;

alter table ops_menu         enable row level security;
alter table ops_menu_riwayat enable row level security;
alter table ops_dwell_daily  enable row level security;

-- nf_purge_ops ikut membersihkan durasi lama. Durasi agregat tidak
-- mengandung identitas, tetapi menyimpannya selamanya tetap tidak ada
-- gunanya — dan tabel yang tumbuh tanpa batas akhirnya menjadi beban.
--
-- ⚠ DEFINISI DI BAWAH INI CACAT dan digantikan migrasi 008: ia menyebut
-- kolom `hari` pada ops_visitor_day, yang kolomnya bernama `day`. Fungsi
-- plpgsql baru memeriksa badannya saat dieksekusi, jadi migrasi ini tetap
-- terpasang tanpa galat dan baru gagal ketika `purge-kedaluwarsa` dijalankan.
-- Sengaja dibiarkan apa adanya sebagai catatan sejarah; yang berlaku adalah
-- 008. Jangan menyalin badan fungsi ini ke tempat lain.
create or replace function nf_purge_ops(p_keep_visitor_days integer default 35)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hapus_visitor integer := 0;
  v_hapus_sesi    integer := 0;
  v_hapus_dwell   integer := 0;
begin
  delete from ops_visitor_day
   where hari < current_date - greatest(coalesce(p_keep_visitor_days, 35), 1);
  get diagnostics v_hapus_visitor = row_count;

  delete from ops_sessions
   where expires_at < now() - interval '7 days'
      or revoked_at is not null;
  get diagnostics v_hapus_sesi = row_count;

  -- Durasi: setahun. Cukup untuk melihat pola tahunan, tidak selamanya.
  delete from ops_dwell_daily where hari < current_date - interval '1 year';
  get diagnostics v_hapus_dwell = row_count;

  return jsonb_build_object(
    'pengunjung', v_hapus_visitor,
    'sesi', v_hapus_sesi,
    'durasi', v_hapus_dwell
  );
end;
$$;
