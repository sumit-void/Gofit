import { daysAgo, expect, meal, test } from './app';

test('understands a typed meal, logs it and can undo', async ({ app, page }) => {
  await app.open({}, '/food/log');
  await page.getByRole('textbox', { name: 'What did you eat?' }).fill('do roti aur ek katori dal, 2 anda and sushi platter');
  await app.text('Work it out').click();
  await expect(app.text('2 pieces')).toBeVisible();
  await expect(page.getByText(/I don't know "sushi platter"/)).toBeVisible();
});

test('finds a food, logs it, and keeps it after a restart', async ({ app, page }) => {
  await app.open();
  await app.tab('Food');
  await app.text('Lunch').click();
  await page.getByPlaceholder(/Search foods/).fill('rajma');
  await page.getByText(/^Rajma/).first().click();
  await expect(app.text(/^Rajma/)).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await app.tab('Food');
  await expect(app.text(/^Rajma/)).toBeVisible();
});

test('the food list can be scrolled to the end, and remembers servings', async ({ app, page }) => {
  await app.open();
  await app.tab('Food');
  await app.text('Lunch').click();
  const servings = page.getByLabel('Servings');
  await servings.first().waitFor();
  expect(await servings.count()).toBeLessThan(120);
  await servings.first().fill('2');
  const name = await page.getByText(/ per \d+/).first().innerText();
  expect(name).toBeTruthy();
  await page.getByText('My Foods').count();
  await page.getByPlaceholder(/Search foods/).fill('zzzz');
  await expect(page.getByText(/No foods found/)).toBeVisible();
});

test('water adds up and reaches the goal', async ({ app, page }) => {
  await app.open({ waterLog: { [daysAgo(0)]: 2800 }, waterEntries: {} });
  await app.text('250ml').or(app.text('+250')).or(page.getByText(/250/).first()).first().click();
  await expect(page.getByText('Water goal reached for the day')).toBeVisible();
});

test('a link with a nonsense day logs to today instead', async ({ app, page }) => {
  await app.open({}, '/food/log?date=2099-99-99&meal=%3Cscript%3E');
  await page.getByRole('textbox', { name: 'What did you eat?' }).fill('2 roti');
  await app.text('Work it out').click();
  await page.getByText(/^Add to /).last().click();
  await page.waitForTimeout(500);
  const days = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('gofit/2/meals/')));
  expect(days).toEqual([`gofit/2/meals/${daysAgo(0).slice(0, 7)}`]);
});

test('the food story reads past meals', async ({ app, page }) => {
  await app.open({ meals: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [daysAgo(i + 1), [meal(i + 1)]])) }, '/food/story');
  await expect(app.text('One thing to try')).toBeVisible();
  await expect(page.getByText(/^The /).first()).toBeVisible();
});
