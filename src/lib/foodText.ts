import { commonFoods } from '../data/foods';
import { FoodItem } from './types';

/** One food the app understood, ready for the user to check before it is logged. */
export interface Heard {
  food: FoodItem;
  servings: number;
  /** What the amount means to a person: 2 "pieces", 1 "katori". */
  count: number;
  unit: string;
  /** False when the amount was guessed because none was given. */
  exact: boolean;
}

export interface HeardMeal { items: Heard[]; unknown: string[] }

const NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, couple: 2,
  half: 0.5, quarter: 0.25, ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, che: 6, chhe: 6, saat: 7, aath: 8,
  nau: 9, das: 10, aadha: 0.5, adha: 0.5, aadhi: 0.5, adhi: 0.5, dedh: 1.5, dhai: 2.5, pav: 0.25,
};

/** Grams or ml for household measures; null means "one normal serving of this food". */
const UNITS: Record<string, { name: string; size: number | null }> = {
  piece: { name: 'piece', size: null }, pc: { name: 'piece', size: null }, slice: { name: 'piece', size: null },
  plate: { name: 'plate', size: null }, serving: { name: 'serving', size: null }, scoop: { name: 'scoop', size: null },
  katori: { name: 'katori', size: 150 }, bowl: { name: 'bowl', size: 250 }, cup: { name: 'cup', size: 200 }, glass: { name: 'glass', size: 250 },
  tablespoon: { name: 'tbsp', size: 15 }, tbsp: { name: 'tbsp', size: 15 }, spoon: { name: 'tbsp', size: 15 }, chammach: { name: 'tbsp', size: 15 },
  teaspoon: { name: 'tsp', size: 5 }, tsp: { name: 'tsp', size: 5 }, handful: { name: 'handful', size: 30 }, mutthi: { name: 'handful', size: 30 },
  g: { name: 'g', size: 1 }, gm: { name: 'g', size: 1 }, gram: { name: 'g', size: 1 }, ml: { name: 'ml', size: 1 },
  kg: { name: 'kg', size: 1000 }, litre: { name: 'litre', size: 1000 }, liter: { name: 'litre', size: 1000 },
};

const SIZES: Record<string, number> = { small: 0.7, chota: 0.7, choti: 0.7, chhota: 0.7, big: 1.4, large: 1.4, bada: 1.4, badi: 1.4 };

const FILLER = new Set(('i ate had have having eaten eat drank drink took and with of the some my for in on at to also then plus just about around like was were it me we '
  + 'breakfast lunch dinner snack snacks morning evening afternoon night today yesterday along one-more more extra fresh hot cold homemade ghar '
  + 'aur ke ka ki saath sath maine mene khaya khayi khaye piya pi li liya liye tha thi the bhi thoda thodi thode mein main se hai wala wali nashte subah shaam raat ko').split(' '));

