# JoBento 🍱

> **Ringkasan (Bahasa Indonesia):** JoBento adalah aplikasi pencatat makanan
> per bulan dengan tampilan terang energetik minimalis (diadaptasi dari referensi
> sandow UI Kit di Dribbble: latar abu sangat muda, kartu putih radius besar,
> aksen oranye "Pulse Orange", biru untuk lemak/hidrasi, hijau untuk status
> positif, hitam untuk protein/tombol utama) dan UI Bahasa Indonesia. Setiap makanan
> dicatat lengkap dengan makro (protein, karbohidrat, lemak, serat),
> mikronutrien (vitamin & mineral), dan batas harian (natrium, gula tambahan,
> lemak jenuh, kolesterol). Secara bawaan data tersimpan lokal di HP
> (AsyncStorage, mode lokal), dan bisa disinkronkan ke Supabase (Auth +
> Postgres + RLS) kalau `.env` diisi — lihat bagian Supabase di bawah.
> Untuk menjalankan: install Expo Go di HP, lalu di
> laptop jalankan `npm install` dan `npx expo start`, kemudian pindai QR-nya.

A mobile meal-tracking app built with **Expo + React Native + TypeScript**.
Track meals by month, with **macros and micronutrients** done properly:
every meal carries protein/carbs/fat/fiber plus vitamins, minerals, and
"stay under" limits (sodium, added sugar, saturated fat, cholesterol),
shown as % of daily reference values.

Made for learning mobile development — the code is organised the way a
real app would be, with comments explaining the key React Native ideas.

## Run it on your phone (Expo Go) 📱

1. Install **Expo Go** from the Play Store / App Store.
2. On your computer, in this folder:
   ```bash
   npm install
   npx expo start
   ```
3. Make sure phone and computer are on the **same Wi-Fi**.
4. Scan the QR code in the terminal with Expo Go (Android) or the Camera
   app (iOS).
5. Edit any file and save — the app reloads instantly (Fast Refresh).

Useful commands:

```bash
npm run typecheck     # TypeScript check (strict mode)
npm run web           # run in a browser instead
npm run export:web    # build static web version into dist/
```

## What the app does

- **Hari Ini (Today)** — greeting + date, streak chip, saturated orange
  3D-tilting hero tile with animated calorie ring, pastel macro tiles
  (protein black, carbs orange, fat blue, fiber green), blue water card,
  one black CTA into Jelajahi, today's meals. The bottom tab bar is white
  with Jelajahi as a raised orange squircle in the middle.
- **Bulan (Month)** — calendar heatmap (pastel = light day, orange = on
  track, pink = over goal), tap a day for meals + macro/micro summary, monthly
  insights, 14-day chart, search/filter.
- **Jelajahi (Explore)** — the add-meal flow: search with recent
  searches and calorie-range shortcuts, circular categories (Tinggi
  Protein, Rendah Kalori, Vegetarian, Sarapan, Camilan, Tinggi Serat),
  a featured meal card, and a 2-column grid of 20 preset Indonesian
  foods with "+" buttons. Tap a food for its detail screen (macro +
  strongest micronutrients, portion 0.5×/1×/1.5×/2×, meal type, save),
  or create a custom meal with manual macro/micro fields.
- **Nutrients** — full daily breakdown grouped Macros / Vitamins /
  Minerals / Limits, %DV bars, plain-language insights
  ("Fiber is low today", "Sodium is over the daily limit").
- **Settings** — editable calorie/protein/water goals, JSON export,
  reset demo data, clear data, sources & disclaimer.

Demo meals are seeded relative to today on first run and stored on-device
with AsyncStorage. In local mode nothing leaves your phone; seed meals
stay local-only even after you enable Supabase sync.

## Nutrition model & sources

- **FDA Daily Values** (21 CFR 101.9): carbs 275 g, fat 78 g, fiber 28 g,
  added sugar ≤50 g, saturated fat ≤20 g, cholesterol ≤300 mg,
  sodium ≤2,300 mg, vitamin A 900 mcg RAE, C 90 mg, D 20 mcg, E 15 mg,
  K 120 mcg, B6 1.7 mg, B12 2.4 mcg, folate 400 mcg DFE, calcium 1,300 mg,
  iron 18 mg, magnesium 420 mg, potassium 4,700 mg, zinc 11 mg.
- **Indonesia AKG 2019** (Permenkes No. 28/2019): default goals of
  ~2,100 kcal and 57 g protein per day; water goal 2,000 ml. Editable in
  Settings.
