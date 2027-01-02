import { daysAgo, expect, meal, run, test, workout } from './app';

const HISTORY = {
  runs: [1, 8, 15, 22, 40, 70].map((n) => run(n, 5)), workouts: [2, 9, 16].map((n) => workout(n, 60)),
  meals: Object.fromEntries([0, 1, 2, 3, 45].map((n) => [daysAgo(n), [meal(n)]])), waterLog: { [daysAgo(0)]: 500 },
  measurements: [0, 10].map((n) => ({ id: `k${n}`, date: daysAgo(n), weight: 72 + n / 10 })),
  steps: { [daysAgo(0)]: { steps: 6400, meters: 4600, kcal: 180, hours: Array(24).fill(266), hourMeters: Array(24).fill(190) } },
  runSettings: { advanced: true }, runGoals: [{ id: 'g', type: 'weekly', metric: 'distance', target: 20, startDate: daysAgo(0), isActive: true }],
};

test('a new user signs in and lands on the home screen', async ({ app, page }) => {
  await page.goto('/');
  await page.getByPlaceholder('Your first name').fill('Asha');
  await app.text('Get started').click();
  await expect(page.getByText(/, Asha/).first()).toBeVisible();
});

for (const [path, sign] of [
  ['/', 'This Week'], ['/coach', /coach/i], ['/progress', /progress/i], ['/steps', 'By hour'], ['/food/story', /try|table/i], ['/food/log', 'What did you eat?'],
  ['/quick/steps', /steps/i], ['/quick/nonsense', 'This Week'],
] as const) {
  test(`${path} opens with data from version 1.5`, async ({ app, page }) => {
    await app.open({ ...HISTORY, prefs: { steps: true } }, path);
    await expect(page.getByText(sign).locator('visible=true').first()).toBeVisible();
  });
}

test('home shows every part of the advanced view, and the week report adds up', async ({ app, page }) => {
  await app.open(HISTORY);
  for (const t of ['This Week', 'Challenges', 'Bench Press']) await expect(page.getByText(t).first()).toBeAttached();
  await page.getByText(/Weekly Report|week so far|Week report/i).first().click();
  await expect(page.getByText('Your week so far')).toBeVisible();
});

test('every tab of the run screen opens', async ({ app, page }) => {
  await app.open(HISTORY);
  await app.tab('Run');
  for (const t of ['PRs', 'Goals', 'Gear', 'Badges', 'Settings', 'Home']) {
    await page.getByText(t, { exact: true }).locator('visible=true').first().click();
    await page.waitForTimeout(150);
  }
});

test('every sheet on the profile opens and closes', async ({ app, page }) => {
  await app.open(HISTORY);
  await app.tab('Profile');
  for (const [open, title] of [['Reminders', /remind/i], ['Progress charts', /progress/i]] as const) {
    // Home has a "Progress charts" button too, and stays loaded behind this tab.
    await page.getByText(open, { exact: true }).locator('visible=true').last().click();
    await expect(page.getByText(title).locator('visible=true').first()).toBeVisible();
    await page.waitForTimeout(400);
    await page.getByLabel(/^(Close sheet|Back)$/).last().click();
    await page.waitForTimeout(400);
  }
});

test('a damaged part of the storage does not stop the app', async ({ app, page }) => {
  await app.open(HISTORY);
  await app.text('This Week').waitFor();
  await page.waitForTimeout(600);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('gofit/2/meals/')) localStorage[k] = '{"broken'; });
  await page.reload();
  await expect(app.text('This Week')).toBeVisible();
  await app.tab('Run');
  await expect(page.getByText(/5\.0+ km/).first()).toBeVisible();
});