const ALIASES: Record<string, string> = {
  roti: 'Chapati / Roti (1 piece)', chapati: 'Chapati / Roti (1 piece)', phulka: 'Chapati / Roti (1 piece)', fulka: 'Chapati / Roti (1 piece)',
  paratha: 'Plain Paratha', rice: 'White Rice (Cooked)', chawal: 'White Rice (Cooked)', 'steamed rice': 'White Rice (Cooked)', pulao: 'Veg Pulao',
  biryani: 'Veg Biryani', dal: 'Dal Tadka', daal: 'Dal Tadka', sabzi: 'Mixed Veg Curry', sabji: 'Mixed Veg Curry', subzi: 'Mixed Veg Curry', 'mix veg': 'Mixed Veg Curry',
  bhindi: 'Bhindi Masala', lauki: 'Lauki Sabzi (Bottle Gourd)', baingan: 'Baingan Bharta', aloo: 'Aloo Jeera', paneer: 'Paneer (Raw)',
  'paneer sabzi': 'Matar Paneer', 'paneer curry': 'Paneer Butter Masala', 'paneer makhani': 'Paneer Butter Masala', chole: 'Chole (Chana Masala)', chana: 'Chole (Chana Masala)', chickpea: 'Chole (Chana Masala)',
  rajma: 'Rajma (Kidney Bean Curry)', kadhi: 'Kadhi Pakora', dosa: 'Dosa (Plain)', uttapam: 'Uttapam (Onion)', vada: 'Medu Vada (1 piece)', sambar: 'Sambhar', poha: 'Poha (Flattened Rice)', upma: 'Upma (Rava)',
  khichdi: 'Khichdi (Dal Rice)', curd: 'Curd / Dahi (Full Fat)', dahi: 'Curd / Dahi (Full Fat)', yogurt: 'Curd / Dahi (Full Fat)', raita: 'Boondi Raita', chaas: 'Chaas / Buttermilk', buttermilk: 'Chaas / Buttermilk', lassi: 'Sweet Lassi',
  egg: 'Egg (Whole, Boiled)', anda: 'Egg (Whole, Boiled)', ande: 'Egg (Whole, Boiled)', 'boiled egg': 'Egg (Whole, Boiled)', omelette: 'Egg Bhurji (Scrambled)', omelet: 'Egg Bhurji (Scrambled)', 'scrambled egg': 'Egg Bhurji (Scrambled)', bhurji: 'Egg Bhurji (Scrambled)',
  chicken: 'Chicken Curry', mutton: 'Mutton Curry (Gosht)', fish: 'Fish Curry', prawn: 'Prawn Masala', 'grilled chicken': 'Chicken Breast (Grilled)', 'chicken breast': 'Chicken Breast (Grilled)',
  chai: 'Masala Chai (with milk)', tea: 'Masala Chai (with milk)', coffee: 'Filter Coffee (South Indian)', milk: 'Toned Milk', doodh: 'Toned Milk', 'nimbu pani': 'Nimbu Pani (Lemon Water)', 'lemon water': 'Nimbu Pani (Lemon Water)', 'coconut water': 'Coconut Water',
  bread: 'Whole Wheat Bread (1 slice)', toast: 'Whole Wheat Bread (1 slice)', 'brown bread': 'Whole Wheat Bread (1 slice)', oats: 'Oats (Dry)', oatmeal: 'Oats (Dry)', whey: 'Whey Protein Scoop', 'protein powder': 'Whey Protein Scoop', 'protein shake': 'Protein Shake (Whey + Milk)',
  soya: 'Soya Chunks (Cooked)', soyabean: 'Soya Chunks (Cooked)', sprouts: 'Moong Sprouts', tofu: 'Tofu (Firm)', salad: 'Kachumber Salad', pickle: 'Mango Pickle (Achaar)', achaar: 'Mango Pickle (Achaar)', papad: 'Papad (Roasted, 1 piece)', chutney: 'Mint Chutney (Pudina)',
  golgappa: 'Pani Puri (6 pieces)', golgappe: 'Pani Puri (6 pieces)', 'pani puri': 'Pani Puri (6 pieces)', puchka: 'Pani Puri (6 pieces)', momo: 'Steamed Momos (6 pieces)', pakora: 'Onion Pakora (5 pieces)', pakoda: 'Onion Pakora (5 pieces)', bhajiya: 'Onion Pakora (5 pieces)', kebab: 'Seekh Kebab (2 pieces)',
  halwa: 'Suji Ka Halwa', kheer: 'Rice Kheer', ladoo: 'Besan Ladoo (1 piece)', laddu: 'Besan Ladoo (1 piece)', barfi: 'Milk Barfi (1 piece)', mithai: 'Milk Barfi (1 piece)', biscuit: 'Marie Biscuit (4 pieces)', 'dark chocolate': 'Dark Chocolate (85%)',
  almond: 'Almonds (Badam)', badam: 'Almonds (Badam)', cashew: 'Cashews (Kaju)', kaju: 'Cashews (Kaju)', walnut: 'Walnuts (Akhrot)', akhrot: 'Walnuts (Akhrot)', peanut: 'Peanuts (Moongphali)', moongphali: 'Peanuts (Moongphali)', date: 'Dates (Khajoor, 3 pieces)', khajoor: 'Dates (Khajoor, 3 pieces)', nuts: 'Mixed Nuts', 'dry fruits': 'Mixed Nuts',
  kela: 'Banana', seb: 'Apple', aam: 'Mango (1 cup diced)', mango: 'Mango (1 cup diced)', papita: 'Papaya (1 cup)', amrud: 'Guava (1 piece)', tarbooj: 'Watermelon (1 cup)', angoor: 'Grapes (1 cup)', santra: 'Orange', anaar: 'Pomegranate (1 cup)',
  makhana: 'Makhana (Roasted Fox Nuts)', namkeen: 'Namkeen / Chivda', ghee: 'Ghee (1 tbsp)', cheese: 'Cheese Slice (Amul)', kulfi: 'Kulfi (1 stick)', sweetcorn: 'Sweet Corn (Boiled)', corn: 'Sweet Corn (Boiled)', potato: 'Potato (Boiled)', pasta: 'Pasta (Cooked)', 'kathi roll': 'Paneer Kathi Roll', momos: 'Steamed Momos (6 pieces)',
};

