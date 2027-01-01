import { fitsDiet } from './coach';
import { FoodItem, UserProfile } from './types';

export const ALLERGENS = ['milk', 'gluten', 'peanut', 'nuts', 'egg', 'soy', 'fish', 'shellfish', 'sesame'] as const;
export type Allergen = (typeof ALLERGENS)[number];

/** Judged from the dish's usual recipe, so it can warn but never promise a dish is safe. */
const CONTAINS: Record<Allergen, RegExp> = {
  milk: /milk|paneer|curd|dahi|yogurt|cheese|butter(?!nut)|makhani|ghee|lassi|chaas|raita|kheer|payasam|phirni|rabri|kulfi|shrikhand|rasmalai|rasgulla|sandesh|barfi|peda|whey|thandai|malai|korma|cream|chai(?! \()|masala chai|filter coffee|shahi|gulab jamun|halwa|nihari|tikka|kadhi|mysore pak|ladoo|naan|kulcha|bhatura|protein bar|chocolate|pradhaman/i,
  gluten: /roti|chapati|naan|kulcha|paratha|puri|bhatura|thepla|rava|suji|upma|bread|pav\b|dabeli|samosa|kachori|mathri|khakhra|biscuit|rusk|pasta|noodle|momo|roll|pizza|burger|malpua|jalebi|gulab jamun|sev puri|papdi|seitan|wheat|maida|cake|bakarwadi/i,
  peanut: /peanut|moongphali|groundnut|poha|sabudana|dabeli|chivda|satay|puliyogare|tamarind rice/i,
  nuts: /almond|badam|cashew|kaju|walnut|akhrot|pista|mixed nuts|korma|navratan|thandai|shahi|malai kofta|butter masala|butter chicken|kheer|phirni|halwa|ladoo|barfi|rasmalai|kulfi|hazelnut|protein bar/i,
  egg: /egg(?!plant|less)|omelet|anda|bhurji|mayonnaise|cake/i,
  soy: /soya|soy\b|tofu|miso|edamame/i,
  fish: /fish|salmon|tuna|meen|hilsa|rohu|anchov/i,
  shellfish: /prawn|shrimp|crab|lobster|squid|oyster/i,
  sesame: /sesame|til\b|gajak|tahini|hummus/i,
};
// Flour breads made of other grains.
const GLUTEN_FREE = /makki|bajra|jowar|ragi|bhakri|pani puri \(|dahi puri \(gluten/i;

export function allergensIn(food: Pick<FoodItem, 'name'> & { contains?: string[] }): Allergen[] {
  const found = ALLERGENS.filter((a) => CONTAINS[a].test(food.name) && !(a === 'gluten' && GLUTEN_FREE.test(food.name) && !/pani puri/i.test(food.name)));
  return [...new Set([...found, ...((food.contains ?? []).filter((c): c is Allergen => ALLERGENS.includes(c as Allergen)))])];
}

const DAIRY_EGG_HONEY = (food: FoodItem) => allergensIn(food).some((a) => a === 'milk' || a === 'egg') || /honey/i.test(food.name);

/** Why this food doesn't match what the user told us, or null. */
export function foodWarning(food: FoodItem, p: Pick<UserProfile, 'diet' | 'vegan' | 'allergies'>): string | null {
  const bad = allergensIn(food).filter((a) => p.allergies?.includes(a));
  if (bad.length) return `Usually contains ${bad.join(' and ')}`;
  if (!fitsDiet(food, p.diet)) return 'Not in your diet';
  if (p.vegan && DAIRY_EGG_HONEY(food)) return 'Usually not vegan';
  return null;
}

export const suitsMe = (food: FoodItem, p: Pick<UserProfile, 'diet' | 'vegan' | 'allergies'>) => foodWarning(food, p) === null;

export const TASTES = ['spicy', 'tangy', 'sweet', 'creamy', 'crispy', 'fresh'] as const;
export type Taste = (typeof TASTES)[number];

const TASTE: Record<Taste, RegExp> = {
  spicy: /masala|curry|chettinad|pepper|65|tadka|biryani|misal|vindaloo|kadai|rogan|chole|tikka|keema|nihari|pickle|chaat|podi|bhuna|chilli|mysore masala|pav bhaji|momos|rajma|seekh|goan/i,
  tangy: /lemon|nimbu|tamarind|imli|rasam|sambhar|sambar|kadhi|chaat|pani puri|sev puri|bhel|dahi puri|tomato|pickle|jaljeera|aam panna|dhokla|orange|kachumber|sol kadhi|puliyogare|ragda|chutney/i,
  sweet: /ladoo|barfi|halwa|kheer|jamun|rasgulla|rasmalai|jalebi|peda|kulfi|shrikhand|malpua|payasam|pradhaman|phirni|rabri|sandesh|mysore pak|sweet lassi|mango lassi|sharbat|rooh|badam milk|thandai|chocolate|biscuit|sugarcane|cake|ice cream|cola|juice|cookie/i,
  creamy: /makhani|butter|malai|shahi|korma|cream|rabri|curd rice|lassi|paneer tikka|kheer|avocado|cheese|kofta/i,
  crispy: /samosa|pakora|vada|kachori|murukku|chips|mathri|sev|khakhra|papad|fried|fry|tikki|puri|bhatura|dosa|namkeen|bonda|rusk|momos.*fried/i,
  fresh: /salad|sprouts|cucumber|raita|coconut water|chaas|buttermilk|watermelon|papaya|apple|banana|orange|guava|pomegranate|grapes|lychee|mango \(|green tea/i,
};

export const tastesOf = (food: Pick<FoodItem, 'name'>): Taste[] => TASTES.filter((t) => TASTE[t].test(food.name));

export const isFried = (food: Pick<FoodItem, 'name'>) => /samosa|pakora|\bvada|kachori|murukku|chips|mathri|\bsev\b|fried|fry|puri \(1|puri with|bhatura|jalebi|chicken 65|bonda|namkeen|bhature/i.test(food.name);
export const isPlant = (food: FoodItem) => /salad|sprouts|raita|sabzi|veg|palak|bhindi|gobi|baingan|poriyal|thoran|aviyal|matar|lauki|tinda|mushroom|beans|spinach|broccoli/i.test(food.name) || food.category === 'Fruits';
