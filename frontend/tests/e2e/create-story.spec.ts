import { test, expect } from '@playwright/test';

test('create story page renders tabs', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('storyCreationWizardSeen', 'true');
  });

  await page.goto('/uncle-mat/create-story');

  await expect(page.getByText('Create a Story', { exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: '1. Chat with AI' })).toBeVisible();
  await expect(page.getByRole('tab', { name: '2. Review Story' })).toBeVisible();
  await expect(page.getByRole('tab', { name: '3. Preview' })).toBeVisible();
});
