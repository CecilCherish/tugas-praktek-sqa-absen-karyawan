import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class PkwtDashboardPage extends BasePage {
  readonly greetingText: Locator;
  readonly subGreetingText: Locator;
  readonly profileAvatar: Locator;
  readonly presenceSectionTitle: Locator;
  readonly monthPickerBtn: Locator;
  readonly yearPickerBtn: Locator;
  readonly historySectionTitle: Locator;
  readonly seeAllHistoryLink: Locator;
  readonly absenMasukBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.greetingText = page.locator('p:has-text("Hai,")');
    this.subGreetingText = page.locator('p:has-text("Have a nice day !")');
    this.profileAvatar = page.locator('img[alt="photo user"]');
    this.presenceSectionTitle = page.getByText('Kehadiranmu');
    // Month and Year selector buttons in Kehadiranmu header
    this.monthPickerBtn = page.locator('button').filter({
      hasText: /^(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|January|February|March|April|May|June|July|August|September|October|November|December)$/i,
    });
    this.yearPickerBtn = page.locator('button').filter({ hasText: /^\d{4}$/ });
    this.historySectionTitle = page.getByText('History Absensi');
    this.seeAllHistoryLink = page.getByText('Selengkapnya');
    this.absenMasukBtn = page.getByRole('button', { name: 'Absen Masuk' });
  }

  async goto() {
    await super.goto('/apps/absent');
    await this.greetingText.waitFor({ state: 'visible', timeout: 15000 });
  }

  async getGreetingName(): Promise<string> {
    const fullText = (await this.greetingText.textContent()) || '';
    return fullText.replace(/^Hai,\s*/, '').trim();
  }

  async getMetricValue(metricName: 'WFO' | 'Cuti' | 'Sakit' | 'WFH' | 'Lembur' | 'Terlambat' | 'Pulang Cepat'): Promise<number> {
    const iconMap: Record<string, string> = {
      'WFO': 'wfo',
      'Cuti': 'leave',
      'Sakit': 'sick',
      'WFH': 'wfh',
      'Lembur': 'overtime',
      'Terlambat': 'late',
      'Pulang Cepat': 'early_leave',
    };
    const icon = iconMap[metricName];
    return await this.page.evaluate((iconName) => {
      const img = document.querySelector(`img[alt="${iconName}"]`);
      if (!img) {
        throw new Error(`Ikon metrik "${iconName}" tidak ditemukan pada dashboard`);
      }
      let curr: HTMLElement | null = img as HTMLElement;
      while (curr && curr !== document.body) {
        if (curr.innerText && curr.innerText.trim().length > 0) {
          const match = curr.innerText.match(/\b\d+\b/);
          if (match) return parseInt(match[0], 10);
        }
        curr = curr.parentElement;
      }
      throw new Error(`Nilai metrik "${iconName}" tidak ditemukan pada dashboard`);
    }, icon);
  }

  async getAllMetricValues(): Promise<Record<'WFO' | 'Cuti' | 'Sakit' | 'WFH' | 'Lembur' | 'Terlambat' | 'Pulang Cepat', number>> {
    await this.waitForMetrics();
    const metrics: ('WFO' | 'Cuti' | 'Sakit' | 'WFH' | 'Lembur' | 'Terlambat' | 'Pulang Cepat')[] = [
      'WFO', 'Cuti', 'Sakit', 'WFH', 'Lembur', 'Terlambat', 'Pulang Cepat',
    ];
    const result = {} as Record<typeof metrics[number], number>;
    for (const metric of metrics) {
      result[metric] = await this.getMetricValue(metric);
    }
    return result;
  }

  /** Menunggu ketujuh ikon kartu metrik terpasang di DOM sebelum dibaca. */
  async waitForMetrics(timeout: number = 20000): Promise<void> {
    const icons = ['wfo', 'leave', 'sick', 'wfh', 'overtime', 'late', 'early_leave'];
    for (const icon of icons) {
      await this.page.locator(`img[alt="${icon}"]`).first().waitFor({ state: 'attached', timeout });
    }
  }

  async openMonthPicker() {
    await this.monthPickerBtn.first().click();
  }

  async selectMonth(monthAbbr: string) {
    await this.openMonthPicker();
    const monthOption = this.page.locator(`button:has-text("${monthAbbr}")`).first();
    await monthOption.waitFor({ state: 'visible', timeout: 5000 });
    await monthOption.click();
  }

  async openYearPicker() {
    await this.yearPickerBtn.first().click();
  }

  async selectYear(year: string) {
    await this.openYearPicker();
    const yearOption = this.page.locator(`button:has-text("${year}")`).first();
    await yearOption.scrollIntoViewIfNeeded();
    await yearOption.click();
  }

  getMenuButton(menuName: string): Locator {
    return this.page.locator(`img[alt="${menuName}"]`).locator('..');
  }

  async clickMenu(menuName: string) {
    // Kartu metrik hanya muncul setelah data dashboard selesai dimuat; menunggu
    // ikon pertama memastikan React sudah selesai hydrate sehingga handler klik
    // menu sudah terpasang (mencegah klik "hilang" pada server lambat).
    await this.page.locator('img[alt="wfo"]').first()
      .waitFor({ state: 'attached', timeout: 15000 })
      .catch(() => {});
    const menuBtn = this.getMenuButton(menuName);
    await menuBtn.waitFor({ state: 'visible', timeout: 10000 });
    await menuBtn.click();
  }

  /**
   * Klik menu lalu tunggu URL target. Klik diulang bila navigasi tidak terjadi
   * (mis. klik terjadi sebelum hidrasi selesai) atau route sedang lambat.
   */
  async clickMenuAndWait(menuName: string, urlPattern: RegExp, timeout: number = 60000) {
    const menuBtn = this.getMenuButton(menuName);
    await this.page.locator('img[alt="wfo"]').first()
      .waitFor({ state: 'attached', timeout: 15000 })
      .catch(() => {});
    await menuBtn.waitFor({ state: 'visible', timeout: 10000 });

    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (urlPattern.test(this.page.url())) return;

      await menuBtn.click({ timeout: 10000 }).catch(() => {});

      const remaining = deadline - Date.now();
      if (remaining <= 0) break;

      try {
        await this.page.waitForURL(urlPattern, { timeout: Math.min(10000, remaining) });
        return;
      } catch {
        // Navigasi belum terjadi; pastikan menu masih terlihat lalu coba lagi.
        await menuBtn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
      }
    }

    await this.page.waitForURL(urlPattern, { timeout: 5000 });
  }
}
