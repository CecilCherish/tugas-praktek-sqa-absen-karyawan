# Panduan & Rencana Perbaikan (Enhancement) Test Automation

Dokumen ini awalnya berisi analisis flakiness. Per **2026-11-29**, sebagian besar item sudah diimplementasikan dan diverifikasi. Bagian bawah mencatat sisa pekerjaan.

---

## 1. Status Ringkas

| Prioritas | Item | Status |
|---|---|---|
| P0 | `storageState` (login 1x/run) | ✅ Selesai |
| P0 | Race trace `ENOENT` | ✅ Selesai (`trace: 'on-first-retry'`) |
| P0 | Assertion data live hardcoded | ✅ Selesai (DSH-002 & DSH-006 dinamis) |
| P1 | Pisahkan project non-mutating & mutating | ✅ Selesai (6 project) |
| P1 | Ganti `waitForTimeout` | ✅ Selesai (0 di `tests/`) |
| P1 | Script `test:visual` & script lain | ✅ Selesai |
| P1 | False positive test Mitra | ✅ Selesai (state eksplisit + skip beralasan) |
| P2 | Mocking state presensi Mitra | ⏳ Belum (Task 5.7) |
| — | CI GitHub Actions | ⏳ Opsional |

Hasil verifikasi: **59 passed (57 TC non-mutating + 2 setup), 0 failed, 0 flaky** pada dua run `--retries=0` (53.5s dan 52.4s), `tsc --noEmit` bersih.

---

## 2. Yang Sudah Diimplementasikan

### 2.1 `storageState`
- `tests/setup/auth.setup.ts` login PKWT & Mitra sekali, menunggu `POST /api/login` 200 sebelum navigasi, lalu menulis `playwright/.auth/*.json`.
- Fixture `authenticatedPkwtPage` / `authenticatedMitraPage` / `geoDeniedMitraPage` membuat context dari state tersebut.
- `playwright/.auth/` masuk `.gitignore`.
- Jika state tidak ada → error jelas, bukan login ulang diam-diam.

### 2.2 Project Playwright
- `setup`, `auth`, `pkwt`, `mitra`, `visual`, `mutating`.
- `mitra` memakai `grepInvert: /@mutating/`; `mutating` memakai `grep` + `workers: 1` + `fullyParallel: false`.
- `npm test`, smoke, dan regression tidak menjalankan mutating.

### 2.3 Wait & assertion
- 9 `waitForTimeout` dihapus (security, dashboard, presence-clock, visual).
- `expect.poll` digunakan untuk metrik, scroll, dan kondisi DOM.
- `getMetricValue()` melempar error jika ikon tidak ditemukan; `waitForMetrics()` menunggu render.
- `TC-PKWT-DSH-002`: validasi integer 0..31 setelah filter Oktober.
- `TC-PKWT-DSH-006`: total hari kehadiran ≤ jumlah hari bulan berjalan.

### 2.4 Test Mitra
- `MitraDashboardPage.getPresenceState()` → `morning`/`evening`/`done`/`unknown`.
- Precondition tidak terpenuhi → `test.skip` dengan alasan; `unknown` → gagal.
- `TC-MITRA-CLK-001/002` tidak mengklik tombol karena klik memutasi data produksi (lihat §3).

---

## 3. Temuan Baru Saat Eksekusi (2026-11-29)

1. **Klik presensi saat izin ditolak tetap menulis data**
   - Context tanpa izin geolokasi (`permissions: []`) tetap mencatat Clock In (jam 11:11) dan menambah jumlah kegiatan.
   - Dampak: CLK-001/002 tidak bisa memvalidasi klik secara non-destruktif di produksi.
   - Mitigasi sementara: verifikasi status izin + state tombol tanpa klik; validasi klik menunggu mocking (P2).
2. **Kartu metrik belum ter-render saat dibaca**
   - `page.evaluate` yang melempar error membuat `expect.poll` langsung gagal (tidak retry).
   - Mitigasi: `waitForMetrics()` sebelum membaca.
3. **Navigasi Cuti seolah lambat**
   - Terukur ~20–22 detik karena menunggu event `load` yang tertahan resource eksternal (halaman memuat 170 data request).
   - Mitigasi: `goto` memakai `domcontentloaded`, timeout 60 detik, dan `clickMenuAndWait()` mengulang klik. Setelah perbaikan NAV-005 ~2 detik.
4. **Menu berbasis handler Next.js membutuhkan hydration**
   - Menu dirender sebagai `<a>` tanpa `href` + handler Next.js; klik sangat awal dapat tidak bereaksi.
   - Mitigasi: `clickMenuAndWait()` menunggu metrik ter-render, mengulang klik, dan menunggu URL target.
5. **Nama env var dokumentasi lama salah**
   - `EMAIL_PKWT` vs kode `PKWT_EMAIL`; sudah diseragamkan.

---

## 4. Sisa Pekerjaan

### P2 — Network Mocking State Presensi Mitra
Tujuan: `TC-MITRA-CLK-001` s/d `006` deterministik tanpa memutasi data dan tanpa bergantung jam/akun.

Langkah:
1. Rekam HAR `/apps/absent/mitra` untuk endpoint state presensi.
2. Helper `mockMitraPresenceState(page, 'morning' | 'evening' | 'done')`.
3. Jalankan CLK-001/002 dengan klik + route stub sehingga dapat memverifikasi pesan penolakan tanpa menulis data.
4. Sediakan flag `LIVE_MITRA=1` untuk tetap bisa menjalankan integrasi nyata.

### P2 — Isolasi Data Akun
- Sediakan akun uji khusus per skenario mutating dan mekanisme reset harian.
- Dokumentasikan kuota 1× Clock In / 1× Clock Out per hari (Q7).

### Opsional — CI
- GitHub Actions: `npm ci` → `playwright install --with-deps chromium` → project non-mutating.
- Secret: `PKWT_EMAIL`, `PKWT_PASSWORD`, `MITRA_EMAIL`, `MITRA_PASSWORD`, `BASE_URL`.
- Jangan jalankan project `mutating` otomatis.

---

## 5. Panduan Eksekusi Stabil

```bash
# Verifikasi anti-flaky (disarankan sebelum commit)
npx playwright test --project=auth --project=pkwt --project=mitra --project=visual --retries=0

# Modul
npm run test:smoke
npm run test:auth
npm run test:pkwt
npm run test:mitra
npm run test:visual

# Hanya bila akun Mitra masih punya slot presensi hari ini
npm run test:mutating
```

Catatan: durasi wajar saat ini ±6 menit untuk 57 TC non-mutating pada server live. Jika sesi kedaluwarsa, jalankan `npx playwright test --project=setup`.
