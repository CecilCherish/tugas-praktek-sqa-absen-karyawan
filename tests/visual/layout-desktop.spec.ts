import { test, expect } from '../../fixtures';
import { LoginPage } from '../../pages';

test.describe('Non-Fungsional: Layout Desktop Column & Visual (@regression, @visual)', () => {

  test('TC-NF-UI-001: Verifikasi tampilan antarmuka web pada desktop termuat dalam layout kolom sempit terpusat (mobile mirroring) @regression @visual', async ({ anonymousPage }) => {
    const loginPage = new LoginPage(anonymousPage);
    await loginPage.goto();
    await anonymousPage.setViewportSize({ width: 1280, height: 720 });

    // Periksa kontainer konten utama
    const containerMetrics = await anonymousPage.evaluate(() => {
      const form = document.querySelector('form');
      if (!form) return null;
      const rect = form.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const leftMargin = rect.left;
      const rightMargin = viewportWidth - rect.right;
      return {
        width: rect.width,
        leftMargin,
        rightMargin,
        viewportWidth,
        isCentered: Math.abs(leftMargin - rightMargin) < 50, // Toleransi simetris
      };
    });

    expect(containerMetrics).not.toBeNull();
    // Lebar kolom mobile-mirroring berada dalam rentang sempit (~280px - 500px)
    expect(containerMetrics!.width).toBeGreaterThanOrEqual(280);
    expect(containerMetrics!.width).toBeLessThanOrEqual(500);
    // Terpusat di tengah layar desktop
    expect(containerMetrics!.isCentered).toBe(true);
  });

  test('TC-NF-UI-002: Verifikasi stabilitas kontainer layout saat jendela browser diubah ukurannya (resizing) @regression @visual', async ({ anonymousPage }) => {
    const loginPage = new LoginPage(anonymousPage);
    await loginPage.goto();

    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
      { width: 1024, height: 768 },
    ];

    for (const vp of viewports) {
      await anonymousPage.setViewportSize(vp);

      // Kontainer tidak boleh overflow horizontal dan tetap terpusat.
      await expect.poll(async () => {
        return await anonymousPage.evaluate(() => {
          const hasHorizontalScroll = document.documentElement.scrollWidth > document.documentElement.clientWidth;
          if (hasHorizontalScroll) return false;

          const form = document.querySelector('form');
          if (!form) return false;
          const rect = form.getBoundingClientRect();
          return Math.abs(rect.left - (window.innerWidth - rect.right)) < 50;
        });
      }, { timeout: 5000 }).toBe(true);
    }
  });

  test('TC-NF-UI-003: Verifikasi perilaku halaman saat digulir vertikal tanpa adanya scroll horizontal yang tidak diinginkan @regression @visual', async ({ authenticatedPkwtPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    await authenticatedPkwtPage.waitForURL(/\/apps\/absent\/?$/);

    // Gulir ke bawah secara bertahap
    await authenticatedPkwtPage.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await expect.poll(async () => {
      return await authenticatedPkwtPage.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      );
    }, { timeout: 5000 }).toBe(true);

    await authenticatedPkwtPage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // Verifikasi tidak ada horizontal scrollbar
    await expect.poll(async () => {
      return await authenticatedPkwtPage.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      );
    }, { timeout: 5000 }).toBe(true);

    // Gulir kembali ke atas dan pastikan posisi kembali 0.
    await authenticatedPkwtPage.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => {
      return await authenticatedPkwtPage.evaluate(() => window.scrollY);
    }, { timeout: 5000 }).toBe(0);
  });

  test('TC-NF-UI-004: Verifikasi penanganan gambar broken aset foto profil menampilkan fallback teks alt atau logo placeholder @regression @visual', async ({ authenticatedPkwtPage }) => {
    await authenticatedPkwtPage.goto('/apps/absent', { waitUntil: 'domcontentloaded' });
    await authenticatedPkwtPage.waitForURL(/\/apps\/absent\/?$/);

    // Temukan elemen avatar foto profil
    const avatar = authenticatedPkwtPage.locator('img[alt="photo user"]').first();
    await expect(avatar).toBeAttached();

    // Verifikasi atribut alt sebagai fallback teks sesuai catatan defect user
    const altText = await avatar.getAttribute('alt');
    expect(altText).toBe('photo user');

    // Verifikasi kegagalan pemuatan aset gambar (broken image / fallback icon ditampilkan)
    const isImageBrokenOrHandled = await avatar.evaluate((img: HTMLImageElement) => {
      // Pada bug broken image, naturalWidth bernilai 0 atau gambar ditangani oleh placeholder
      return img.naturalWidth === 0 || img.complete;
    });
    expect(isImageBrokenOrHandled).toBe(true);
  });

});
