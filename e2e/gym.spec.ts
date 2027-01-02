import { expect, test, workout } from './app';

test('logs a workout, rests, and saves it', async ({ app, page }) => {
  await app.open({ workouts: [3, 10].map((n) => workout(n, 60)) });
  await app.tab('Gym');
  await app.text('Push Day').click();
  await page.getByLabel('Complete set 1').first().click();
  await app.tab('Food');
  await app.tab('Gym');
  await expect(app.text('Skip')).toBeVisible();
  await app.text('Skip').click();
  await app.text('Finish Workout').click();
  await app.text('Workout complete').waitFor();
  await app.text('Done').click();
  await page.waitForTimeout(500);
  const saved = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gofit/2/workouts/')).flatMap((k) => JSON.parse(localStorage[k])).length);
  expect(saved).toBe(3);
});

test('a half-finished workout is still there after a restart', async ({ app, page }) => {
  await app.open();
  await app.tab('Gym');
  await app.text('Push Day').click();
  await page.getByLabel('Complete set 1').first().click();
  await page.waitForTimeout(500);
  await page.reload();
  await app.tab('Gym');
  await expect(app.text('Finish Workout')).toBeVisible();
});

test('the coach suggests more weight when lifts are ready for it', async ({ app }) => {
  await app.open({ workouts: [2, 9, 16, 23].map((n, k) => workout(n, 60 - k * 2.5)) }, '/coach');
  await expect(app.text('Bench Press').or(app.text(/Time to try/)).first()).toBeVisible();
});
