import { expect, Page, test as base } from '@playwright/test';

/** Takes over the clock, GPS and vibration, so a run of an hour can be tested in seconds. */
function fakePhone() {
  const w = window as any;
  const RealDate = Date;
  let base = RealDate.now();
  let since = base;
  let speed = 1;
  const now = () => Math.floor(base + (RealDate.now() - since) * speed);
  w.__clock = (s: number) => { base = now(); since = RealDate.now(); speed = s; };
  w.Date = class extends RealDate {
    constructor(...a: any[]) { super(...((a.length ? a : [now()]) as [number])); }
    static now() { return now(); }
  };
  w.__buzz = [];
  navigator.vibrate = (p) => { w.__buzz.push(p); return true; };

  w.__mps = 3;
  let metres = 0;
  let last = now();
  const fix = () => {
    const t = now();
    metres += (w.__mps * (t - last)) / 1000;
    last = t;
    const a = metres / 320;
    return { timestamp: t, coords: { latitude: 12.9716 + 0.0032 * Math.sin(a), longitude: 77.5946 + 0.0033 * Math.cos(a * 0.97), altitude: 905 + 8 * Math.sin(a * 2), accuracy: 6, speed: w.__mps } };
  };
  const watches: Record<number, any> = {};
  let id = 0;
  Object.defineProperty(navigator, 'geolocation', { value: {
    getCurrentPosition: (ok: any) => setTimeout(() => ok(fix()), 50),
    watchPosition: (ok: any) => { watches[++id] = setInterval(() => ok(fix()), 40); return id; },
    clearWatch: (i: number) => clearInterval(watches[i]),
  } });
}

export class App {
  constructor(readonly page: Page) {}

  /** Opens the app. `data` is stored first, in the format of version 1.5, so every seeded test also tests the upgrade. */
  async open(data: object = {}, path = '/') {
    await this.page.addInitScript((d) => {
      if (sessionStorage.seeded) return;
      sessionStorage.seeded = '1';
      localStorage.setItem('gofit_data', JSON.stringify(d));
    }, { isLoggedIn: true, authMode: 'guest', profile: PROFILE, ...data });
    await this.page.goto(path);
  }
  text(t: string | RegExp) { return this.page.getByText(t, { exact: true }).locator('visible=true').first(); }
  async tab(name: string) { await this.page.locator('a').filter({ hasText: new RegExp(`${name}$`) }).last().click(); }
  /** Makes time pass faster. 1 is normal. */
  async clock(speed: number) { await this.page.evaluate((s) => (window as any).__clock(s), speed); }
  async moveAt(metresPerSecond: number) { await this.page.evaluate((v) => { (window as any).__mps = v; }, metresPerSecond); }
  async km() { return parseFloat(await this.text(/^\d+\.\d\d$/).innerText()); }

  async startRun() {
    await this.tab('Run');
    await this.text('Start Run').click();
    await this.text('Pause run').waitFor();
  }
  async finishRun() {
    await this.clock(1);
    await this.page.getByLabel('Pause', { exact: true }).click();
    const box = (await this.page.getByLabel('Hold to finish').boundingBox())!;
    await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await this.page.mouse.down();
    await this.page.getByText('How did it feel?').waitFor();
    await this.page.mouse.up();
  }
}

export const PROFILE = { name: 'Sam', calorieTarget: 2200, proteinTarget: 120, carbTarget: 250, fatTarget: 70, waterTarget: 3000, unit: 'metric', currentWeight: 72 };

export const daysAgo = (n: number) => new Date(Date.now() - n * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);
export const run = (n: number, km = 5) => ({
  id: `r${n}`, date: daysAgo(n), startTime: `${daysAgo(n)}T01:00:00.000Z`, distance: km, duration: km * 360, activeDuration: km * 360, avgPace: 6, avgSpeed: 10, maxSpeed: 12,
  calories: km * 70, route: [], splits: [], status: 'completed', runType: 'easy', activityType: 'run', elevationGain: 0, elevationLoss: 0, pausedTime: 0, currentSpeed: 0, currentPace: 0,
});
export const workout = (n: number, weight: number) => ({
  id: `w${n}`, name: 'Push Day', date: daysAgo(n), startTime: `${daysAgo(n)}T02:00:00.000Z`, endTime: `${daysAgo(n)}T02:50:00.000Z`,
  exercises: [{ id: `e${n}`, exerciseId: 'bench_press', exerciseName: 'Bench Press', sets: [9, 8, 8].map((reps, i) => ({ id: `${n}s${i}`, weight, reps, completed: true })) }],
});
export const meal = (n: number, i = 0) => ({
  id: `m${n}-${i}`, servings: 1, mealType: 'lunch', date: daysAgo(n), time: `${daysAgo(n)}T07:30:00.000Z`,
  foodItem: { id: 'x', name: 'Dal rice', servingSize: 300, servingUnit: 'g', calories: 450, protein: 16, carbs: 70, fat: 10 },
});

// Only the test browser says these.
const HARMLESS = [/wake lock with tag/i, /Failed to load resource/];

export const test = base.extend<{ app: App }>({
  app: async ({ page }, provide) => {
    const errors: string[] = [];
    const note = (message: string) => { if (!HARMLESS.some((h) => h.test(message))) errors.push(message.slice(0, 300)); };
    page.on('pageerror', (e) => note(e.message));
    page.on('console', (m) => { if (m.type() === 'error') note(m.text()); });
    page.on('dialog', (d) => d.accept());
    // Tests never touch real servers.
    await page.route((url) => url.hostname !== 'localhost', (r) => r.abort());
    await page.addInitScript(fakePhone);
    await provide(new App(page));
    expect(errors, 'errors in the console').toEqual([]);
  },
});
export { expect };