- **Preset food values are estimates**, modelled on USDA FoodData Central
  entries for comparable dishes, adjusted for typical Indonesian portions.
  Real recipes vary a lot by warung.

⚠️ These are population reference values (%DV), **not personal medical
advice**. For personal guidance, talk to a doctor or registered dietitian.

"Reach" nutrients (protein, fiber, vitamins, minerals) fill orange toward
100% DV. "Limit" nutrients (sodium, added sugar, saturated fat,
cholesterol) fill amber and turn red when exceeded. See
`src/data/nutrients.ts`.

## Project structure tour

```
src/
  app/                  Expo Router routes (file = screen)
    _layout.tsx         root layout: providers + modal route
    (tabs)/             bottom tabs (route group, no URL segment)
      _layout.tsx       tab bar (Hari Ini · Bulan · Jelajahi · Nutrisi · Pengaturan)
      index.tsx         Today dashboard
      month.tsx         calendar heatmap + insights + search
      nutrients.tsx     macro/micro breakdown
      settings.tsx      goals, export, reset, about
      explore.tsx       Jelajahi: search, categories, meal grid
    meal-form.tsx       food detail / add / edit meal (modal)
  components/           reusable UI: TiltCard (3D), MealCard, ui, charts
  data/                 nutrients.ts (targets+sources), foods.ts, seed.ts
  hooks/useStore.tsx    global state (Context) + actions
  services/storage.ts   AsyncStorage persistence layer (local cache)
  services/supabase.ts  Supabase client + Auth helpers (null in local mode)
  services/sync.ts      offline-first sync: pull -> merge -> push
supabase/migrations/    SQL schema + Row Level Security policies
  theme/index.ts        colours, spacing, radii (design tokens)
  types/index.ts        shared TypeScript types
  utils/                pure date + nutrition maths (easy to test)
```

Key ideas to notice:

- **Screens stay thin.** Data from `useStore()`, maths from `utils/`,
  visuals from `components/`. A screen just composes them.
- **One persistence boundary.** Only `services/storage.ts` touches
  AsyncStorage, so a real backend API can replace it later without
  touching screens.
- **Animation:** GSAP is web-only, so native uses **React Native
  Reanimated** (UI-thread animations): perspective `rotateX/rotateY` 3D
  tilt, floating parallax chips, staggered `FadeInDown` entrances.
  The calorie ring/bars use RN `Animated` + `react-native-svg`.
- **Dates as `YYYY-MM-DD` strings** — they sort correctly and avoid
  timezone bugs, a classic mobile-app trap.

## Learn in this order 🎓

1. `src/theme/index.ts` + a screen — how StyleSheet and flexbox layout work.
2. `src/app/(tabs)/index.tsx` — components, props, composing a screen.
3. `src/hooks/useStore.tsx` — state, Context, immutability (`{...s, meals: [...]}`).
4. `src/app/(tabs)/month.tsx` — local `useState`, `useMemo`, lists with `map`.
5. `src/app/meal-form.tsx` — forms, controlled inputs, route params.
6. `src/components/TiltCard.tsx` — Reanimated shared values and 3D transforms.
7. `src/services/storage.ts` — async storage and why boundaries matter.

### Exercises

1. **Change the theme** — edit colours in `src/theme/index.ts`, watch the
   whole app update. Try swapping the orange accent for teal.
2. **Add a food** — copy a block in `src/data/foods.ts` (e.g. "Pecel Lele")
   with your own estimated nutrients and tags. It appears in Jelajahi.
3. **Add a screen** — create `src/app/(tabs)/recipes.tsx`, register it in
   `src/app/(tabs)/_layout.tsx`. That's all routing takes.
4. **Add a nutrient** — e.g. vitamin B1 (thiamin, DV 1.2 mg): add it to
   `types`, `data/nutrients.ts`, and a few foods. TypeScript will guide you.
5. **Real backend** — done via Supabase: read `services/supabase.ts` and
   `services/sync.ts`, then try adding a column (e.g. `mood`) end-to-end:
   SQL migration -> row type -> mapping -> UI.

## Backend: Supabase (opsional, mode cloud) ☁️

JoBento jalan dalam dua mode:

- **Mode lokal (bawaan):** tanpa `.env`, semua data di AsyncStorage HP,
  100% offline. Tidak ada yang berubah.
- **Mode cloud:** isi `.env`, lalu daftar/masuk di tab Pengaturan.
  Makanan, target, dan catatan air tersinkron ke Postgres Supabase.
  Tetap *offline-first*: app selalu menulis ke HP dulu, sinkronisasi
  berjalan di latar belakang dan dicoba lagi kalau gagal.

