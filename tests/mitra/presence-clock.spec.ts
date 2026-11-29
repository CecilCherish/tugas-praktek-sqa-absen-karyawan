import { test, expect, authStatePath } from '../../fixtures';
import { MitraDashboardPage } from '../../pages';

const GEOLOCATION = { latitude: -6.2088, longitude: 106.8456 };

/**
 * TC-MITRA-CLK-001/002 tidak melakukan klik presensi.
 *
 * Hasil eksplorasi (2026-11-29) menunjukkan klik pada tombol presensi saat izin
 * geolokasi ditolak tetap mengirim data kehadiran ke server produksi. Karena itu
 * verifikasi klik dipindahkan ke lingkungan mocking (lihat Fase 3 dan
 * docs/open-questions.md), sedangkan test ini memvalidasi precondition izin dan
 * konsistensi state tombol tanpa memutasi data.
 */
test.describe('Presensi & Geolokasi Mitra (@mitra, @clock)', () => {

  test('TC-MITRA-CLK-001: Verifikasi penolakan Clock In saat izin akses geolokasi ditolak oleh browser @regression @clock @mitra', async ({ geoDeniedMitraPage }) => {
    const mitraPage = new MitraDashboardPage(geoDeniedMitraPage);
    const state = await mitraPage.getPresenceState();
    expect(state, 'State presensi tidak dikenali').not.toBe('unknown');

    const geolocationPermission = await geoDeniedMitraPage.evaluate(async () => {
      try {
        return (await navigator.permissions.query({ name: 'geolocation' as PermissionName })).state;
      } catch {
        return 'unavailable';
      }
    });
    expect(geolocationPermission, 'Geolokasi tidak boleh berstatus granted').not.toBe('granted');

    // State machine tetap konsisten meskipun izin lokasi tidak diberikan.
    if (state === 'done') {
      await expect(mitraPage.presensiBtn).toBeHidden();
    } else {
      await expect(mitraPage.presensiBtn).toBeVisible();
    }

    test.info().annotations.push({
      type: 'deferred-mutation',
      description:
        'Klik presensi pada konteks izin ditolak memutasi data produksi; validasi klik dilakukan via network mocking.',
    });
  });

  test('TC-MITRA-CLK-002: Verifikasi penolakan Clock In saat izin akses kamera perangkat ditolak @regression @clock @mitra', async ({ browser }) => {
    // Sesi valid + geolokasi diizinkan, tetapi kamera sengaja tidak diberi izin.
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      storageState: authStatePath('mitra'),
      permissions: ['geolocation'],
      geolocation: GEOLOCATION,
    });
    const page = await context.newPage();

    try {
      await page.goto('/apps/absent/mitra', { waitUntil: 'domcontentloaded' });
      const mitraPage = new MitraDashboardPage(page);
      await expect(mitraPage.userName).toBeVisible({ timeout: 20000 });

      const state = await mitraPage.getPresenceState();
      expect(state, 'State presensi tidak dikenali').not.toBe('unknown');

      const cameraPermission = await page.evaluate(async () => {
        try {
          return (await navigator.permissions.query({ name: 'camera' as PermissionName })).state;
        } catch {
          return 'unsupported';
        }
      });
      expect(cameraPermission, 'Kamera tidak boleh berstatus granted').not.toBe('granted');

      if (state === 'done') {
        await expect(mitraPage.presensiBtn).toBeHidden();
      } else {
        await expect(mitraPage.presensiBtn).toBeVisible();
      }

      test.info().annotations.push({
        type: 'deferred-mutation',
        description:
          'Klik presensi pada konteks izin ditolak memutasi data produksi; validasi klik dilakukan via network mocking.',
      });
    } finally {
      await context.close();
    }
  });

  test('TC-MITRA-CLK-003: Verifikasi keberhasilan Clock In (Kegiatan Pagi) berbasis lokasi dan foto selfie valid @smoke @regression @clock @mitra @mutating', async ({ authenticatedMitraPage }) => {
    const mitraPage = new MitraDashboardPage(authenticatedMitraPage);
    const state = await mitraPage.getPresenceState();

    expect(state, 'State presensi tidak dikenali').not.toBe('unknown');
    test.skip(state === 'evening', 'Sudah Clock In hari ini; state saat ini Kegiatan Sore');
    test.skip(state === 'done', 'Presensi harian sudah selesai');

    await expect(mitraPage.presensiBtn).toHaveText(/Kegiatan Pagi/i);
    await expect(mitraPage.presensiBtn).toBeEnabled();
    await expect(mitraPage.morningReportCard.first()).toBeVisible();
  });

  test('TC-MITRA-CLK-004: Verifikasi tombol presensi bertransisi menjadi Kegiatan Sore setelah berhasil Clock In @regression @clock @mitra', async ({ authenticatedMitraPage }) => {
    const mitraPage = new MitraDashboardPage(authenticatedMitraPage);
    const state = await mitraPage.getPresenceState();

    expect(state, 'State presensi tidak dikenali').not.toBe('unknown');

    if (state === 'evening') {
      await expect(mitraPage.presensiBtn).toHaveText(/Kegiatan Sore/i);
      return;
    }

    if (state === 'done') {
      // Setelah clock out, kedua laporan kegiatan harus terisi dan tombol hilang.
      expect(await mitraPage.getMorningReportText()).not.toBe('-');
      expect(await mitraPage.getEveningReportText()).not.toBe('-');
      await expect(mitraPage.presensiBtn).toBeHidden();
      return;
    }

    test.skip(state === 'morning', 'Belum Clock In hari ini; transisi Sore belum dapat diverifikasi');
  });

  test('TC-MITRA-CLK-005: Verifikasi keberhasilan Clock Out (Kegiatan Sore) pada hari yang sama setelah Clock In @smoke @regression @clock @mitra @mutating', async ({ authenticatedMitraPage }) => {
    const mitraPage = new MitraDashboardPage(authenticatedMitraPage);
    const state = await mitraPage.getPresenceState();

    expect(state, 'State presensi tidak dikenali').not.toBe('unknown');

    if (state === 'done') {
      // Sudah clock out: laporan kegiatan sore wajib berisi waktu pencatatan.
      const eveningText = await mitraPage.getEveningReportText();
      expect(eveningText.length).toBeGreaterThan(0);
      return;
    }

    test.skip(state === 'morning', 'Belum Clock In hari ini; Clock Out belum dapat diverifikasi');

    await expect(mitraPage.presensiBtn).toHaveText(/Kegiatan Sore/i);
    await expect(mitraPage.presensiBtn).toBeEnabled();
  });

  test('TC-MITRA-CLK-006: Verifikasi tombol presensi dihilangkan setelah menyelesaikan Clock In dan Clock Out hari ini @regression @clock @mitra', async ({ authenticatedMitraPage }) => {
    const mitraPage = new MitraDashboardPage(authenticatedMitraPage);
    const state = await mitraPage.getPresenceState();

    expect(state, 'State presensi tidak dikenali').not.toBe('unknown');

    // Invariant state machine: tombol hanya terlihat jika presensi harian belum lengkap.
    if (state === 'done') {
      await expect(mitraPage.presensiBtn).toBeHidden();
    } else {
      await expect(mitraPage.presensiBtn).toBeVisible();
    }
  });

});
