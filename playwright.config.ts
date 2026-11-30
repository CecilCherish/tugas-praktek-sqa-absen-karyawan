import { defineConfig, devices } from '@playwright/test';
import { config } from './utils/env';

// BASE_URL boleh berupa origin maupun URL login lengkap; baseOrigin menormalkannya.
const BASE_URL = config.baseOrigin;

const desktopChrome = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1280, height: 720 },
};

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 2,
  timeout: 90000,
  expect: {
    timeout: 15000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    actionTimeout: 20000,
    navigationTimeout: 60000,
  },
  projects: [
    // Login sekali per eksekusi, lalu simpan cookie/session ke playwright/.auth/*.json
    {
      name: 'setup',
      testMatch: /tests[\\/]setup[\\/].*\.setup\.ts/,
    },
    // Test publik: tidak memakai sesi tersimpan.
    {
      name: 'auth',
      testMatch: /tests[\\/]auth[\\/].*\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...desktopChrome },
    },
    {
      name: 'pkwt',
      testMatch: /tests[\\/]pkwt[\\/].*\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...desktopChrome },
    },
    // Test Mitra non-mutating; sesi & izin lokasi diatur di fixture.
    {
      name: 'mitra',
      testMatch: /tests[\\/]mitra[\\/].*\.spec\.ts/,
      grepInvert: /@mutating/,
      dependencies: ['setup'],
      use: { ...desktopChrome },
    },
    {
      name: 'visual',
      testMatch: /tests[\\/]visual[\\/].*\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...desktopChrome },
    },
    // Aksi yang mengubah data produksi: selalu serial, 1 worker, tidak ikut smoke/regression.
    {
      name: 'mutating',
      testMatch: /tests[\\/]mitra[\\/].*\.spec\.ts/,
      grep: /@mutating/,
      fullyParallel: false,
      workers: 1,
      dependencies: ['setup'],
      use: { ...desktopChrome },
    },
  ],
});
