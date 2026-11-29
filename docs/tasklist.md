# Tasklist Proyek SIT & Automation Web Absensi Hadir

Format status:
- `[ ]` Belum dimulai
- `[~]` Sedang berjalan
- `[x]` Selesai
- `[!]` Terblokir

---

## FASE 1: Fondasi SIT

- [x] **Task 1.0 Preflight Check** `(2026-11-23)`
  - *Catatan*: Tool `browsermcp:browser` aktif dan terhubung. Berhasil membuka `https://magang.dikahadir.com/absen/login`, mengidentifikasi title "HADIR", form input Email & Password, show/hide password, link lupa password, tombol Masuk, dan layout mobile mirroring.
- [x] **Task 1.1 Pembuatan Plan & Tasklist** `(2026-11-23)`
  - *Catatan*: Berhasil membuat `docs/plan.md`, `docs/tasklist.md`, `.env.example`, `.env`, dan `.gitignore`.
- [x] **Task 1.2 Analisis Format File XLSX** `(2026-11-23)`
  - *Catatan*: Selesai menganalisis struktur 13 kolom, header Navy Blue (#1B365D), zebra striping (#F8FAFC), data validation (Test Type, Status, Priority), style badges, dan pola penulisan. Dokumen tercatat di `docs/xlsx-format-analysis.md`. Menunggu konfirmasi user.
- [x] **Task 1.3 Eksplorasi Browser: Halaman Login** `(2026-11-23)`
  - *Catatan*: Validasi form login, show/hide password, navigasi reset password & register, serta alert "Akun tidak ditemukan" telah dieksplorasi dan dicatat di `docs/exploration.md` dan `docs/open-questions.md`.
- [x] **Task 1.4 Eksplorasi Browser: Dashboard PKWT (Read-Only)** `(2026-11-24)`
  - *Catatan*: Dashboard PKWT (/apps/absent), filter bulan/tahun, 7 ringkasan metrik, drawer menu & logout, seluruh 8 menu navigasi (Absensi, Koreksi, Izin, Lembur, Cuti, Sakit, Download Reports, Staff), dan History Absensi telah dieksplorasi secara read-only dan dicatat di `docs/exploration.md`.
- [x] **Task 1.5 Eksplorasi Browser: Dashboard Mitra & Geolokasi (Read-Only)** `(2026-11-24)`
  - *Catatan*: Dashboard Mitra (/apps/absent/mitra), sapaan waktu dinamis (Good Morning/Afternoon/Evening/Night), cross-role URL guard, penanganan error izin geolokasi/kamera, dan state machine tombol Kegiatan Pagi -> Kegiatan Sore telah dieksplorasi secara read-only dan dicatat di `docs/exploration.md`.
- [x] **Task 1.6 Penyusunan Draft Test Case SIT & Tag Mapping (Revisi Selesai)** `(2026-11-24)`
  - *Catatan*: 59 test case baru lengkap dengan boundary test, expected result berbasis aturan bisnis, penghapusan istilah teknis, skenario pengajuan modal & cross-role baru, dan penandaan status verifikasi telah direvisi di `docs/sit-draft.md` dan dipetakan di `docs/tc-tag-map.md`.
- [x] **Task 1.7 Penulisan TC Final ke Sheet XLSX Target** `(2026-11-24)`
  - *Catatan*: Backup dibuat di `docs/_backup/`. Seluruh data lama di sheet `SIT - Aplikasi Karyawan` telah dibersihkan dan diisi 59 TC baru. Verifikasi teknis mengonfirmasi 0 sisa teks lama, dan 3 sheet lainnya (`Summary Dashboard`, `SIT - Dashboard Admin`, `Role & Permission Matrix`) terbukti 100% identik dengan file backup.
- [x] **Task 1.8 Review Mandiri & Finalisasi Open Questions (Fase 1 Wrap-up)** `(2026-11-24)`
  - *Catatan*: Review mandiri selesai. Total 59 test case (40 Positive, 19 Negative; 6 Critical, 17 High, 23 Medium, 13 Low) mencakup 8 modul tanpa duplikasi. Seluruh pertanyaan bisnis (Q1-Q8) dan temuan bug visual telah terdokumentasi rapi di `docs/open-questions.md`. Fase 1 resmi selesai.

---

## FASE 2: Setup Project & POM

- [x] **Task 2.1 Inisialisasi Project Node.js & Playwright TypeScript** `(2026-11-24)`
  - *Catatan*: `package.json`, `tsconfig.json`, dependensi Playwright (`@playwright/test`, `dotenv`, `typescript`, `@types/node`), browser Chromium, dan struktur folder (`pages/`, `fixtures/`, `utils/`, `tests/auth/`, `tests/pkwt/`, `tests/mitra/`, `tests/visual/`) berhasil diinisialisasi.
- [x] **Task 2.2 Konfigurasi Playwright & Lingkungan Desktop Chrome** `(2026-11-24, diperbarui 2026-11-29)`
  - *Catatan*: `playwright.config.ts` memakai `.env` melalui `utils/env.ts` (satu loader), viewport Desktop Chrome 1280x720, timeout 90s, `trace: 'on-first-retry'`, screenshot/video on-failure, dan **6 project** (`setup`, `auth`, `pkwt`, `mitra`, `visual`, `mutating`). `npx tsc --noEmit` dan `npx playwright test --list` berhasil.
- [x] **Task 2.3 Perancangan Base Page & Page Object Model (POM)** `(2026-11-24)`
  - *Catatan*: `BasePage`, `LoginPage`, `PkwtDashboardPage`, `MitraDashboardPage`, `ResetPasswordPage`, `RegisterPage`, dan barrel export `pages/index.ts` berhasil diimplementasikan dan tervalidasi 100% lulus kompilasi TypeScript (`npx tsc --noEmit`).
- [x] **Task 2.4 Setup Fixtures (Authentication & Geolocation Context)** `(2026-11-24)`
  - *Catatan*: Fixture `fixtures/testFixtures.ts` selesai dibuat mencakup Page Object injection, `authenticatedPkwtPage`, `authenticatedMitraPage` (dengan preset geolokasi & camera), serta `geoDeniedMitraPage`. Uji smoke Playwright berhasil dieksekusi dengan status 100% Passed. Fase 2 resmi selesai.

---

## FASE 3: Implementasi Test Automation

- [x] **Task 3.1 Implementasi Test Autentikasi (`@auth`, `@security`)** `(2026-11-24)`
  - *Catatan*: 18 automated test case (TC-AUTH-001 s/d 011 dan TC-SEC-001 s/d 007) selesai diimplementasikan di `tests/auth/auth.spec.ts` dan `tests/auth/security.spec.ts`. Hasil eksekusi Playwright menunjukkan 100% Passed (18/18 lolos dalam 18.6s).
- [x] **Task 3.2 Implementasi Test Navigasi & Form Pengajuan PKWT (`@pkwt`)** `(2026-11-27)`
  - *Catatan*: Selesai diimplementasikan oleh Engineer 2: `tests/pkwt/navigation.spec.ts` (9 TC: TC-PKWT-NAV-001 s/d 009) dan `tests/pkwt/submission-forms.spec.ts` (5 TC: TC-PKWT-FRM-001 s/d 005). (*Catatan*: 6 TC Dashboard PKWT di `tests/pkwt/dashboard.spec.ts` telah diselesaikan oleh Engineer 1).
- [x] **Task 3.3 Implementasi Test Dashboard, Sapaan & Presensi Mitra (`@mitra`, `@clock`, `@mutating`)** `(2026-11-27)`
  - *Catatan*: Selesai diimplementasikan oleh Engineer 2: `tests/mitra/dashboard-greetings.spec.ts` (11 TC: TC-MITRA-DSH-001 s/d 005 & TC-MITRA-BND-001 s/d 006) dan `tests/mitra/presence-clock.spec.ts` (6 TC: TC-MITRA-CLK-001 s/d 006).
- [x] **Task 3.4 Implementasi Test Non-Fungsional Layout Desktop Column (`@regression`, `@visual`)** `(2026-11-24)`
  - *Catatan*: 4 automated test case (TC-NF-UI-001 s/d 004) selesai diimplementasikan di `tests/visual/layout-desktop.spec.ts`. Seluruh 4 test case lolos 100% Passed (10.4s). Diselesaikan oleh Engineer 1.


---

## FASE 4: Eksekusi, Pelaporan & CI/CD

- [x] **Task 4.1 Eksekusi Test Suite Smoke (`@smoke`)** `(2026-11-24)`
  - *Catatan*: 4 skenario inti smoke testing (TC-AUTH-001, TC-AUTH-002, TC-PKWT-DSH-001, TC-MITRA-DSH-001) berhasil dieksekusi via `npm run test:smoke` dengan hasil 100% Passed (4/4 lolos dalam 5.9s).
- [x] **Task 4.2 Eksekusi Test Suite Regression (Full Regression 59 TC)** `(2026-11-27, diverifikasi ulang 2026-11-29)`
  - *Catatan*: Run 2026-11-27 menemukan 1 kegagalan data live (`TC-PKWT-DSH-006`) dan beberapa flaky. Setelah enhancement, dua run 2026-11-29 dengan `--retries=0`: **59 passed (57 TC non-mutating + 2 setup)**, 0 failed, 0 flaky, ~53 detik. 2 TC `@mutating` tidak dijalankan otomatis.
- [x] **Task 4.3 Analisis Laporan HTML & Tracing Playwright** `(2026-11-24, diperbarui 2026-11-29)`
  - *Catatan*: Analisis laporan HTML selesai. Metrik terbaru (59 passed = 57 non-mutating + 2 setup, 0 failed, 0 flaky, ~53 detik, tanpa `waitForTimeout`) didokumentasikan di `docs/execution-report.md` beserta akar masalah 4 kegagalan awal dan perbaikannya.
- [x] **Task 4.4 Finalisasi Dokumentasi Walkthrough & Wrap-up Proyek** `(2026-11-24)`
  - *Catatan*: Dokumentasi teknis komprehensif selesai dibuat di `docs/walkthrough.md`. Dokumen mencakup arsitektur POM, isolasi fixtures, panduan eksekusi CLI, analisis cakupan 59 SIT test case, verifikasi sinkronisasi master Excel (sheet `SIT - Aplikasi Karyawan` dan dynamic formula `Summary Dashboard`), serta dokumentasi temuan defect/anomali. Seluruh 4 fase proyek resmi selesai 100%.

---

## FASE 5: Enhancement Stabilitas & Determinisme (2026-11-29)

- [x] **Task 5.1 Terapkan `storageState` (Login Sekali per Run)**
  - *Catatan*: `tests/setup/auth.setup.ts` login PKWT & Mitra sekali, menyimpan `playwright/.auth/pkwt.json` dan `mitra.json` (gitignored). Fixture membuat context dari state tersebut dan gagal cepat jika state belum ada. Menghapus login UI berulang di ±46 test.
- [x] **Task 5.2 Pisahkan Project Non-Mutating dan Mutating**
  - *Catatan*: 6 project: `setup`, `auth`, `pkwt`, `mitra`, `visual`, `mutating`. `mutating` serial 1 worker dan dikeluarkan dari `npm test`, smoke, dan regression.
- [x] **Task 5.3 Hapus `waitForTimeout` & Perbaiki Assertion Data Live**
  - *Catatan*: 9 `waitForTimeout` dihapus/diganti `expect.poll`/`waitForURL`. `TC-PKWT-DSH-002` dan `006` memakai assertion dinamis; `getMetricValue()` melempar error bila ikon tidak ditemukan; `waitForMetrics()` menunggu render.
- [x] **Task 5.4 Rewrite Test Presensi Mitra agar Tidak False Positive**
  - *Catatan*: `getPresenceState()` (`morning`/`evening`/`done`/`unknown`) dipakai eksplisit; precondition tak terpenuhi di-`skip` beralasan; `unknown` selalu gagal. Ditemukan bahwa klik presensi saat izin ditolak tetap menulis data, sehingga CLK-001/002 dijadikan non-destruktif.
- [x] **Task 5.5 Sinkronisasi Dokumentasi dengan Kode**
  - *Catatan*: README, walkthrough, execution-report, tasklist, tag map, dan collaborator task diperbarui (nama env var, script, URL, struktur, hasil run nyata).
- [x] **Task 5.6 Verifikasi Anti-Flaky**
  - *Catatan*: Dua run berturut-turut dengan `--retries=0`: 59/59 passed (57 TC non-mutating + 2 setup), durasi 53.5s dan 52.4s, 0 failed, 0 flaky. `tsc --noEmit` bersih.
- [ ] **Task 5.7 (Lanjutan) Network Mocking State Presensi Mitra**
  - *Catatan*: Lihat Fase 3 `IMPROVEMENT_PLAN.md`; diperlukan agar CLK-001/002 dapat memvalidasi klik tanpa memutasi data produksi.
