import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { LoginPage } from '../../pages';
import { config } from '../../utils/env';

const AUTH_DIR = path.resolve(__dirname, '../../playwright/.auth');

setup.beforeAll(() => {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
});

function assertCredentials(email: string, password: string, role: string) {
  if (!email || !password) {
    throw new Error(
      `Kredensial ${role} kosong. Lengkapi PKWT_EMAIL/PKWT_PASSWORD atau MITRA_EMAIL/MITRA_PASSWORD di .env`,
    );
  }
}

setup('Menyiapkan sesi login Karyawan PKWT', async ({ page }) => {
  assertCredentials(config.pkwt.email, config.pkwt.password, 'PKWT');

  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // Tunggu POST /api/login selesai agar cookie sesi sudah terpasang sebelum navigasi.
  const loginResponse = page.waitForResponse(
    (response) => response.url().includes('/api/login') && response.status() === 200,
    { timeout: 30000 },
  );
  await loginPage.login(config.pkwt.email, config.pkwt.password);
  await loginResponse;

  await page.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
  await page.waitForURL(/\/apps\/absent\/?$/, { timeout: 30000 });
  await expect(page.locator('p:has-text("Hai,")')).toBeVisible({ timeout: 20000 });

  await page.context().storageState({ path: path.join(AUTH_DIR, 'pkwt.json') });
});

setup('Menyiapkan sesi login Karyawan Mitra', async ({ page }) => {
  assertCredentials(config.mitra.email, config.mitra.password, 'Mitra');

  const loginPage = new LoginPage(page);
  await loginPage.goto();

  // Tunggu POST /api/login selesai agar cookie sesi sudah terpasang sebelum navigasi.
  const loginResponse = page.waitForResponse(
    (response) => response.url().includes('/api/login') && response.status() === 200,
    { timeout: 30000 },
  );
  await loginPage.login(config.mitra.email, config.mitra.password);
  await loginResponse;

  await page.goto('/apps/absent/mitra', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('p:has-text("Hai,")')).toBeVisible({ timeout: 20000 });

  await page.context().storageState({ path: path.join(AUTH_DIR, 'mitra.json') });
});
