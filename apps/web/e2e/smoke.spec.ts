import { expect, test } from '@playwright/test';

test('shows Today and keeps a quick-logged entry across a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Next checkpoint' })).toBeVisible();

  const text = `messaged a recruiter ${Date.now()}`;
  await page.getByRole('button', { name: 'Quick log' }).click();
  const dialog = page.getByRole('dialog', { name: 'Quick log' });
  await dialog.getByRole('button', { name: 'Networking' }).click();
  await dialog.getByLabel('What happened').fill(text);
  await dialog.getByRole('button', { name: 'Log it' }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  const entries = page.locator('section', { has: page.getByRole('heading', { name: "Today's entries" }) });
  await expect(entries.getByText(text)).toBeVisible();
});
