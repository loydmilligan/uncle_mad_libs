import { test, expect } from '@playwright/test';

test('home page loads', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Uncle Mad Libs/i);
  await expect(page.getByRole('heading', { name: 'Uncle Mad Libs' })).toBeVisible();
});
