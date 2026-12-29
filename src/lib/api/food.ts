import { FoodItem } from '../types';

const USDA_API_KEY = process.env.EXPO_PUBLIC_USDA_API_KEY || 'DEMO_KEY';
const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1';

export async function searchUSDA(query: string): Promise<FoodItem[] | null> {
  try {
    const res = await fetch(
      `${USDA_BASE}/foods/search?query=${encodeURIComponent(query)}&pageSize=20&api_key=${USDA_API_KEY}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return (data.foods || []).map((f: any) => {
      const nutrients = f.foodNutrients || [];
      const get = (id: number) => nutrients.find((n: any) => n.nutrientId === id)?.value || 0;
      return {
        id: `usda_${f.fdcId}`,
        name: f.description || f.lowercaseDescription || 'Unknown',
        brand: f.brandOwner || undefined,
        servingSize: 100,
        servingUnit: 'g',
        calories: Math.round(get(1008)),
        protein: Math.round(get(1003) * 10) / 10,
        carbs: Math.round(get(1005) * 10) / 10,
        fat: Math.round(get(1004) * 10) / 10,
        fiber: Math.round(get(1079) * 10) / 10,
        sugar: Math.round(get(2000) * 10) / 10,
        sodium: Math.round(get(1093)),
      };
    });
  } catch {
    return null;
  }
}

const OFF_BASE = 'https://world.openfoodfacts.org/api/v2';

type BarcodeResult =
  | { food: FoodItem; portion?: number; error?: undefined }
  | { food?: undefined; error: 'missing' | 'offline' };

export async function lookupBarcode(barcode: string): Promise<BarcodeResult> {
  try {
    const res = await fetch(`${OFF_BASE}/product/${encodeURIComponent(barcode)}.json`);
    if (res.status === 404) return { error: 'missing' };
    if (!res.ok) return { error: 'offline' };
    const data = await res.json();
    const p = data.product;
    const n = p?.nutriments ?? {};
    const kcal = n['energy-kcal_100g'] ?? (n['energy_100g'] ? n['energy_100g'] / 4.184 : undefined);
    if (data.status !== 1 || !p || kcal === undefined) return { error: 'missing' };
    const round = (v?: number) => Math.round((Number(v) || 0) * 10) / 10;
    return {
      portion: Number(p.serving_quantity) || undefined,
      food: {
        id: `off_${barcode}`, barcode,
        name: p.product_name || 'Unnamed product',
        brand: p.brands || undefined,
        servingSize: 100, servingUnit: 'g',
        calories: Math.round(kcal),
        protein: round(n.proteins_100g), carbs: round(n.carbohydrates_100g), fat: round(n.fat_100g),
        fiber: round(n.fiber_100g), sugar: round(n.sugars_100g),
      },
    };
  } catch {
    return { error: 'offline' };
  }
}
