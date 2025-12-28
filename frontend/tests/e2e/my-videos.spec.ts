import { test, expect } from '@playwright/test';

const mockVideos = [
  {
    id: 'video-1',
    wordSubmissionId: 'submission-1',
    status: 'completed',
    cdnUrl: 'https://cdn.example.com/video.mp4',
    durationSeconds: 12,
    createdAt: '2025-12-22T10:00:00Z',
  },
];

test('my videos page shows video list', async ({ page }) => {
  await page.route('**/api/v1/libbers/videos**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        videos: mockVideos,
        items: mockVideos,
        total: mockVideos.length,
      }),
    });
  });

  await page.goto('/libber/my-videos');

  await expect(page.locator('p', { hasText: 'My Videos' }).first()).toBeVisible();
  await expect(page.locator('video').first()).toBeVisible();
  await expect(page.locator('.chakra-badge', { hasText: 'completed' }).first()).toBeVisible();
});
