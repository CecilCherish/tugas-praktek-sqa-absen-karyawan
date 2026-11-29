# SQA SIT & Automation Testing - Aplikasi Web Absensi Hadir

[![Playwright Tests](https://img.shields.io/badge/Playwright-57%2F57%20Non--Mutating%20Passed-brightgreen)](https://playwright.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue)](https://www.typescriptlang.org/)
[![Target](https://img.shields.io/badge/App-Magang%20DikaHadir-orange)](https://magang.dikahadir.com/)

Repositori ini berisi pengujian **System Integration Testing (SIT)** dan **Automated Testing Suite** untuk aplikasi web **Hadir** (`https://magang.dikahadir.com`) berbasis **Playwright Test**, **TypeScript**, dan **Page Object Model (POM)**.

Login dilakukan **sekali per eksekusi** melalui project `setup`, lalu sesi disimpan di `playwright/.auth/*.json` dan dipakai ulang oleh seluruh test. Aksi yang mengubah data produksi dipisahkan ke project `mutating` dan tidak ikut berjalan pada suite default.

---

## 🎯 Cakupan Pengujian

Pengujian mencakup 2 role utama karyawan:

1. **Karyawan PKWT** (`/apps/absent`):
   - Profil dan 7 ringkasan metrik absensi (WFO, Cuti, Sakit, WFH, Lembur, Terlambat, Pulang Cepat).
   - Filter bulan/tahun dan History Absensi.
   - Navigasi 8 menu (Absensi, Koreksi, Izin, Lembur, Cuti, Sakit, Download Reports, Staff).
   - Validasi form pengajuan izin, cuti, lembur, koreksi, dan sakit.
2. **Karyawan Mitra** (`/apps/absent/mitra`):
   - Sapaan waktu dinamis (Good Morning/Afternoon/Evening/Night) termasuk boundary test via `page.clock`.
   - State machine tombol presensi (`morning` → `evening` → `done`).
   - Precondition izin geolokasi & kamera.
3. **Autentikasi & Keamanan**:
   - Login valid/invalid, validasi form, toggle password, reset password, register.
   - Route guard, cross-role access, logout.
4. **Non-Fungsional Layout**:
   - Mobile-mirroring pada desktop, resize 1024–1920px, tanpa horizontal overflow, fallback aset rusak.

---

## 📊 Hasil Pengujian Terakhir

Eksekusi: **2026-11-29**, Chromium desktop 1280×720, 2 workers, `--retries=0`.

| Metrik | Hasil |
|---|---|
| Test case SIT | **59** (57 non-mutating + 2 mutating) |
| Non-mutating dijalankan | **57 passed / 0 failed / 0 flaky** |
| Setup login | **2 passed** (PKWT & Mitra) |
| Durasi total | **~53 detik** (2 run berturut-turut: 53.5s & 52.4s) |
| Mutating | **2 TC tidak dijalankan otomatis** (`TC-MITRA-CLK-003` & `005`) |

> Durasi dapat berubah mengikuti latensi server live. Seluruh navigasi memakai `domcontentloaded` agar tidak tertahan resource eksternal.

---

## 🏗️ Struktur Proyek

```
tugas-praktek-sqa-absen-karyawan/
├── docs/
│   ├── DOKUMEN_SIT_MAGANG_DIKAHADIR_RAPI.xlsx
│   ├── execution-report.md
│   ├── walkthrough.md
│   ├── open-questions.md
│   ├── exploration.md
│   ├── plan.md
│   ├── sit-draft.md
│   └── tc-tag-map.md
├── fixtures/
│   └── testFixtures.ts              # POM + context auth/geo + anonymousPage
├── pages/
│   ├── BasePage.ts
│   ├── LoginPage.ts
│   ├── PkwtDashboardPage.ts
│   ├── MitraDashboardPage.ts
│   ├── ResetPasswordPage.ts
│   ├── RegisterPage.ts
│   └── index.ts
├── tests/
│   ├── setup/
│   │   └── auth.setup.ts            # Login 1x, simpan storageState
│   ├── auth/                        # 18 TC
│   ├── pkwt/                        # 20 TC
│   ├── mitra/                       # 17 TC (15 non-mutating + 2 mutating)
│   └── visual/                      # 4 TC
├── utils/
│   ├── env.ts                       # Loader .env & normalisasi BASE_URL
│   └── helpers.ts
├── playwright.config.ts             # 6 project + trace on-first-retry
└── package.json
```

### Project Playwright

| Project | Isi | Catatan |
|---|---|---|
| `setup` | `tests/setup/auth.setup.ts` | Login PKWT & Mitra, tulis `playwright/.auth/*.json` |
| `auth` | `tests/auth/**` | Publik + security; fixture auth membuat context sendiri |
| `pkwt` | `tests/pkwt/**` | Non-mutating |
| `mitra` | `tests/mitra/**` kecuali `@mutating` | Non-mutating |
| `visual` | `tests/visual/**` | Non-mutating |
| `mutating` | `tests/mitra/**` dengan `@mutating` | Serial, 1 worker, tidak ikut default |

---

## 🚀 Panduan Menjalankan

### 1. Setup Awal

```bash
npm install
cp .env.example .env
```

Isi `.env` (nama variabel harus persis seperti ini):

```env
BASE_URL=https://magang.dikahadir.com
PKWT_EMAIL=akun_pkwt@example.com
PKWT_PASSWORD=password_pkwt
MITRA_EMAIL=akun_mitra@example.com
MITRA_PASSWORD=password_mitra
```

`BASE_URL` boleh berupa origin atau URL login lengkap; kode menormalkannya otomatis.

### 2. Menjalankan Test

Project `setup` berjalan otomatis sebagai dependency (sekali per eksekusi). File sesi disimpan di `playwright/.auth/` yang **di-ignore git**.

| Perintah | Deskripsi |
|---|---|
| `npm test` | Suite non-mutating (57 TC + setup) |
| `npm run test:smoke` | 4 TC smoke non-mutating (AUTH-001, AUTH-002, DSH PKWT, DSH Mitra) |
| `npm run test:regression` | Regression non-mutating |
| `npm run test:auth` | 18 TC autentikasi & keamanan |
| `npm run test:pkwt` | 20 TC PKWT |
| `npm run test:mitra` | 15 TC Mitra non-mutating |
| `npm run test:visual` | 4 TC layout |
| `npm run test:mutating` | 2 TC presensi Mitra (serial, **menulis data**) |
| `npm run test:typecheck` | `tsc --noEmit` |
| `npm run test:flaky` | Ulang suite 3× dengan `--retries=0` |
| `npm run test:report` | Buka HTML report |

Perintah lain:

```bash
# UI interaktif
npx playwright test --ui

# Menyegarkan sesi saja
npx playwright test --project=setup

# Headed
npx playwright test --project=auth --headed
```

### 3. Kapan Menjalankan `mutating`

Hanya saat akun Mitra masih memiliki slot presensi hari itu (1× Clock In dan 1× Clock Out per hari, sesuai `docs/open-questions.md` Q7). Jangan dijalankan berulang pada akun produksi.

---

## 🧪 Prinsip Test yang Dipakai

- **Satu login per run**: project `setup` + `storageState`; fixture gagal cepat dengan pesan jelas bila sesi belum dibuat.
- **Tanpa `waitForTimeout`**: menunggu berbasis event (`expect.poll`, `waitForURL`, `toBeVisible`).
- **Assertion dinamis**: metrik live divalidasi sebagai bilangan bulat 0..jumlah hari, bukan angka absolut.
- **Tidak ada false positive**: state presensi Mitra dievaluasi eksplisit (`morning`/`evening`/`done`); precondition yang tidak terpenuhi di-`skip` dengan alasan, bukan lolos diam-diam.
- **Test destruktif dipisah**: `@mutating` hanya di project serial.
- **Timeout navigasi 60 detik** untuk halaman dengan data besar (mis. Cuti).

---

## 📄 Dokumentasi Terkait

- [Panduan Walkthrough Lengkap](docs/walkthrough.md)
- [Laporan Eksekusi](docs/execution-report.md)
- [Defect & Open Questions](docs/open-questions.md)
- [Pemetaan Tag Test Case](docs/tc-tag-map.md)
- [Rencana Enhancement](IMPROVEMENT_PLAN.md)
