import { FoodItem } from '../types';

const USDA_API_KEY = 'DEMO_KEY';
const USDA_BASE = 'https://api.nal.usda.gov/fdc/v1';

export async function searchUSDA(query: string): Promise<FoodItem[]> {
  try {
    const res = await fetch(
      `${USDA_BASE}/foods/search?query=${encodeURIComponent(query)}&pageSize=20&api_key=${USDA_API_KEY}`
    );
    if (!res.ok) return [];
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
    return [];
  }
}

const OFF_BASE = 'https://world.openfoodfacts.org/api/v2';

export async function lookupBarcode(barcode: string): Promise<FoodItem | null> {
  try {
    const res = await fetch(`${OFF_BASE}/product/${barcode}.json`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 1 || !data.product) return null;
    const p = data.product;
    const n = p.nutriments || {};
    return {
      id: `off_${barcode}`,
      name: p.product_name || 'Unknown Product',
      brand: p.brands || undefined,
      barcode,
      servingSize: p.serving_quantity || 100,
      servingUnit: p.serving_quantity ? 'serving' : 'g',
      calories: Math.round(n['energy-kcal_100g'] || n.energy_value || 0),
      protein: Math.round((n.proteins_100g || 0) * 10) / 10,
      carbs: Math.round((n.carbohydrates_100g || 0) * 10) / 10,
      fat: Math.round((n.fat_100g || 0) * 10) / 10,
      fiber: Math.round((n.fiber_100g || 0) * 10) / 10,
      sugar: Math.round((n.sugars_100g || 0) * 10) / 10,
      sodium: Math.round(n.sodium_100g || 0),
    };
  } catch {
    return null;
  }
}
