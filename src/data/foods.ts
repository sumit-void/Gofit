import { FoodItem } from '../lib/types';

export const commonFoods: FoodItem[] = [
  // PROTEINS
  { id: 'chicken_breast', name: 'Chicken Breast (Grilled)', servingSize: 100, servingUnit: 'g', calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
  { id: 'egg_whole', name: 'Egg (Whole)', servingSize: 50, servingUnit: 'g', calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8, fiber: 0 },
  { id: 'egg_white', name: 'Egg White', servingSize: 33, servingUnit: 'g', calories: 17, protein: 3.6, carbs: 0.2, fat: 0.1, fiber: 0 },
  { id: 'salmon', name: 'Salmon Fillet', servingSize: 100, servingUnit: 'g', calories: 208, protein: 20, carbs: 0, fat: 13, fiber: 0 },
  { id: 'tuna', name: 'Tuna (Canned)', servingSize: 100, servingUnit: 'g', calories: 116, protein: 26, carbs: 0, fat: 0.8, fiber: 0 },
  { id: 'paneer', name: 'Paneer', servingSize: 100, servingUnit: 'g', calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8, fiber: 0 },
  { id: 'tofu', name: 'Tofu (Firm)', servingSize: 100, servingUnit: 'g', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3 },
  { id: 'whey_protein', name: 'Whey Protein Scoop', servingSize: 30, servingUnit: 'g', calories: 120, protein: 24, carbs: 3, fat: 1.5, fiber: 0 },
  { id: 'greek_yogurt', name: 'Greek Yogurt', servingSize: 170, servingUnit: 'g', calories: 100, protein: 17, carbs: 6, fat: 0.7, fiber: 0 },
  { id: 'cottage_cheese', name: 'Cottage Cheese', servingSize: 100, servingUnit: 'g', calories: 98, protein: 11.1, carbs: 3.4, fat: 4.3, fiber: 0 },

  // INDIAN FOODS
  { id: 'dal_toor', name: 'Toor Dal (Cooked)', servingSize: 100, servingUnit: 'g', calories: 128, protein: 7.7, carbs: 21.5, fat: 0.6, fiber: 3.2 },
  { id: 'dal_moong', name: 'Moong Dal (Cooked)', servingSize: 100, servingUnit: 'g', calories: 106, protein: 7.1, carbs: 18.3, fat: 0.4, fiber: 1.8 },
  { id: 'rice_white', name: 'White Rice (Cooked)', servingSize: 100, servingUnit: 'g', calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3, fiber: 0.4 },
  { id: 'rice_brown', name: 'Brown Rice (Cooked)', servingSize: 100, servingUnit: 'g', calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9, fiber: 1.8 },
  { id: 'chapati', name: 'Chapati (Wheat)', servingSize: 40, servingUnit: 'g', calories: 104, protein: 3.1, carbs: 18.3, fat: 2.6, fiber: 1.9 },
  { id: 'paratha', name: 'Paratha', servingSize: 60, servingUnit: 'g', calories: 180, protein: 3.5, carbs: 24, fat: 7.5, fiber: 1.5 },
  { id: 'idli', name: 'Idli (1 piece)', servingSize: 60, servingUnit: 'g', calories: 58, protein: 2, carbs: 12, fat: 0.2, fiber: 0.5 },
  { id: 'dosa', name: 'Dosa (Plain)', servingSize: 80, servingUnit: 'g', calories: 133, protein: 3.5, carbs: 22, fat: 3.5, fiber: 0.8 },
  { id: 'sambar', name: 'Sambar', servingSize: 150, servingUnit: 'ml', calories: 85, protein: 4, carbs: 12, fat: 2.5, fiber: 2 },
  { id: 'rajma', name: 'Rajma (Kidney Beans Curry)', servingSize: 150, servingUnit: 'g', calories: 180, protein: 9, carbs: 26, fat: 4, fiber: 6 },
  { id: 'chole', name: 'Chole (Chickpea Curry)', servingSize: 150, servingUnit: 'g', calories: 210, protein: 9, carbs: 28, fat: 7, fiber: 5 },
  { id: 'palak_paneer', name: 'Palak Paneer', servingSize: 150, servingUnit: 'g', calories: 220, protein: 12, carbs: 8, fat: 16, fiber: 3 },
  { id: 'chicken_curry', name: 'Chicken Curry', servingSize: 150, servingUnit: 'g', calories: 240, protein: 18, carbs: 10, fat: 14, fiber: 1.5 },
  { id: 'biryani', name: 'Chicken Biryani', servingSize: 200, servingUnit: 'g', calories: 320, protein: 15, carbs: 42, fat: 10, fiber: 1.5 },
  { id: 'poha', name: 'Poha', servingSize: 150, servingUnit: 'g', calories: 180, protein: 3.5, carbs: 32, fat: 5, fiber: 1.5 },
  { id: 'upma', name: 'Upma', servingSize: 150, servingUnit: 'g', calories: 165, protein: 4, carbs: 26, fat: 5, fiber: 2 },

  // CARBS
  { id: 'oats', name: 'Oats (Dry)', servingSize: 40, servingUnit: 'g', calories: 152, protein: 5.3, carbs: 27, fat: 2.7, fiber: 4 },
  { id: 'bread_wheat', name: 'Whole Wheat Bread (1 slice)', servingSize: 30, servingUnit: 'g', calories: 69, protein: 3.6, carbs: 11.6, fat: 1, fiber: 1.9 },
  { id: 'banana', name: 'Banana', servingSize: 118, servingUnit: 'g', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1 },
  { id: 'apple', name: 'Apple', servingSize: 182, servingUnit: 'g', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4.4 },
  { id: 'sweet_potato', name: 'Sweet Potato (Baked)', servingSize: 100, servingUnit: 'g', calories: 90, protein: 2, carbs: 20.7, fat: 0.1, fiber: 3.3 },
  { id: 'pasta', name: 'Pasta (Cooked)', servingSize: 100, servingUnit: 'g', calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8 },

  // FATS
  { id: 'almonds', name: 'Almonds', servingSize: 28, servingUnit: 'g', calories: 164, protein: 6, carbs: 6, fat: 14, fiber: 3.5 },
  { id: 'peanut_butter', name: 'Peanut Butter', servingSize: 32, servingUnit: 'g', calories: 190, protein: 7, carbs: 7, fat: 16, fiber: 1.5 },
  { id: 'avocado', name: 'Avocado (Half)', servingSize: 68, servingUnit: 'g', calories: 114, protein: 1.3, carbs: 6, fat: 10.5, fiber: 4.6 },
  { id: 'olive_oil', name: 'Olive Oil (1 tbsp)', servingSize: 14, servingUnit: 'ml', calories: 119, protein: 0, carbs: 0, fat: 13.5, fiber: 0 },
  { id: 'ghee', name: 'Ghee (1 tbsp)', servingSize: 14, servingUnit: 'g', calories: 123, protein: 0, carbs: 0, fat: 14, fiber: 0 },

  // DAIRY & DRINKS
  { id: 'milk_whole', name: 'Whole Milk', servingSize: 244, servingUnit: 'ml', calories: 149, protein: 8, carbs: 12, fat: 8, fiber: 0 },
  { id: 'milk_skim', name: 'Skim Milk', servingSize: 244, servingUnit: 'ml', calories: 83, protein: 8.3, carbs: 12.2, fat: 0.2, fiber: 0 },
  { id: 'lassi_sweet', name: 'Sweet Lassi', servingSize: 200, servingUnit: 'ml', calories: 170, protein: 5, carbs: 28, fat: 4, fiber: 0 },
  { id: 'chai', name: 'Masala Chai (with milk)', servingSize: 200, servingUnit: 'ml', calories: 90, protein: 3, carbs: 12, fat: 3, fiber: 0 },
  { id: 'coconut_water', name: 'Coconut Water', servingSize: 240, servingUnit: 'ml', calories: 46, protein: 1.7, carbs: 9, fat: 0.5, fiber: 2.6 },

  // SNACKS
  { id: 'protein_bar', name: 'Protein Bar', servingSize: 60, servingUnit: 'g', calories: 220, protein: 20, carbs: 24, fat: 7, fiber: 3 },
  { id: 'dark_chocolate', name: 'Dark Chocolate (85%)', servingSize: 30, servingUnit: 'g', calories: 170, protein: 2.2, carbs: 13, fat: 12, fiber: 3.1 },
  { id: 'mixed_nuts', name: 'Mixed Nuts', servingSize: 28, servingUnit: 'g', calories: 172, protein: 5, carbs: 7, fat: 15, fiber: 2 },
];

export function searchFoodsLocal(query: string): FoodItem[] {
  const q = query.toLowerCase();
  return commonFoods.filter(
    (f) => f.name.toLowerCase().includes(q) || (f.brand && f.brand.toLowerCase().includes(q))
  );
}
