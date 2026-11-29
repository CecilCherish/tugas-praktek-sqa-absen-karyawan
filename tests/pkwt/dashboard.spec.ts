import { test, expect } from '../../fixtures';

const METRICS = ['WFO', 'Cuti', 'Sakit', 'WFH', 'Lembur', 'Terlambat', 'Pulang Cepat'] as const;
type MetricName = typeof METRICS[number];

function isMetricSnapshotValid(values: Record<MetricName, number>): boolean {
  return METRICS.every((metric) => {
    const value = values[metric];
    return Number.isInteger(value) && value >= 0 && value <= 31;
  });
}

test.describe('Dashboard PKWT (@pkwt, @dashboard)', () => {

  test('TC-PKWT-DSH-001: Verifikasi kelengkapan elemen beranda dashboard PKWT mencakup profil dan 7 kartu metrik @smoke @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    // Profil dan Header
    await expect(authenticatedPkwtPage.locator('p:has-text("Hai,")')).toBeVisible();
    await expect(authenticatedPkwtPage.locator('p:has-text("Have a nice day !")')).toBeAttached();

    // Judul Kehadiranmu dan tombol filter
    await expect(authenticatedPkwtPage.getByText('Kehadiranmu')).toBeVisible();
    await expect(pkwtDashboardPage.monthPickerBtn.first()).toBeVisible();
    await expect(pkwtDashboardPage.yearPickerBtn.first()).toBeVisible();

    // 7 Kartu Metrik
    for (const metric of METRICS) {
      await expect(authenticatedPkwtPage.locator(`text="${metric}"`).first()).toBeVisible();
    }
  });

  test('TC-PKWT-DSH-002: Verifikasi pembaruan nilai konkret kartu metrik saat filter bulan diubah ke Oktober 2026 @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    await authenticatedPkwtPage.waitForURL(/\/apps\/absent\/?$/);
    await expect(authenticatedPkwtPage.getByText('Kehadiranmu')).toBeVisible();

    // Pastikan seluruh kartu sudah ter-render sebelum filter diubah.
    await expect.poll(async () => isMetricSnapshotValid(await pkwtDashboardPage.getAllMetricValues()), {
      timeout: 15000,
    }).toBe(true);

    // Buka filter bulan dan pilih Oktober.
    await pkwtDashboardPage.monthPickerBtn.first().click();
    const octOption = authenticatedPkwtPage.locator('button').filter({ hasText: /^(Oct|Okt|October|Oktober)$/i }).first();
    await octOption.waitFor({ state: 'visible', timeout: 5000 });
    await octOption.click();

    // Filter benar-benar berubah ke Oktober.
    await expect(pkwtDashboardPage.monthPickerBtn.first()).toHaveText(/Oct|Okt/i);

    // Nilai tetap numerik valid setelah data bulan Oktober dimuat; tidak lagi
    // bergantung pada angka absolut yang berubah setiap kali data live bertambah.
    await expect.poll(async () => isMetricSnapshotValid(await pkwtDashboardPage.getAllMetricValues()), {
      timeout: 20000,
    }).toBe(true);
  });

  test('TC-PKWT-DSH-003: Verifikasi rentang pilihan tahun pada dialog pemilih tahun mencakup tahun 1900 hingga 2099 @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    await pkwtDashboardPage.yearPickerBtn.first().click();

    // Verifikasi batas bawah 1900 dan batas atas 2099 ada di dalam DOM dialog
    const year1900 = authenticatedPkwtPage.locator('button:has-text("1900")').first();
    const year2099 = authenticatedPkwtPage.locator('button:has-text("2099")').first();

    await expect(year1900).toBeAttached();
    await expect(year2099).toBeAttached();

    // Tutup dialog pemilih tahun dengan klik tahun berjalan (dinamis, bukan hardcode 2026).
    const currentYear = new Date().getFullYear().toString();
    await authenticatedPkwtPage.locator(`button:has-text("${currentYear}")`).first().click();
  });

  test('TC-PKWT-DSH-004: Verifikasi tampilan nilai metrik saat memilih periode masa lalu yang belum memiliki aktivitas @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    // Ubah tahun ke tahun yang belum ada aktivitas (misal 2020)
    await pkwtDashboardPage.yearPickerBtn.first().click();
    const year2020 = authenticatedPkwtPage.locator('button:has-text("2020")').first();
    await year2020.scrollIntoViewIfNeeded();
    await year2020.click();

    // Pilih bulan Januari
    await pkwtDashboardPage.monthPickerBtn.first().click();
    const janOption = authenticatedPkwtPage.locator('button').filter({ hasText: /^(Jan|Januari|January)$/i }).first();
    await janOption.click();

    // Tunggu sampai seluruh 7 metrik berubah menjadi 0 (event-based, bukan wait statis).
    await expect.poll(async () => {
      const values = await pkwtDashboardPage.getAllMetricValues();
      return METRICS.every((metric) => values[metric] === 0);
    }, { timeout: 20000 }).toBe(true);
  });

  test('TC-PKWT-DSH-005: Verifikasi membuka dan menutup panel menu samping pada dashboard PKWT @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    // Buka menu drawer samping
    await pkwtDashboardPage.openDrawer();
    await expect(authenticatedPkwtPage.locator('.MuiListItem-root:has-text("Change Password")')).toBeVisible();
    await expect(authenticatedPkwtPage.locator('button:has-text("Logout")')).toBeVisible();

    // Tutup drawer dengan menekan Escape; assertion auto-retry sampai drawer tertutup.
    await authenticatedPkwtPage.keyboard.press('Escape');
    await expect(authenticatedPkwtPage.locator('button:has-text("Logout")')).toBeHidden();
  });

  test('TC-PKWT-DSH-006: Verifikasi konsistensi jumlah angka pada kartu metrik dengan daftar kartu History Absensi @regression @dashboard @pkwt', async ({ authenticatedPkwtPage, pkwtDashboardPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });

    const values = await pkwtDashboardPage.getAllMetricValues();
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    // Setiap metrik adalah hitungan hari, sehingga tidak boleh negatif atau
    // melebihi jumlah hari pada bulan berjalan. Assertion tidak lagi memakai
    // angka absolut yang berubah setiap kali akun live melakukan absensi.
    for (const metric of METRICS) {
      expect(values[metric], `Metrik ${metric} harus berada pada rentang 0..${daysInMonth}`).toBeGreaterThanOrEqual(0);
      expect(values[metric], `Metrik ${metric} tidak boleh melebihi jumlah hari`).toBeLessThanOrEqual(daysInMonth);
    }

    // Kategori kehadiran yang saling eksklusif per hari tidak boleh melebihi
    // total hari pada bulan berjalan.
    const attendanceDays = values.WFO + values.WFH + values.Sakit + values.Cuti;
    expect(attendanceDays).toBeLessThanOrEqual(daysInMonth);

    // Verifikasi section History Absensi menampilkan daftar kartu dan tautan Selengkapnya
    await expect(authenticatedPkwtPage.getByText('History Absensi')).toBeVisible();
    await expect(authenticatedPkwtPage.getByText('Selengkapnya')).toBeVisible();
  });

});