/** Nuts are counted one by one, but listed by the handful. Grams each. */
const EACH_GRAMS: Record<string, number> = { 'Almonds (Badam)': 1.2, 'Cashews (Kaju)': 1.6, 'Walnuts (Akhrot)': 4, 'Pistachios (Pista)': 0.7, 'Peanuts (Moongphali)': 0.6 };

const SPELLINGS: Record<string, string> = {
  daal: 'dal', dhal: 'dal', chapathi: 'chapati', chapatti: 'chapati', parantha: 'paratha', parotta: 'paratha', idly: 'idli', dosai: 'dosa', sambhar: 'sambar', panner: 'paneer', panir: 'paneer', biriyani: 'biryani', briyani: 'biryani', eggs: 'egg',
  alu: 'aloo', gobhi: 'gobi', mutter: 'matar', dahee: 'dahi', yoghurt: 'yogurt', rotiyan: 'roti', rotiya: 'roti', rotli: 'roti', katoriyan: 'katori', pudi: 'puri', poori: 'puri', golgappas: 'golgappa', laddoo: 'ladoo', kabab: 'kebab', pulav: 'pulao', grams: 'gram', gms: 'gm',
};

const KEEP_S = new Set(['oats', 'nuts', 'fruits', 'sprouts', 'glass', 'chaas', 'momos', 'seeds', 'chips', 'das', 'masala']);

function word(raw: string): string {
  const w = SPELLINGS[raw] ?? raw;
  if (KEEP_S.has(w) || NUMBERS[w] !== undefined || UNITS[w]) return w;
  const one = w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
  return SPELLINGS[one] ?? one;
}

const words = (text: string) => text.toLowerCase()
  .replace(/½/g, ' half ').replace(/(\d)\s*\/\s*(\d)/g, (_, a, b) => String(Number(a) / Number(b)))
  .replace(/(\d)([a-z])/g, '$1 $2').replace(/(\d),(\d{3})\b/g, '$1$2')
  .replace(/[^a-z0-9.\s,;+&]/g, ' ').replace(/[,;+&]|\.(?!\d)/g, ' | ').split(/\s+/).filter(Boolean).map((w) => (w === '|' ? w : word(w)));

const piecesIn = (food: FoodItem) => Number(/\((?:[^)]*, )?(\d+) (?:pieces?|slice|stick|leg)\)/.exec(food.name)?.[1] ?? 0);

/** Every phrase that can name a food, longest first. */
function buildIndex(foods: FoodItem[]) {
  const index = new Map<string, FoodItem>();
  const add = (phrase: string, food: FoodItem, force = false) => {
    const key = words(phrase).filter((w) => w !== '|').join(' ');
    if (key && (force || !index.has(key))) index.set(key, food);
  };
  for (const food of foods) {
    const bare = food.name.replace(/\([^)]*\)/g, ' ');
    bare.split('/').forEach((part) => add(part, food));
    add(bare, food);
    const inside = /\(([A-Za-z ]+)\)/.exec(food.name)?.[1];
    if (inside && !/with|cooked|raw|plain|dry|boiled|fresh|half|full|low|canned|firm|indian|gujarati|rajasthani|kashmiri|amul|onion|millet|corn|rice|roasted|scrambled|without|baked|grilled/i.test(inside)) add(inside, food);
  }
  const byName = new Map(foods.map((f) => [f.name, f]));
  for (const [phrase, name] of Object.entries(ALIASES)) {
    const food = byName.get(name);
    if (food) add(phrase, food, true);
  }
  return index;
}

const common = buildIndex(commonFoods);

