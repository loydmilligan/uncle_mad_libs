import { test, expect } from '@playwright/test';

const storyId = 'story-123';
const groupId = 'group-123';

const mockStory = {
  id: storyId,
  groupId,
  createdBy: 'user-1',
  title: 'The Brave Fox',
  storyType: 'fairy_tale',
  storyText:
    'Once upon a time a brave fox met a kind owl in a quiet forest and learned courage.',
  storyElements: {
    characters: [
      { name: 'Fara', role: 'main', description: 'A curious fox' },
      { name: 'Olio', role: 'supporting', description: 'A wise owl' },
    ],
    setting: { time: 'evening', place: 'forest', atmosphere: 'cozy' },
    plot: {
      beginning: 'Fara meets Olio in the forest.',
      middle: 'They explore together and learn courage.',
      end: 'They return home with a lesson about friendship.',
    },
    moral: 'Friendship and courage grow together.',
    style: 'whimsical',
    themes: ['friendship', 'courage'],
  },
  status: 'finalized',
  createdAt: '2025-12-22T10:00:00Z',
  updatedAt: '2025-12-22T10:10:00Z',
};

test('madlibize page loads with story preview', async ({ page }) => {
  await page.route('**/api/v1/stories/*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockStory),
    });
  });

  await page.goto(`/uncle-mat/madlibize/${storyId}?groupId=${groupId}`);

  await expect(page.getByText('Madlibize Story', { exact: true })).toBeVisible();
  await expect(page.getByText('The Brave Fox')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Analyze Story with AI' })
  ).toBeVisible();
});
