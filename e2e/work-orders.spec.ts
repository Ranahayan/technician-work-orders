import { expect, test } from '@playwright/test';

test('happy path: create -> list -> detail -> edit -> list', async ({ page }) => {
  const title = 'E2E install furnace igniter';
  const editedTitle = `${title} (completed)`;

  // Create
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'New work order' }).click();
  await expect(page).toHaveURL(/\/work-orders\/new$/);

  await page.getByLabel('Title').fill(title);
  await page.getByLabel(/Description/).fill('Igniter not sparking on the west furnace.');
  await page.getByLabel('Priority').selectOption('High');
  await page.getByRole('button', { name: 'Create work order' }).click();

  // Redirected to the new detail page
  await expect(page).toHaveURL(/\/work-orders\/[0-9a-f-]{8,}$/);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('Open', { exact: true })).toBeVisible();

  // The list shows the new order
  await page.getByRole('link', { name: 'Back to work orders' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: title })).toBeVisible();

  // Open it from the row, then edit
  await page.getByRole('link', { name: title }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/edit$/);

  await page.getByLabel('Title').fill(editedTitle);
  await page.getByLabel('Status').selectOption('Done');
  await page.getByRole('button', { name: 'Save' }).click();

  // Detail reflects the edit ("Done" is exact so it can't match the delete
  // dialog's "…cannot be undone" text).
  await expect(page.getByRole('heading', { name: editedTitle })).toBeVisible();
  await expect(page.getByText('Done', { exact: true })).toBeVisible();

  // The list reflects the change
  await page.getByRole('link', { name: 'Back to work orders' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: editedTitle })).toBeVisible();
});
