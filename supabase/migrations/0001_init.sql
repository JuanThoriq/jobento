-- JoBento — skema awal Supabase (Postgres)
-- Cara pakai: buka Supabase Dashboard -> SQL Editor -> New query,
-- tempel seluruh file ini, lalu Run. Aman dijalankan ulang (idempotent-ish).
--
-- Keamanan: Row Level Security (RLS) aktif di semua tabel.
-- Artinya: walaupun anon key ada di aplikasi, setiap user hanya bisa
-- membaca/mengubah baris miliknya sendiri (auth.uid() = user_id).
-- Tidak ada policy publik. JANGAN pernah memakai service_role key di app.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: satu baris per user, menyimpan target harian
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  calorie_goal integer not null default 2100,
  protein_goal integer not null default 57,
  water_goal_ml integer not null default 2000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- meals: satu baris per makanan yang dicatat
-- client_id = id lokal dari aplikasi (stabil antar device untuk upsert).
-- deleted_at = soft delete, supaya penghapusan bisa ikut tersinkron.
-- ---------------------------------------------------------------------------
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id text not null,
  food_id text,
  name text not null,
  emoji text not null default '🍱',
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  eaten_at timestamptz not null,
  portion numeric not null default 1,
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric not null default 0,
  sugar_g numeric not null default 0, -- gula tambahan (added sugar)
  saturated_fat_g numeric not null default 0,
  cholesterol_mg numeric not null default 0,
  sodium_mg numeric not null default 0,
  micronutrients jsonb not null default '{}'::jsonb,
  cost_idr integer not null default 0,
  rating integer check (rating between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, client_id)
);

create index if not exists meals_user_eaten_idx
  on public.meals (user_id, eaten_at desc);

-- ---------------------------------------------------------------------------
-- daily_water: total air minum per hari
-- ---------------------------------------------------------------------------
create table if not exists public.daily_water (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  ml integer not null default 0 check (ml >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- ---------------------------------------------------------------------------
-- Trigger updated_at: otomatis diperbarui setiap UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists meals_set_updated_at on public.meals;
create trigger meals_set_updated_at
  before update on public.meals
  for each row execute function public.set_updated_at();

drop trigger if exists daily_water_set_updated_at on public.daily_water;
create trigger daily_water_set_updated_at
  before update on public.daily_water
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: user hanya bisa akses baris miliknya sendiri
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.meals enable row level security;
alter table public.daily_water enable row level security;

drop policy if exists "profiles: baca milik sendiri" on public.profiles;
create policy "profiles: baca milik sendiri"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: buat milik sendiri" on public.profiles;
create policy "profiles: buat milik sendiri"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles: ubah milik sendiri" on public.profiles;
create policy "profiles: ubah milik sendiri"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles: hapus milik sendiri" on public.profiles;
create policy "profiles: hapus milik sendiri"
  on public.profiles for delete
  using (auth.uid() = id);

drop policy if exists "meals: baca milik sendiri" on public.meals;
create policy "meals: baca milik sendiri"
  on public.meals for select
  using (auth.uid() = user_id);

drop policy if exists "meals: buat milik sendiri" on public.meals;
create policy "meals: buat milik sendiri"
  on public.meals for insert
  with check (auth.uid() = user_id);

drop policy if exists "meals: ubah milik sendiri" on public.meals;
create policy "meals: ubah milik sendiri"
  on public.meals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "meals: hapus milik sendiri" on public.meals;
create policy "meals: hapus milik sendiri"
  on public.meals for delete
  using (auth.uid() = user_id);

drop policy if exists "daily_water: baca milik sendiri" on public.daily_water;
create policy "daily_water: baca milik sendiri"
  on public.daily_water for select
  using (auth.uid() = user_id);

drop policy if exists "daily_water: buat milik sendiri" on public.daily_water;
create policy "daily_water: buat milik sendiri"
  on public.daily_water for insert
  with check (auth.uid() = user_id);

drop policy if exists "daily_water: ubah milik sendiri" on public.daily_water;
create policy "daily_water: ubah milik sendiri"
  on public.daily_water for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "daily_water: hapus milik sendiri" on public.daily_water;
create policy "daily_water: hapus milik sendiri"
  on public.daily_water for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Privileges: hanya user yang sudah login (role authenticated) yang boleh
-- mengakses tabel; RLS di atas tetap membatasi ke baris milik sendiri.
-- Role anon (belum login) tidak diberi akses sama sekali.
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.meals, public.daily_water from anon;
grant select, insert, update, delete
  on public.profiles, public.meals, public.daily_water
  to authenticated;
