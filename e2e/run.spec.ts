import { expect, test } from './app';

const VEHICLE = "Looks like you're in a vehicle";

test('records a run, saves it and shows it on the home screen', async ({ app, page }) => {
  await app.open();
  await app.startRun();
  await app.clock(20);
  await expect.poll(() => app.km(), { timeout: 30_000 }).toBeGreaterThan(1.05);
  await app.finishRun();
  await page.getByText('Save activity').last().click();
  await app.text('Done').waitFor();
  await expect(app.text('GPX')).toBeVisible();
  await app.text('Done').click();
  await app.tab('Home');
  await expect(app.text('Latest Run').or(page.getByText(/^1\.\d+/).first()).first()).toBeVisible();
  await page.waitForTimeout(400);
  await page.reload();
  await app.tab('Run');
  await expect(page.getByText(/1\.\d+ km/).first()).toBeVisible();
});

test('leaves a vehicle ride out, and can count it after all', async ({ app, page }) => {
  await app.open();
  await app.startRun();
  await app.clock(10);
  await page.waitForTimeout(9000);
  const before = await app.km();
  await app.moveAt(7.8);
  await app.text(VEHICLE).waitFor({ timeout: 20_000 });
  const held = await app.km();
  expect(held).toBeLessThan(before + 0.12);
  await app.moveAt(3);
  await page.getByText(VEHICLE).waitFor({ state: 'detached', timeout: 20_000 });
  await expect.poll(() => app.km()).toBeGreaterThan(held + 0.05);
  await app.finishRun();
  const without = await app.km();
  await app.text('That was me, count it').click();
  await expect.poll(() => app.km()).toBeGreaterThan(without + 0.1);
});

test('a run survives the app being closed', async ({ app, page }) => {
  await app.open();
  await app.startRun();
  await app.clock(20);
  await expect.poll(() => app.km(), { timeout: 20_000 }).toBeGreaterThan(0.6);
  await app.clock(1);
  await page.reload();
  await app.tab('Run');
  await page.getByLabel('Resume').waitFor();
  expect(await app.km()).toBeGreaterThan(0.2);
});

test('guided intervals call out the changes', async ({ app, page }) => {
  await app.open();
  await app.tab('Run');
  await app.text('Guided intervals').click();
  await app.text('Run and walk').click();
  await app.text('Pause run').waitFor();
  await expect(app.text('Warm up')).toBeVisible();
  await app.clock(40);
  await expect.poll(() => page.evaluate(() => (window as any).__buzz.length), { timeout: 30_000 }).toBeGreaterThan(3);
});
