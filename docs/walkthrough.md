# Walkthrough & Panduan Teknis Automation SIT Hadir Karyawan

Dokumen ini menjelaskan arsitektur framework, cakupan test case, cara eksekusi, serta temuan teknis pada pengujian aplikasi web **Hadir** (`https://magang.dikahadir.com`).

---

## 1. Ringkasan Deliverables

| Komponen | Lokasi | Status |
|---|---|---|
| Dokumen SIT Excel | `docs/DOKUMEN_SIT_MAGANG_DIKAHADIR_RAPI.xlsx` | 59 TC pada sheet `SIT - Aplikasi Karyawan` |
| Automation suite | `tests/` | 57/57 non-mutating passed, 2 mutating terpisah |
| Setup sesi | `tests/setup/auth.setup.ts` | 2/2 passed |
| Laporan eksekusi | `docs/execution-report.md` | Diperbarui 2026-11-29 |
| Defect & pertanyaan | `docs/open-questions.md` | 8 pertanyaan bisnis + temuan baru |

---

## 2. Arsitektur Framework

### 2.1 Alur eksekusi

1. Project `setup` login PKWT dan Mitra sekali, menyimpan cookie ke `playwright/.auth/pkwt.json` dan `mitra.json`.
2. Project test (`auth`, `pkwt`, `mitra`, `visual`, `mutating`) berjalan setelah `setup` (`dependencies`).
3. Fixture membuat `BrowserContext` baru per test dengan `storageState` yang relevan:
   - `authenticatedPkwtPage` → context PKWT + navigasi `/apps/absent`.
   - `authenticatedMitraPage` → context Mitra + izin `geolocation`/`camera` + koordinat Jakarta.
   - `geoDeniedMitraPage` → context Mitra tanpa izin.
   - `anonymousPage` → context kosong untuk test halaman login.
4. Test memakai POM (`pages/`) dan assertion berbasis event.
5. `trace` direkam hanya pada retry pertama; screenshot/video saat gagal.

### 2.2 Struktur folder

```
├── fixtures/testFixtures.ts      # POM fixtures, auth context, geo context, anonymousPage
├── pages/
│   ├── BasePage.ts               # drawer, logout, alert
│   ├── LoginPage.ts
│   ├── PkwtDashboardPage.ts      # metrik, filter, menu
│   ├── MitraDashboardPage.ts     # sapaan, laporan, getPresenceState()
│   ├── ResetPasswordPage.ts
│   ├── RegisterPage.ts
│   └── index.ts
├── tests/
│   ├── setup/auth.setup.ts
│   ├── auth/                     # auth.spec.ts + security.spec.ts
│   ├── pkwt/                     # dashboard, navigation, submission-forms
│   ├── mitra/                    # dashboard-greetings, presence-clock
│   └── visual/                   # layout-desktop
├── utils/env.ts                  # dotenv + normalisasi BASE_URL
├── utils/helpers.ts              # setBrowserTime, waitForNetworkIdle
├── playwright.config.ts
└── package.json
```

### 2.3 Konfigurasi penting

| Opsi | Nilai | Alasan |
|---|---|---|
| `trace` | `on-first-retry` | Menghindari race `ENOENT` pada `browserContext.close` |
| `retries` | 1 lokal / 2 CI | Retry untuk flaky jaringan |
| `workers` | 2 lokal / 1 CI | Paralel terkendali pada server live |
| Timeout test | 90 detik | Batas aman untuk server live |
| `navigationTimeout` | 60 detik | Batas aman navigasi client-side |
| `waitUntil` | `domcontentloaded` | Menghindari `load` tertahan resource eksternal |
| `expect.timeout` | 15 detik | Assertion auto-retry |

---

## 3. Cakupan 59 Test Case

| Modul | File | TC | Fokus |
|---|---|---:|---|
| Autentikasi | `tests/auth/auth.spec.ts` | 11 | Login valid/invalid, toggle password, reset, register, alert |
| Keamanan | `tests/auth/security.spec.ts` | 7 | Route guard, cross-role, logout |
| Dashboard PKWT | `tests/pkwt/dashboard.spec.ts` | 6 | Profil, 7 metrik, filter bulan/tahun, drawer |
| Navigasi PKWT | `tests/pkwt/navigation.spec.ts` | 9 | 8 menu + tautan Selengkapnya |
| Form PKWT | `tests/pkwt/submission-forms.spec.ts` | 5 | Validasi form kosong |
| Dashboard Mitra | `tests/mitra/dashboard-greetings.spec.ts` | 11 | Sapaan + 6 boundary test |
| Presensi Mitra | `tests/mitra/presence-clock.spec.ts` | 6 | Izin lokasi/kamera + state machine |
| Layout | `tests/visual/layout-desktop.spec.ts` | 4 | Mobile-mirroring, resize, overflow, broken asset |