```
┌─────────────┐   tulis lokal dulu   ┌──────────────────┐
│  JoBento    │ ───────────────────▶ │ AsyncStorage (HP) │
│  (Expo app) │ ◀─────────────────── │  cache + antrean  │
└──────┬──────┘   sinkron saat ada   └──────────────────┘
       │          internet & login
       ▼
┌─────────────────────────────────────────────────────────┐
│ Supabase                                                │
│  Auth (email/kata sandi)                                │
│  Postgres: profiles · meals · daily_water               │
│  RLS: tiap user hanya bisa akses baris miliknya sendiri  │
└─────────────────────────────────────────────────────────┘
```

Konflik diselesaikan *last-write-wins* per makanan (yang `updated_at`-nya
paling baru menang), dan penghapusan dikirim sebagai *soft delete*
(`deleted_at`) supaya ikut hilang di device lain.

### Langkah mengaktifkan (sekali saja)

1. Buat project di [supabase.com](https://supabase.com) — pilih region
   **Singapore** (paling dekat dari Indonesia).
2. Di dashboard, buka **SQL Editor → New query**, tempel seluruh isi
   `supabase/migrations/0001_init.sql`, klik **Run**. Ini membuat tabel
   `profiles`, `meals`, `daily_water`, index, trigger `updated_at`, dan
   policy keamanan RLS.
3. Buka **Project Settings → API**, salin **Project URL** dan
   **anon/publishable key**.
4. Salin `.env.example` menjadi `.env`, isi kedua nilai itu:
   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
   ⚠️ **Jangan pernah** menaruh `service_role` key di `.env` atau di app —
   key itu melewati semua keamanan. Anon key aman dipakai di app *karena*
   RLS yang menjaga datanya (lihat di bawah).
5. Restart Expo (`npx expo start` ulang) supaya env terbaca.
6. Di app, buka **Pengaturan → Akun & sinkronisasi**, daftar dengan
   email/kata sandi (kalau konfirmasi email aktif di dashboard, klik dulu
   link di inbox), lalu masuk.
7. Tambah satu makanan, lalu cek di dashboard **Table Editor → meals** —
   barisnya harus muncul. Status sinkron terlihat di Pengaturan
   ("Terhubung · Terakhir sinkron …").

### RLS itu apa? (bahasa sederhana)

Row Level Security adalah aturan keamanan di level baris database.
Walaupun anon key terlihat di dalam app, database tetap memeriksa
"siapa yang login?" untuk setiap query. Policy di migrasi kita berbunyi
kurang lebih: *user hanya boleh membaca/menulis baris yang
`user_id`-nya sama dengan id loginnya sendiri*. Jadi user A tidak akan
pernah bisa melihat makanan user B, bahkan kalau dia mengutak-atik app.
Itulah kenapa anon key boleh ada di app, tapi `service_role` key (yang
mengabaikan RLS) tidak boleh.

### Seberapa besar datanya?

Sangat kecil. Satu baris makanan < 1 KB, jadi 3 makanan/hari selama
setahun pun hanya sekitar 1 MB. Yang membuat app terasa "berat" biasanya
foto/video — JoBento tidak menyimpan itu, jadi HP kamu aman.

### Expo Go vs EAS Build

- **Expo Go** = app pratinjau untuk development. Kode jalan dari server
  di laptopmu; kalau server mati, app tidak bisa dimuat ulang (data lokal
  di HP tetap aman). Cocok untuk belajar dan testing.
- **EAS Build** = layanan Expo untuk membuat file aplikasi beneran
  (`.apk`/`.aab` Android, `.ipa` iOS) di cloud mereka. Hasilnya bisa
  di-install permanen di HP tanpa laptop, dan bisa diajukan ke Play
  Store/App Store. Ini langkah nanti kalau JoBento mau dirilis —
  bukan bagian dari Expo Go.

## Web export & Vercel (later)

The same codebase exports to a static website:

```bash
npx expo export --platform web   # outputs dist/
```

To deploy on Vercel once the connection works: import the repo (or upload
the project), set **Build Command** to `npx expo export --platform web`
and **Output Directory** to `dist`. Environment variables are optional:
set the two `EXPO_PUBLIC_SUPABASE_*` vars in Vercel too if you want the
web version to sync with the same account. Note: AsyncStorage on web uses
browser storage, so in local mode web and phone data are separate.

## Stack versions

Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript 6 (strict) ·
Expo Router 58 · React Native Reanimated 4.7 · AsyncStorage 3.2 ·
react-native-svg 15.16