function close(a: string, b: string): boolean {
  if (a === b) return true;
  // One slip only, in words long enough that it can't turn one food into another.
  if (a.length < 5 || b.length < 5 || a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

/** Foods people count, though the list gives them by weight. */
const COUNTED = /^(egg|banana|apple|orange|.*(dosa|uttapam|paratha|naan|roti|kulcha|bhakri|roll)\b|vada pav|dabeli|protein bar)/i;

const MAX_PHRASE = 5;

function findFood(tokens: string[], at: number, own: Map<string, FoodItem>): { food: FoodItem; length: number } | null {
  for (let length = Math.min(MAX_PHRASE, tokens.length - at); length > 0; length--) {
    const span = tokens.slice(at, at + length);
    if (span.includes('|')) continue;
    const key = span.join(' ');
    const food = own.get(key) ?? common.get(key);
    if (food) return { food, length };
  }
  if (tokens[at].length >= 5 && !FILLER.has(tokens[at])) {
    for (const [key, food] of common) if (!key.includes(' ') && close(tokens[at], key)) return { food, length: 1 };
  }
  return null;
}

function measure(food: FoodItem, count: number | null, unit: string | null, size: number): Omit<Heard, 'food'> {
  const n = count ?? 1;
  const exact = count !== null || unit !== null;
  const pieces = piecesIn(food);
  const u = unit ? UNITS[unit] : null;
  const round = (v: number) => Math.max(0.05, Math.round(v * 100) / 100);
  if (u && u.size !== null) {
    // "A cup of chai" means the cup it is listed as, not a measuring cup.
    const ownCup = food.servingUnit === 'ml' && ['cup', 'glass'].includes(u.name);
    return { servings: round(ownCup ? n * size : (n * u.size * size) / food.servingSize), count: n, unit: u.name, exact };
  }
  const each = EACH_GRAMS[food.name];
  if (each && count !== null && n >= 2 && (!u || u.name === 'piece')) return { servings: round((n * each) / food.servingSize), count: n, unit: 'piece', exact };
  if (pieces && (!u || u.name === 'piece')) {
    // "Pani puri" alone is a plate of six, while "4 pani puri" is four pieces.
    return count === null ? { servings: round(size), count: pieces, unit: 'piece', exact } : { servings: round((n * size) / pieces), count: n, unit: 'piece', exact };
  }
  const counted = COUNTED.test(food.name) && !/curry|bhurji|biryani/i.test(food.name);
  return { servings: round(n * size), count: n, unit: u?.name ?? (counted ? 'piece' : 'serving'), exact };
}

/** Understands "2 rotis, a katori of dal and chai" or "do roti aur dahi", without internet. */
export function understandMeal(text: string, ownFoods: FoodItem[] = []): HeardMeal {
  const own = buildIndex(ownFoods);
  const tokens = words(text);
  const items: Heard[] = [];
  const unknown: string[] = [];
  let count: number | null = null;
  let unit: string | null = null;
  let size = 1;
  let stray: string[] = [];
  const reset = () => { count = null; unit = null; size = 1; };
  const flush = () => { if (stray.length) unknown.push(stray.join(' ')); stray = []; };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '|') { flush(); reset(); continue; }
    const found = findFood(tokens, i, own);
    // "pav" is a quarter in Hindi and a bread roll on a plate; a longer food name wins.
    if (found) {
      // A describing word we don't know ("avocado toast") changes the dish, so don't log the plain one silently.
      flush();
      // Amounts can follow the food: "dal 1 katori", "rice 200 g".
      let next = i + found.length;
      if (count === null && unit === null) {
        const n = Number(tokens[next]);
        const u = tokens[next + 1];
        if (n > 0 && u && UNITS[u] && !findFood(tokens, next + 2 < tokens.length && tokens[next + 2] === 'of' ? next + 3 : next + 1, own)) {
          count = n; unit = u; next += 2;
        }
      }
      items.push({ food: found.food, ...measure(found.food, count, unit, size) });
      reset();
      i = next - 1;
      continue;
    }
    const n = /^[\d.]+$/.test(t) ? Number(t) : NUMBERS[t];
    if (n !== undefined && n > 0 && n < 5000) {
      flush();
      // "one and a half" and "half a plate"
      count = count !== null && t === 'half' ? count + 0.5 : count !== null && (t === 'a' || t === 'an') ? count : n;
      continue;
    }
    if (UNITS[t]) { unit = t; continue; }
    if (SIZES[t]) { size = SIZES[t]; continue; }
    if (FILLER.has(t)) {
      const inHalf = t === 'and' && count !== null && (tokens[i + 1] === 'half' || (tokens[i + 1] === 'a' && tokens[i + 2] === 'half'));
      if (['and', 'aur', 'with', 'plus', 'then'].includes(t) && !inHalf) { flush(); reset(); }
      continue;
    }
    stray.push(t);
  }
  flush();
  return { items: mergeSame(items), unknown };
}

function mergeSame(items: Heard[]): Heard[] {
  const out: Heard[] = [];
  for (const item of items) {
    const same = out.find((o) => o.food.id === item.food.id && o.unit === item.unit);
    if (same) { same.count += item.count; same.servings = Math.round((same.servings + item.servings) * 100) / 100; } else out.push({ ...item });
  }
  return out;
}

const PLURAL: Record<string, string> = { g: 'g', ml: 'ml', kg: 'kg', tbsp: 'tbsp', tsp: 'tsp', glass: 'glasses' };
export const amountText = (count: number, unit: string) =>
  `${Math.round(count * 100) / 100} ${count === 1 ? unit : PLURAL[unit] ?? `${unit}s`}`;
