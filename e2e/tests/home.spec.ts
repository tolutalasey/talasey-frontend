import { expect, test } from '@playwright/test';

// The words on the home page are edited in the CMS, so these check its shape, not its copy.
test('home page has one main heading with the hero actions under it', async ({ page }) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveCount(1);
  const hero = page.getByRole('region', { name: (await heading.textContent()) ?? '' });
  await expect(hero.getByRole('link', { name: 'Order free samples' })).toHaveAttribute(
    'href',
    '/samples/',
  );
});

test('home page offers this season’s block', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#season-title')).toHaveCount(1);
});

for (const width of [375, 1440]) {
  test(`hero text keeps clear of the screen edge at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const panel = await page.getByRole('heading', { level: 1 }).locator('..').boundingBox();
    expect(panel?.x).toBeGreaterThanOrEqual(16);
  });
}
