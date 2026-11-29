import { test as base, Page, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import {
  LoginPage,
  PkwtDashboardPage,
  MitraDashboardPage,
  ResetPasswordPage,
  RegisterPage,
} from '../pages';

const AUTH_DIR = path.resolve(__dirname, '../playwright/.auth');
const DEFAULT_VIEWPORT = { width: 1280, height: 720 };

/**
 * Mengembalikan path storageState hasil project `setup`.
 * Gagal cepat dengan pesan yang jelas jika file belum dibuat, agar
 * test tidak diam-diam melakukan login ulang atau berjalan tanpa sesi.
 */
export function authStatePath(role: 'pkwt' | 'mitra'): string {
  const file = path.join(AUTH_DIR, `${role}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(
      `storageState "${role}" tidak ditemukan di ${file}. ` +
        'Jalankan dulu: npx playwright test --project=setup',
    );
  }
  return file;
}

// Type definitions for our custom fixtures
type CustomFixtures = {
  loginPage: LoginPage;
  pkwtDashboardPage: PkwtDashboardPage;
  mitraDashboardPage: MitraDashboardPage;
  resetPasswordPage: ResetPasswordPage;
  registerPage: RegisterPage;
  anonymousPage: Page;
  authenticatedPkwtPage: Page;
  authenticatedMitraPage: Page;
  geoDeniedMitraPage: Page;
};

export const test = base.extend<CustomFixtures>({
  anonymousPage: async ({ browser }, use) => {
    // Context bersih tanpa cookie/sesi, dipakai test yang memang menguji halaman publik.
    const context = await browser.newContext({
      viewport: DEFAULT_VIEWPORT,
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  resetPasswordPage: async ({ page }, use) => {
    await use(new ResetPasswordPage(page));
  },

  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },

  authenticatedPkwtPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      viewport: DEFAULT_VIEWPORT,
      storageState: authStatePath('pkwt'),
    });
    const page = await context.newPage();
    await page.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('p:has-text("Hai,")')).toBeVisible({ timeout: 20000 });
    await use(page);
    await context.close();
  },

  authenticatedMitraPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      viewport: DEFAULT_VIEWPORT,
      storageState: authStatePath('mitra'),
      permissions: ['geolocation', 'camera'],
      geolocation: { latitude: -6.2088, longitude: 106.8456 },
    });
    const page = await context.newPage();
    await page.goto('/apps/absent/mitra', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('p:has-text("Hai,")')).toBeVisible({ timeout: 20000 });
    await use(page);
    await context.close();
  },

  geoDeniedMitraPage: async ({ browser }, use) => {
    // Sesi valid, tetapi izin geolokasi & kamera sengaja tidak diberikan.
    const context = await browser.newContext({
      viewport: DEFAULT_VIEWPORT,
      storageState: authStatePath('mitra'),
      permissions: [],
    });
    const page = await context.newPage();
    await page.goto('/apps/absent/mitra', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('p:has-text("Hai,")')).toBeVisible({ timeout: 20000 });
    await use(page);
    await context.close();
  },

  pkwtDashboardPage: async ({ authenticatedPkwtPage }, use) => {
    await use(new PkwtDashboardPage(authenticatedPkwtPage));
  },

  mitraDashboardPage: async ({ authenticatedMitraPage }, use) => {
    await use(new MitraDashboardPage(authenticatedMitraPage));
  },
});

export { expect } from '@playwright/test';