**Total: 59 TC.** Dari jumlah tersebut, 2 TC (`TC-MITRA-CLK-003` dan `TC-MITRA-CLK-005`) bertag `@mutating` dan hanya berjalan lewat `npm run test:mutating`.

---

## 4. Panduan Eksekusi

### Prasyarat

- Node.js 18+
- `.env` dengan `BASE_URL`, `PKWT_EMAIL`, `PKWT_PASSWORD`, `MITRA_EMAIL`, `MITRA_PASSWORD`

### Perintah

```bash
npm test                    # 57 TC non-mutating + setup
npm run test:smoke          # 4 TC smoke
npm run test:regression     # seluruh non-mutating @regression
npm run test:auth           # 18 TC
npm run test:pkwt           # 20 TC
npm run test:mitra          # 15 TC
npm run test:visual         # 4 TC
npm run test:mutating       # 2 TC serial (menulis data)
npm run test:typecheck      # cek TypeScript
npm run test:report         # HTML report
```

Menyegarkan sesi:

```bash
npx playwright test --project=setup
```

Jika `playwright/.auth/*.json` tidak ada, fixture akan gagal dengan pesan yang meminta menjalankan `--project=setup` (tidak ada fallback login diam-diam).

---

## 5. Prinsip Keandalan yang Diterapkan

1. **`storageState`** — login hanya 2× per run.
2. **Tanpa `waitForTimeout`** di `tests/` — seluruh penantian berbasis kondisi.
3. **Assertion dinamis**:
   - `TC-PKWT-DSH-002`: nilai metrik divalidasi sebagai integer 0..31 setelah filter Oktober, bukan angka absolut.
   - `TC-PKWT-DSH-006`: total hari kehadiran tidak boleh melebihi jumlah hari bulan berjalan.
   - `getMetricValue()` melempar error jika ikon metrik tidak ditemukan (mencegah false pass "0").
4. **State presensi eksplisit** — `MitraDashboardPage.getPresenceState()` mengembalikan `morning`/`evening`/`done`/`unknown`. Test memakai `test.skip` dengan alasan bila precondition tidak terpenuhi; `unknown` selalu gagal.
5. **Test destruktif terpisah** — `@mutating` hanya di project serial, tidak ikut smoke/regression.

---

## 6. Temuan Defect & Catatan

Rincian lengkap di `docs/open-questions.md`.

1. **Sapaan waktu Mitra** (`TC-MITRA-BND-001/004/006`):
   - Aturan bisnis: `00:00–11:59` Morning, `19:00–23:59` Night.
   - Implementasi: `03:00–11:59` Morning, `20:00–02:59` Night.
   - Selisih pada `00:00–02:59` dan `19:00–19:59` dicatat sebagai kandidat defect.
2. **Penyimpangan perilaku izin Mitra (temuan baru 2026-11-29)**:
   - Klik tombol presensi pada context tanpa izin geolokasi tetap menulis data kehadiran (Clock In tercatat).
   - Karena itu `TC-MITRA-CLK-001/002` dibuat non-destruktif: memverifikasi status izin dan konsistensi state tanpa klik. Validasi klik penuh memerlukan network mocking (lihat `IMPROVEMENT_PLAN.md` Fase 3).
3. **Navigasi menu Cuti**:
   - Awalnya terukur ~20 detik karena test menunggu event `load` yang tertahan resource eksternal.
   - Setelah navigasi diubah ke `domcontentloaded` dan `clickMenuAndWait()` menambahkan retry klik, NAV-005 selesai ~2 detik. Beban data 170 request cuti tetap menjadi catatan performa aplikasi.
4. **Zero-height typography**:
   - `"Have a nice day !"` ada di DOM tetapi tinggi computed 0px; assertion memakai `toBeAttached()`.
5. **Accessibility**:
   - Drawer/modal form tidak memiliki `role="dialog"`/ARIA modal.
6. **Broken avatar**:
   - Aset `photo user` mengembalikan 404; fallback alt text tetap tampil (`TC-NF-UI-004`).

---

## 7. Sinkronisasi Excel

Sheet `SIT - Aplikasi Karyawan` memuat 59 TC. `Summary Dashboard` memakai formula `COUNTIF` terhadap kolom Status. Perubahan kode terbaru (assertion dinamis, project runner) tidak mengubah ID/nomor test case, sehingga pemetaan ke Excel tetap valid. Detail pemetaan tag ada di `docs/tc-tag-map.md`.
