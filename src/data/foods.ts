import { FoodItem } from '../lib/types';

// ============================================================
// FOOD CATEGORIES
// ============================================================
export const FOOD_CATEGORIES = [
  'All',
  'Indian Breakfast',
  'Indian Bread',
  'Indian Rice',
  'Indian Curry',
  'Indian Dal',
  'South Indian',
  'Indian Snack',
  'Indian Street Food',
  'Indian Sweet',
  'Indian Drink',
  'Indian Side',
  'Indian Non-Veg',
  'Protein',
  'Carbs',
  'Fruits',
  'Fats & Nuts',
  'Dairy',
  'Drinks',
  'Snacks',
] as const;

export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

// ============================================================
// COMPREHENSIVE FOOD DATABASE
// ============================================================
export const commonFoods: FoodItem[] = [
  // =====================================================
  // INDIAN BREAKFAST
  // =====================================================
  { id: 'idli', name: 'Idli (1 piece)', servingSize: 60, servingUnit: 'g', calories: 58, protein: 2, carbs: 12, fat: 0.2, fiber: 0.5, category: 'Indian Breakfast' },
  { id: 'masala_dosa', name: 'Masala Dosa', servingSize: 150, servingUnit: 'g', calories: 206, protein: 5.5, carbs: 30, fat: 7, fiber: 2, category: 'Indian Breakfast' },
  { id: 'dosa_plain', name: 'Dosa (Plain)', servingSize: 80, servingUnit: 'g', calories: 133, protein: 3.5, carbs: 22, fat: 3.5, fiber: 0.8, category: 'Indian Breakfast' },
  { id: 'uttapam', name: 'Uttapam (Onion)', servingSize: 150, servingUnit: 'g', calories: 190, protein: 5, carbs: 30, fat: 5.5, fiber: 2, category: 'Indian Breakfast' },
  { id: 'medu_vada', name: 'Medu Vada (1 piece)', servingSize: 50, servingUnit: 'g', calories: 130, protein: 4, carbs: 15, fat: 6, fiber: 1.5, category: 'Indian Breakfast' },
  { id: 'poha', name: 'Poha (Flattened Rice)', servingSize: 150, servingUnit: 'g', calories: 180, protein: 3.5, carbs: 32, fat: 5, fiber: 1.5, category: 'Indian Breakfast' },
  { id: 'upma', name: 'Upma (Rava)', servingSize: 150, servingUnit: 'g', calories: 165, protein: 4, carbs: 26, fat: 5, fiber: 2, category: 'Indian Breakfast' },
  { id: 'aloo_paratha', name: 'Aloo Paratha', servingSize: 100, servingUnit: 'g', calories: 260, protein: 5, carbs: 36, fat: 10.5, fiber: 2.5, category: 'Indian Breakfast' },
  { id: 'gobi_paratha', name: 'Gobi Paratha', servingSize: 100, servingUnit: 'g', calories: 240, protein: 5, carbs: 34, fat: 9, fiber: 3, category: 'Indian Breakfast' },
  { id: 'paneer_paratha', name: 'Paneer Paratha', servingSize: 100, servingUnit: 'g', calories: 275, protein: 8, carbs: 32, fat: 12, fiber: 2, category: 'Indian Breakfast' },
  { id: 'methi_paratha', name: 'Methi Paratha', servingSize: 80, servingUnit: 'g', calories: 200, protein: 5, carbs: 28, fat: 8, fiber: 3, category: 'Indian Breakfast' },
  { id: 'thepla', name: 'Thepla (1 piece)', servingSize: 40, servingUnit: 'g', calories: 110, protein: 3, carbs: 15, fat: 4.5, fiber: 1.5, category: 'Indian Breakfast' },
  { id: 'dhokla', name: 'Dhokla (2 pieces)', servingSize: 100, servingUnit: 'g', calories: 160, protein: 6, carbs: 25, fat: 4, fiber: 2, category: 'Indian Breakfast' },
  { id: 'khandvi', name: 'Khandvi', servingSize: 100, servingUnit: 'g', calories: 145, protein: 7, carbs: 18, fat: 5, fiber: 1, category: 'Indian Breakfast' },
  { id: 'pesarattu', name: 'Pesarattu (Moong Dosa)', servingSize: 120, servingUnit: 'g', calories: 150, protein: 7, carbs: 22, fat: 3, fiber: 3, category: 'Indian Breakfast' },
  { id: 'puri_aloo', name: 'Puri with Aloo', servingSize: 200, servingUnit: 'g', calories: 350, protein: 7, carbs: 42, fat: 16, fiber: 3, category: 'Indian Breakfast' },
  { id: 'chole_bhature', name: 'Chole Bhature', servingSize: 250, servingUnit: 'g', calories: 450, protein: 12, carbs: 55, fat: 20, fiber: 6, category: 'Indian Breakfast' },
  { id: 'pongal', name: 'Ven Pongal', servingSize: 150, servingUnit: 'g', calories: 195, protein: 5, carbs: 28, fat: 7, fiber: 1.5, category: 'Indian Breakfast' },
  { id: 'sabudana_khichdi', name: 'Sabudana Khichdi', servingSize: 150, servingUnit: 'g', calories: 210, protein: 4, carbs: 38, fat: 5, fiber: 1, category: 'Indian Breakfast' },
  { id: 'misal_pav', name: 'Misal Pav', servingSize: 250, servingUnit: 'g', calories: 380, protein: 12, carbs: 48, fat: 15, fiber: 6, category: 'Indian Breakfast' },
  { id: 'puttu', name: 'Puttu (Rice)', servingSize: 150, servingUnit: 'g', calories: 220, protein: 4, carbs: 40, fat: 5, fiber: 2, category: 'Indian Breakfast' },
  { id: 'appam', name: 'Appam (1 piece)', servingSize: 60, servingUnit: 'g', calories: 85, protein: 1.5, carbs: 16, fat: 1.5, fiber: 0.5, category: 'Indian Breakfast' },
  { id: 'paratha', name: 'Plain Paratha', servingSize: 60, servingUnit: 'g', calories: 180, protein: 3.5, carbs: 24, fat: 7.5, fiber: 1.5, category: 'Indian Breakfast' },

  // =====================================================
  // INDIAN BREADS
  // =====================================================
  { id: 'chapati', name: 'Chapati / Roti (1 piece)', servingSize: 40, servingUnit: 'g', calories: 104, protein: 3.1, carbs: 18.3, fat: 2.6, fiber: 1.9, category: 'Indian Bread' },
  { id: 'naan', name: 'Naan (1 piece)', servingSize: 90, servingUnit: 'g', calories: 262, protein: 8, carbs: 43, fat: 5, fiber: 2, category: 'Indian Bread' },
  { id: 'butter_naan', name: 'Butter Naan', servingSize: 90, servingUnit: 'g', calories: 300, protein: 8, carbs: 43, fat: 10, fiber: 2, category: 'Indian Bread' },
  { id: 'garlic_naan', name: 'Garlic Naan', servingSize: 90, servingUnit: 'g', calories: 290, protein: 8, carbs: 44, fat: 8, fiber: 2, category: 'Indian Bread' },
  { id: 'tandoori_roti', name: 'Tandoori Roti', servingSize: 50, servingUnit: 'g', calories: 120, protein: 3.5, carbs: 20, fat: 2.5, fiber: 2, category: 'Indian Bread' },
  { id: 'rumali_roti', name: 'Rumali Roti', servingSize: 40, servingUnit: 'g', calories: 100, protein: 3, carbs: 18, fat: 1.5, fiber: 1, category: 'Indian Bread' },
  { id: 'kulcha', name: 'Kulcha (1 piece)', servingSize: 80, servingUnit: 'g', calories: 230, protein: 6, carbs: 38, fat: 5.5, fiber: 1.5, category: 'Indian Bread' },
  { id: 'amritsari_kulcha', name: 'Amritsari Kulcha', servingSize: 100, servingUnit: 'g', calories: 290, protein: 8, carbs: 40, fat: 10, fiber: 2, category: 'Indian Bread' },
  { id: 'puri', name: 'Puri (1 piece)', servingSize: 25, servingUnit: 'g', calories: 90, protein: 1.5, carbs: 10, fat: 5, fiber: 0.5, category: 'Indian Bread' },
  { id: 'bhatura', name: 'Bhatura (1 piece)', servingSize: 60, servingUnit: 'g', calories: 200, protein: 4, carbs: 28, fat: 8, fiber: 1, category: 'Indian Bread' },
  { id: 'lachha_paratha', name: 'Lachha Paratha', servingSize: 80, servingUnit: 'g', calories: 260, protein: 4, carbs: 32, fat: 12, fiber: 1.5, category: 'Indian Bread' },
  { id: 'missi_roti', name: 'Missi Roti', servingSize: 50, servingUnit: 'g', calories: 130, protein: 5, carbs: 18, fat: 4, fiber: 3, category: 'Indian Bread' },
  { id: 'makki_roti', name: 'Makki di Roti (Corn)', servingSize: 60, servingUnit: 'g', calories: 130, protein: 2.5, carbs: 24, fat: 3, fiber: 2.5, category: 'Indian Bread' },
  { id: 'bajra_roti', name: 'Bajra Roti (Millet)', servingSize: 50, servingUnit: 'g', calories: 120, protein: 3, carbs: 22, fat: 2, fiber: 3, category: 'Indian Bread' },
  { id: 'jowar_roti', name: 'Jowar Roti (Sorghum)', servingSize: 50, servingUnit: 'g', calories: 115, protein: 3, carbs: 23, fat: 1.5, fiber: 3, category: 'Indian Bread' },
  { id: 'ragi_roti', name: 'Ragi Roti (Finger Millet)', servingSize: 50, servingUnit: 'g', calories: 110, protein: 2.5, carbs: 22, fat: 1.5, fiber: 4, category: 'Indian Bread' },
  { id: 'bhakri', name: 'Bhakri', servingSize: 50, servingUnit: 'g', calories: 125, protein: 3, carbs: 23, fat: 2, fiber: 2.5, category: 'Indian Bread' },

  // =====================================================
  // INDIAN RICE DISHES
  // =====================================================
  { id: 'rice_white', name: 'White Rice (Cooked)', servingSize: 150, servingUnit: 'g', calories: 195, protein: 4, carbs: 42, fat: 0.5, fiber: 0.6, category: 'Indian Rice' },
  { id: 'rice_brown', name: 'Brown Rice (Cooked)', servingSize: 150, servingUnit: 'g', calories: 168, protein: 3.9, carbs: 35, fat: 1.4, fiber: 2.7, category: 'Indian Rice' },
  { id: 'jeera_rice', name: 'Jeera Rice', servingSize: 150, servingUnit: 'g', calories: 210, protein: 4, carbs: 40, fat: 3.5, fiber: 1, category: 'Indian Rice' },
  { id: 'chicken_biryani', name: 'Chicken Biryani', servingSize: 250, servingUnit: 'g', calories: 400, protein: 18, carbs: 52, fat: 13, fiber: 2, category: 'Indian Rice' },
  { id: 'veg_biryani', name: 'Veg Biryani', servingSize: 250, servingUnit: 'g', calories: 340, protein: 8, carbs: 55, fat: 9, fiber: 3, category: 'Indian Rice' },
  { id: 'mutton_biryani', name: 'Mutton Biryani', servingSize: 250, servingUnit: 'g', calories: 430, protein: 20, carbs: 50, fat: 16, fiber: 2, category: 'Indian Rice' },
  { id: 'egg_biryani', name: 'Egg Biryani', servingSize: 250, servingUnit: 'g', calories: 370, protein: 14, carbs: 52, fat: 11, fiber: 2, category: 'Indian Rice' },
  { id: 'hyderabadi_biryani', name: 'Hyderabadi Dum Biryani', servingSize: 250, servingUnit: 'g', calories: 420, protein: 19, carbs: 50, fat: 15, fiber: 2, category: 'Indian Rice' },
  { id: 'lucknowi_biryani', name: 'Lucknowi Biryani', servingSize: 250, servingUnit: 'g', calories: 410, protein: 18, carbs: 52, fat: 14, fiber: 2, category: 'Indian Rice' },
  { id: 'veg_pulao', name: 'Veg Pulao', servingSize: 200, servingUnit: 'g', calories: 260, protein: 5, carbs: 42, fat: 7, fiber: 2.5, category: 'Indian Rice' },
  { id: 'lemon_rice', name: 'Lemon Rice', servingSize: 200, servingUnit: 'g', calories: 250, protein: 4, carbs: 44, fat: 6, fiber: 1.5, category: 'Indian Rice' },
  { id: 'curd_rice', name: 'Curd Rice (Thayir Sadam)', servingSize: 200, servingUnit: 'g', calories: 220, protein: 6, carbs: 38, fat: 5, fiber: 1, category: 'Indian Rice' },
  { id: 'tamarind_rice', name: 'Tamarind Rice (Puliyogare)', servingSize: 200, servingUnit: 'g', calories: 280, protein: 4.5, carbs: 46, fat: 8, fiber: 2, category: 'Indian Rice' },
  { id: 'coconut_rice', name: 'Coconut Rice', servingSize: 200, servingUnit: 'g', calories: 300, protein: 5, carbs: 42, fat: 12, fiber: 2.5, category: 'Indian Rice' },
  { id: 'khichdi', name: 'Khichdi (Dal Rice)', servingSize: 200, servingUnit: 'g', calories: 220, protein: 7, carbs: 36, fat: 5, fiber: 3, category: 'Indian Rice' },
  { id: 'bisi_bele_bath', name: 'Bisi Bele Bath', servingSize: 200, servingUnit: 'g', calories: 280, protein: 8, carbs: 42, fat: 8, fiber: 4, category: 'Indian Rice' },
  { id: 'vangi_bath', name: 'Vangi Bath (Brinjal Rice)', servingSize: 200, servingUnit: 'g', calories: 270, protein: 5, carbs: 44, fat: 8, fiber: 3, category: 'Indian Rice' },
  { id: 'tomato_rice', name: 'Tomato Rice', servingSize: 200, servingUnit: 'g', calories: 240, protein: 4, carbs: 42, fat: 6, fiber: 2, category: 'Indian Rice' },

  // =====================================================
  // INDIAN CURRIES (VEG)
  // =====================================================
  { id: 'palak_paneer', name: 'Palak Paneer', servingSize: 150, servingUnit: 'g', calories: 220, protein: 12, carbs: 8, fat: 16, fiber: 3, category: 'Indian Curry' },
  { id: 'paneer_butter_masala', name: 'Paneer Butter Masala', servingSize: 150, servingUnit: 'g', calories: 290, protein: 12, carbs: 12, fat: 22, fiber: 2, category: 'Indian Curry' },
  { id: 'shahi_paneer', name: 'Shahi Paneer', servingSize: 150, servingUnit: 'g', calories: 300, protein: 13, carbs: 10, fat: 24, fiber: 2, category: 'Indian Curry' },
  { id: 'kadai_paneer', name: 'Kadai Paneer', servingSize: 150, servingUnit: 'g', calories: 265, protein: 12, carbs: 10, fat: 20, fiber: 2.5, category: 'Indian Curry' },
  { id: 'matar_paneer', name: 'Matar Paneer', servingSize: 150, servingUnit: 'g', calories: 235, protein: 11, carbs: 12, fat: 16, fiber: 3, category: 'Indian Curry' },
  { id: 'paneer_tikka_masala', name: 'Paneer Tikka Masala', servingSize: 150, servingUnit: 'g', calories: 270, protein: 13, carbs: 10, fat: 20, fiber: 2, category: 'Indian Curry' },
  { id: 'aloo_gobi', name: 'Aloo Gobi', servingSize: 150, servingUnit: 'g', calories: 160, protein: 4, carbs: 20, fat: 7, fiber: 3.5, category: 'Indian Curry' },
  { id: 'aloo_matar', name: 'Aloo Matar', servingSize: 150, servingUnit: 'g', calories: 170, protein: 5, carbs: 22, fat: 7, fiber: 3, category: 'Indian Curry' },
  { id: 'aloo_palak', name: 'Aloo Palak', servingSize: 150, servingUnit: 'g', calories: 155, protein: 4, carbs: 18, fat: 7, fiber: 3, category: 'Indian Curry' },
  { id: 'aloo_jeera', name: 'Aloo Jeera', servingSize: 150, servingUnit: 'g', calories: 165, protein: 3, carbs: 22, fat: 7.5, fiber: 2.5, category: 'Indian Curry' },
  { id: 'baingan_bharta', name: 'Baingan Bharta', servingSize: 150, servingUnit: 'g', calories: 130, protein: 3, carbs: 12, fat: 8, fiber: 4, category: 'Indian Curry' },
  { id: 'bhindi_masala', name: 'Bhindi Masala', servingSize: 150, servingUnit: 'g', calories: 140, protein: 3, carbs: 12, fat: 9, fiber: 4, category: 'Indian Curry' },
  { id: 'lauki_sabzi', name: 'Lauki Sabzi (Bottle Gourd)', servingSize: 150, servingUnit: 'g', calories: 90, protein: 2, carbs: 10, fat: 4.5, fiber: 2, category: 'Indian Curry' },
  { id: 'tinda_masala', name: 'Tinda Masala', servingSize: 150, servingUnit: 'g', calories: 100, protein: 2.5, carbs: 10, fat: 5.5, fiber: 2, category: 'Indian Curry' },
  { id: 'malai_kofta', name: 'Malai Kofta', servingSize: 150, servingUnit: 'g', calories: 320, protein: 10, carbs: 18, fat: 24, fiber: 2, category: 'Indian Curry' },
  { id: 'dum_aloo', name: 'Dum Aloo (Kashmiri)', servingSize: 150, servingUnit: 'g', calories: 220, protein: 4, carbs: 24, fat: 12, fiber: 2, category: 'Indian Curry' },
  { id: 'navratan_korma', name: 'Navratan Korma', servingSize: 150, servingUnit: 'g', calories: 260, protein: 7, carbs: 18, fat: 18, fiber: 3, category: 'Indian Curry' },
  { id: 'mixed_veg', name: 'Mixed Veg Curry', servingSize: 150, servingUnit: 'g', calories: 145, protein: 4, carbs: 15, fat: 7.5, fiber: 4, category: 'Indian Curry' },
  { id: 'mushroom_masala', name: 'Mushroom Masala', servingSize: 150, servingUnit: 'g', calories: 150, protein: 5, carbs: 10, fat: 10, fiber: 2, category: 'Indian Curry' },
  { id: 'chole', name: 'Chole (Chana Masala)', servingSize: 150, servingUnit: 'g', calories: 210, protein: 9, carbs: 28, fat: 7, fiber: 5, category: 'Indian Curry' },
  { id: 'rajma', name: 'Rajma (Kidney Bean Curry)', servingSize: 150, servingUnit: 'g', calories: 180, protein: 9, carbs: 26, fat: 4, fiber: 6, category: 'Indian Curry' },
  { id: 'kadhi_pakora', name: 'Kadhi Pakora', servingSize: 150, servingUnit: 'g', calories: 165, protein: 5, carbs: 14, fat: 10, fiber: 1.5, category: 'Indian Curry' },
  { id: 'pav_bhaji', name: 'Pav Bhaji (with Pav)', servingSize: 250, servingUnit: 'g', calories: 400, protein: 10, carbs: 52, fat: 16, fiber: 5, category: 'Indian Curry' },
  { id: 'undhiyu', name: 'Undhiyu (Gujarati)', servingSize: 150, servingUnit: 'g', calories: 200, protein: 5, carbs: 20, fat: 11, fiber: 5, category: 'Indian Curry' },

  // =====================================================
  // INDIAN DAL & LENTILS
  // =====================================================
  { id: 'dal_toor', name: 'Toor Dal (Arhar)', servingSize: 150, servingUnit: 'g', calories: 190, protein: 11.5, carbs: 32, fat: 1, fiber: 5, category: 'Indian Dal' },
  { id: 'dal_moong', name: 'Moong Dal', servingSize: 150, servingUnit: 'g', calories: 160, protein: 10.5, carbs: 27, fat: 0.6, fiber: 3, category: 'Indian Dal' },
  { id: 'dal_masoor', name: 'Masoor Dal (Red Lentil)', servingSize: 150, servingUnit: 'g', calories: 170, protein: 11, carbs: 28, fat: 0.5, fiber: 4, category: 'Indian Dal' },
  { id: 'dal_chana', name: 'Chana Dal', servingSize: 150, servingUnit: 'g', calories: 195, protein: 12, carbs: 30, fat: 2, fiber: 5, category: 'Indian Dal' },
  { id: 'dal_urad', name: 'Urad Dal (Black Gram)', servingSize: 150, servingUnit: 'g', calories: 180, protein: 11, carbs: 28, fat: 1.5, fiber: 4, category: 'Indian Dal' },
  { id: 'dal_makhani', name: 'Dal Makhani', servingSize: 150, servingUnit: 'g', calories: 230, protein: 10, carbs: 25, fat: 10, fiber: 5, category: 'Indian Dal' },
  { id: 'dal_fry', name: 'Dal Fry', servingSize: 150, servingUnit: 'g', calories: 175, protein: 10, carbs: 24, fat: 4.5, fiber: 4, category: 'Indian Dal' },
  { id: 'dal_tadka', name: 'Dal Tadka', servingSize: 150, servingUnit: 'g', calories: 180, protein: 10, carbs: 25, fat: 5, fiber: 4, category: 'Indian Dal' },
  { id: 'dal_palak', name: 'Dal Palak (Spinach Dal)', servingSize: 150, servingUnit: 'g', calories: 165, protein: 10, carbs: 22, fat: 4, fiber: 5, category: 'Indian Dal' },
  { id: 'sambhar', name: 'Sambhar', servingSize: 150, servingUnit: 'ml', calories: 85, protein: 4, carbs: 12, fat: 2.5, fiber: 2, category: 'Indian Dal' },
  { id: 'rasam', name: 'Rasam', servingSize: 150, servingUnit: 'ml', calories: 45, protein: 1.5, carbs: 7, fat: 1, fiber: 1, category: 'Indian Dal' },
  { id: 'panchmel_dal', name: 'Panchmel Dal (Rajasthani)', servingSize: 150, servingUnit: 'g', calories: 185, protein: 11, carbs: 28, fat: 3.5, fiber: 5, category: 'Indian Dal' },

  // =====================================================
  // SOUTH INDIAN
  // =====================================================
  { id: 'rava_dosa', name: 'Rava Dosa', servingSize: 100, servingUnit: 'g', calories: 165, protein: 3.5, carbs: 24, fat: 6, fiber: 1, category: 'South Indian' },
  { id: 'set_dosa', name: 'Set Dosa (3 pieces)', servingSize: 120, servingUnit: 'g', calories: 180, protein: 4, carbs: 32, fat: 4, fiber: 1, category: 'South Indian' },
  { id: 'neer_dosa', name: 'Neer Dosa (Rice Crepe)', servingSize: 60, servingUnit: 'g', calories: 80, protein: 1.5, carbs: 16, fat: 1, fiber: 0.5, category: 'South Indian' },
  { id: 'mysore_masala_dosa', name: 'Mysore Masala Dosa', servingSize: 180, servingUnit: 'g', calories: 275, protein: 6, carbs: 35, fat: 12, fiber: 2.5, category: 'South Indian' },
  { id: 'podi_dosa', name: 'Podi Dosa', servingSize: 100, servingUnit: 'g', calories: 180, protein: 4, carbs: 24, fat: 7, fiber: 1.5, category: 'South Indian' },
  { id: 'coconut_chutney', name: 'Coconut Chutney', servingSize: 30, servingUnit: 'g', calories: 50, protein: 1, carbs: 3, fat: 4, fiber: 1, category: 'South Indian' },
  { id: 'tomato_chutney', name: 'Tomato Chutney', servingSize: 30, servingUnit: 'g', calories: 35, protein: 0.5, carbs: 5, fat: 1.5, fiber: 0.5, category: 'South Indian' },
  { id: 'aviyal', name: 'Aviyal', servingSize: 150, servingUnit: 'g', calories: 160, protein: 4, carbs: 12, fat: 10, fiber: 4, category: 'South Indian' },
  { id: 'kootu', name: 'Kootu', servingSize: 150, servingUnit: 'g', calories: 130, protein: 5, carbs: 16, fat: 5, fiber: 3, category: 'South Indian' },
  { id: 'poriyal', name: 'Poriyal (Stir-fried Vegetable)', servingSize: 100, servingUnit: 'g', calories: 90, protein: 2.5, carbs: 8, fat: 5.5, fiber: 3, category: 'South Indian' },
  { id: 'thoran', name: 'Thoran (Kerala Stir-fry)', servingSize: 100, servingUnit: 'g', calories: 100, protein: 3, carbs: 8, fat: 6.5, fiber: 3, category: 'South Indian' },
  { id: 'olan', name: 'Olan (Kerala Coconut Curry)', servingSize: 150, servingUnit: 'g', calories: 140, protein: 3, carbs: 10, fat: 10, fiber: 2, category: 'South Indian' },
  { id: 'kerala_fish_curry', name: 'Kerala Fish Curry (Meen)', servingSize: 150, servingUnit: 'g', calories: 190, protein: 18, carbs: 6, fat: 11, fiber: 1, category: 'South Indian' },
  { id: 'chettinad_chicken', name: 'Chettinad Chicken', servingSize: 150, servingUnit: 'g', calories: 250, protein: 20, carbs: 8, fat: 15, fiber: 2, category: 'South Indian' },
  { id: 'payasam', name: 'Payasam (Kheer)', servingSize: 100, servingUnit: 'ml', calories: 180, protein: 4, carbs: 28, fat: 6, fiber: 0.5, category: 'South Indian' },
  { id: 'ada_pradhaman', name: 'Ada Pradhaman', servingSize: 100, servingUnit: 'ml', calories: 200, protein: 3, carbs: 32, fat: 7, fiber: 0.5, category: 'South Indian' },

  // =====================================================
  // INDIAN NON-VEG CURRIES
  // =====================================================
  { id: 'chicken_curry', name: 'Chicken Curry', servingSize: 150, servingUnit: 'g', calories: 240, protein: 18, carbs: 10, fat: 14, fiber: 1.5, category: 'Indian Non-Veg' },
  { id: 'butter_chicken', name: 'Butter Chicken', servingSize: 150, servingUnit: 'g', calories: 280, protein: 18, carbs: 10, fat: 19, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'chicken_tikka_masala', name: 'Chicken Tikka Masala', servingSize: 150, servingUnit: 'g', calories: 270, protein: 20, carbs: 10, fat: 17, fiber: 1.5, category: 'Indian Non-Veg' },
  { id: 'kadai_chicken', name: 'Kadai Chicken', servingSize: 150, servingUnit: 'g', calories: 250, protein: 19, carbs: 8, fat: 16, fiber: 2, category: 'Indian Non-Veg' },
  { id: 'chicken_do_pyaza', name: 'Chicken Do Pyaza', servingSize: 150, servingUnit: 'g', calories: 235, protein: 18, carbs: 10, fat: 14, fiber: 2, category: 'Indian Non-Veg' },
  { id: 'chicken_korma', name: 'Chicken Korma', servingSize: 150, servingUnit: 'g', calories: 300, protein: 18, carbs: 10, fat: 22, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'tandoori_chicken', name: 'Tandoori Chicken (1 leg)', servingSize: 150, servingUnit: 'g', calories: 220, protein: 25, carbs: 4, fat: 12, fiber: 0.5, category: 'Indian Non-Veg' },
  { id: 'chicken_tikka', name: 'Chicken Tikka (6 pieces)', servingSize: 150, servingUnit: 'g', calories: 200, protein: 26, carbs: 5, fat: 8, fiber: 0.5, category: 'Indian Non-Veg' },
  { id: 'seekh_kebab', name: 'Seekh Kebab (2 pieces)', servingSize: 100, servingUnit: 'g', calories: 220, protein: 18, carbs: 5, fat: 14, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'mutton_curry', name: 'Mutton Curry (Gosht)', servingSize: 150, servingUnit: 'g', calories: 280, protein: 20, carbs: 8, fat: 19, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'mutton_rogan_josh', name: 'Rogan Josh', servingSize: 150, servingUnit: 'g', calories: 290, protein: 22, carbs: 8, fat: 19, fiber: 1.5, category: 'Indian Non-Veg' },
  { id: 'keema', name: 'Keema (Minced Meat)', servingSize: 150, servingUnit: 'g', calories: 260, protein: 20, carbs: 8, fat: 17, fiber: 1.5, category: 'Indian Non-Veg' },
  { id: 'nihari', name: 'Nihari', servingSize: 200, servingUnit: 'g', calories: 350, protein: 25, carbs: 10, fat: 24, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'fish_curry', name: 'Fish Curry', servingSize: 150, servingUnit: 'g', calories: 180, protein: 18, carbs: 6, fat: 9, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'goan_fish_curry', name: 'Goan Fish Curry', servingSize: 150, servingUnit: 'g', calories: 200, protein: 18, carbs: 6, fat: 12, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'fish_fry', name: 'Fish Fry (1 piece)', servingSize: 100, servingUnit: 'g', calories: 200, protein: 18, carbs: 8, fat: 11, fiber: 0.5, category: 'Indian Non-Veg' },
  { id: 'prawn_masala', name: 'Prawn Masala', servingSize: 150, servingUnit: 'g', calories: 190, protein: 20, carbs: 8, fat: 9, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'egg_curry', name: 'Egg Curry', servingSize: 150, servingUnit: 'g', calories: 200, protein: 12, carbs: 8, fat: 13, fiber: 1.5, category: 'Indian Non-Veg' },
  { id: 'egg_bhurji', name: 'Egg Bhurji (Scrambled)', servingSize: 100, servingUnit: 'g', calories: 160, protein: 11, carbs: 3, fat: 12, fiber: 0.5, category: 'Indian Non-Veg' },
  { id: 'chicken_65', name: 'Chicken 65', servingSize: 150, servingUnit: 'g', calories: 300, protein: 22, carbs: 15, fat: 17, fiber: 1, category: 'Indian Non-Veg' },
  { id: 'pepper_chicken', name: 'Pepper Chicken', servingSize: 150, servingUnit: 'g', calories: 240, protein: 22, carbs: 6, fat: 14, fiber: 1.5, category: 'Indian Non-Veg' },

  // =====================================================
  // INDIAN SNACKS
  // =====================================================
  { id: 'samosa', name: 'Samosa (1 piece)', servingSize: 60, servingUnit: 'g', calories: 180, protein: 3, carbs: 20, fat: 10, fiber: 1.5, category: 'Indian Snack' },
  { id: 'onion_pakora', name: 'Onion Pakora (5 pieces)', servingSize: 80, servingUnit: 'g', calories: 200, protein: 4, carbs: 18, fat: 12, fiber: 2, category: 'Indian Snack' },
  { id: 'paneer_pakora', name: 'Paneer Pakora (4 pieces)', servingSize: 80, servingUnit: 'g', calories: 220, protein: 8, carbs: 14, fat: 15, fiber: 1, category: 'Indian Snack' },
  { id: 'aloo_bonda', name: 'Aloo Bonda (1 piece)', servingSize: 60, servingUnit: 'g', calories: 165, protein: 3, carbs: 18, fat: 9, fiber: 1.5, category: 'Indian Snack' },
  { id: 'kachori', name: 'Kachori (1 piece)', servingSize: 50, servingUnit: 'g', calories: 180, protein: 3.5, carbs: 20, fat: 10, fiber: 1, category: 'Indian Snack' },
  { id: 'vada_pav', name: 'Vada Pav', servingSize: 150, servingUnit: 'g', calories: 290, protein: 6, carbs: 38, fat: 12, fiber: 2.5, category: 'Indian Snack' },
  { id: 'aloo_tikki', name: 'Aloo Tikki (1 piece)', servingSize: 80, servingUnit: 'g', calories: 160, protein: 3, carbs: 22, fat: 7, fiber: 2, category: 'Indian Snack' },
  { id: 'bread_pakora', name: 'Bread Pakora (1 piece)', servingSize: 60, servingUnit: 'g', calories: 175, protein: 4, carbs: 20, fat: 9, fiber: 1, category: 'Indian Snack' },
  { id: 'murukku', name: 'Murukku (Chakli)', servingSize: 30, servingUnit: 'g', calories: 145, protein: 2.5, carbs: 18, fat: 7, fiber: 1, category: 'Indian Snack' },
  { id: 'banana_chips', name: 'Banana Chips', servingSize: 30, servingUnit: 'g', calories: 160, protein: 0.5, carbs: 18, fat: 10, fiber: 1, category: 'Indian Snack' },
  { id: 'mathri', name: 'Mathri (3 pieces)', servingSize: 30, servingUnit: 'g', calories: 140, protein: 2, carbs: 14, fat: 8.5, fiber: 0.5, category: 'Indian Snack' },
  { id: 'namkeen_mix', name: 'Namkeen / Chivda', servingSize: 30, servingUnit: 'g', calories: 150, protein: 3, carbs: 16, fat: 8, fiber: 1.5, category: 'Indian Snack' },
  { id: 'sev', name: 'Sev', servingSize: 30, servingUnit: 'g', calories: 155, protein: 3, carbs: 15, fat: 9, fiber: 1, category: 'Indian Snack' },
  { id: 'khakhra', name: 'Khakhra (2 pieces)', servingSize: 30, servingUnit: 'g', calories: 110, protein: 3, carbs: 18, fat: 3, fiber: 2, category: 'Indian Snack' },
  { id: 'makhana', name: 'Makhana (Roasted Fox Nuts)', servingSize: 30, servingUnit: 'g', calories: 100, protein: 3, carbs: 18, fat: 0.5, fiber: 1.5, category: 'Indian Snack' },
  { id: 'chana_jor_garam', name: 'Chana Jor Garam', servingSize: 30, servingUnit: 'g', calories: 110, protein: 5, carbs: 16, fat: 3, fiber: 2, category: 'Indian Snack' },
  { id: 'masala_peanuts', name: 'Masala Peanuts', servingSize: 30, servingUnit: 'g', calories: 165, protein: 7, carbs: 8, fat: 12, fiber: 2, category: 'Indian Snack' },

  // =====================================================
  // INDIAN STREET FOOD / CHAAT
  // =====================================================
  { id: 'pani_puri', name: 'Pani Puri (6 pieces)', servingSize: 120, servingUnit: 'g', calories: 180, protein: 3, carbs: 30, fat: 5, fiber: 2, category: 'Indian Street Food' },
  { id: 'bhel_puri', name: 'Bhel Puri', servingSize: 100, servingUnit: 'g', calories: 160, protein: 3, carbs: 25, fat: 5, fiber: 2, category: 'Indian Street Food' },
  { id: 'sev_puri', name: 'Sev Puri (4 pieces)', servingSize: 100, servingUnit: 'g', calories: 180, protein: 3, carbs: 24, fat: 8, fiber: 2, category: 'Indian Street Food' },
  { id: 'dahi_puri', name: 'Dahi Puri', servingSize: 120, servingUnit: 'g', calories: 200, protein: 4, carbs: 28, fat: 7, fiber: 2, category: 'Indian Street Food' },
  { id: 'ragda_pattice', name: 'Ragda Pattice', servingSize: 200, servingUnit: 'g', calories: 320, protein: 8, carbs: 44, fat: 12, fiber: 4, category: 'Indian Street Food' },
  { id: 'dahi_vada', name: 'Dahi Vada (2 pieces)', servingSize: 150, servingUnit: 'g', calories: 220, protein: 7, carbs: 28, fat: 8, fiber: 2, category: 'Indian Street Food' },
  { id: 'aloo_chaat', name: 'Aloo Chaat', servingSize: 150, servingUnit: 'g', calories: 200, protein: 4, carbs: 30, fat: 7, fiber: 3, category: 'Indian Street Food' },
  { id: 'papdi_chaat', name: 'Papdi Chaat', servingSize: 150, servingUnit: 'g', calories: 250, protein: 5, carbs: 32, fat: 11, fiber: 2, category: 'Indian Street Food' },
  { id: 'kathi_roll_chicken', name: 'Chicken Kathi Roll', servingSize: 200, servingUnit: 'g', calories: 350, protein: 18, carbs: 35, fat: 15, fiber: 2, category: 'Indian Street Food' },
  { id: 'kathi_roll_paneer', name: 'Paneer Kathi Roll', servingSize: 200, servingUnit: 'g', calories: 380, protein: 14, carbs: 38, fat: 18, fiber: 2, category: 'Indian Street Food' },
  { id: 'momos_steamed', name: 'Steamed Momos (6 pieces)', servingSize: 120, servingUnit: 'g', calories: 180, protein: 8, carbs: 24, fat: 5, fiber: 1, category: 'Indian Street Food' },
  { id: 'momos_fried', name: 'Fried Momos (6 pieces)', servingSize: 120, servingUnit: 'g', calories: 280, protein: 8, carbs: 28, fat: 15, fiber: 1, category: 'Indian Street Food' },
  { id: 'dabeli', name: 'Dabeli', servingSize: 150, servingUnit: 'g', calories: 260, protein: 5, carbs: 38, fat: 10, fiber: 3, category: 'Indian Street Food' },

  // =====================================================
  // INDIAN SWEETS (MITHAI)
  // =====================================================
  { id: 'gulab_jamun', name: 'Gulab Jamun (2 pieces)', servingSize: 80, servingUnit: 'g', calories: 300, protein: 4, carbs: 42, fat: 13, fiber: 0, category: 'Indian Sweet' },
  { id: 'rasgulla', name: 'Rasgulla (2 pieces)', servingSize: 80, servingUnit: 'g', calories: 190, protein: 4, carbs: 36, fat: 3, fiber: 0, category: 'Indian Sweet' },
  { id: 'rasmalai', name: 'Rasmalai (2 pieces)', servingSize: 100, servingUnit: 'g', calories: 250, protein: 6, carbs: 30, fat: 12, fiber: 0, category: 'Indian Sweet' },
  { id: 'jalebi', name: 'Jalebi (3 pieces)', servingSize: 60, servingUnit: 'g', calories: 250, protein: 2, carbs: 40, fat: 9, fiber: 0, category: 'Indian Sweet' },
  { id: 'ladoo_besan', name: 'Besan Ladoo (1 piece)', servingSize: 40, servingUnit: 'g', calories: 200, protein: 4, carbs: 22, fat: 11, fiber: 1, category: 'Indian Sweet' },
  { id: 'ladoo_motichoor', name: 'Motichoor Ladoo (1 piece)', servingSize: 40, servingUnit: 'g', calories: 190, protein: 3, carbs: 24, fat: 9, fiber: 0, category: 'Indian Sweet' },
  { id: 'ladoo_coconut', name: 'Coconut Ladoo (1 piece)', servingSize: 30, servingUnit: 'g', calories: 130, protein: 1.5, carbs: 16, fat: 7, fiber: 1.5, category: 'Indian Sweet' },
  { id: 'barfi_kaju', name: 'Kaju Katli / Barfi (2 pieces)', servingSize: 40, servingUnit: 'g', calories: 200, protein: 4, carbs: 24, fat: 10, fiber: 0.5, category: 'Indian Sweet' },
  { id: 'barfi_milk', name: 'Milk Barfi (1 piece)', servingSize: 30, servingUnit: 'g', calories: 130, protein: 3, carbs: 18, fat: 5, fiber: 0, category: 'Indian Sweet' },
  { id: 'peda', name: 'Peda (1 piece)', servingSize: 25, servingUnit: 'g', calories: 100, protein: 2, carbs: 14, fat: 4, fiber: 0, category: 'Indian Sweet' },
  { id: 'gajar_halwa', name: 'Gajar Ka Halwa', servingSize: 100, servingUnit: 'g', calories: 240, protein: 4, carbs: 32, fat: 11, fiber: 2, category: 'Indian Sweet' },
  { id: 'suji_halwa', name: 'Suji Ka Halwa', servingSize: 100, servingUnit: 'g', calories: 250, protein: 3.5, carbs: 34, fat: 12, fiber: 1, category: 'Indian Sweet' },
  { id: 'moong_dal_halwa', name: 'Moong Dal Halwa', servingSize: 100, servingUnit: 'g', calories: 280, protein: 5, carbs: 30, fat: 16, fiber: 1, category: 'Indian Sweet' },
  { id: 'kheer_rice', name: 'Rice Kheer', servingSize: 100, servingUnit: 'ml', calories: 170, protein: 4, carbs: 26, fat: 5, fiber: 0, category: 'Indian Sweet' },
  { id: 'phirni', name: 'Phirni', servingSize: 100, servingUnit: 'ml', calories: 165, protein: 3.5, carbs: 25, fat: 5.5, fiber: 0, category: 'Indian Sweet' },
  { id: 'rabri', name: 'Rabri', servingSize: 100, servingUnit: 'ml', calories: 230, protein: 6, carbs: 22, fat: 13, fiber: 0, category: 'Indian Sweet' },
  { id: 'mysore_pak', name: 'Mysore Pak (1 piece)', servingSize: 40, servingUnit: 'g', calories: 220, protein: 3, carbs: 20, fat: 15, fiber: 1, category: 'Indian Sweet' },
  { id: 'sandesh', name: 'Sandesh (2 pieces)', servingSize: 50, servingUnit: 'g', calories: 160, protein: 5, carbs: 22, fat: 6, fiber: 0, category: 'Indian Sweet' },
  { id: 'kulfi', name: 'Kulfi (1 stick)', servingSize: 80, servingUnit: 'g', calories: 180, protein: 4, carbs: 22, fat: 8, fiber: 0, category: 'Indian Sweet' },
  { id: 'shrikhand', name: 'Shrikhand', servingSize: 100, servingUnit: 'g', calories: 200, protein: 5, carbs: 28, fat: 8, fiber: 0, category: 'Indian Sweet' },
  { id: 'malpua', name: 'Malpua (1 piece)', servingSize: 60, servingUnit: 'g', calories: 220, protein: 3, carbs: 30, fat: 10, fiber: 0.5, category: 'Indian Sweet' },

  // =====================================================
  // INDIAN DRINKS
  // =====================================================
  { id: 'masala_chai', name: 'Masala Chai (with milk)', servingSize: 200, servingUnit: 'ml', calories: 90, protein: 3, carbs: 12, fat: 3, fiber: 0, category: 'Indian Drink' },
  { id: 'chai_no_sugar', name: 'Chai (without sugar)', servingSize: 200, servingUnit: 'ml', calories: 45, protein: 3, carbs: 4, fat: 2, fiber: 0, category: 'Indian Drink' },
  { id: 'filter_coffee', name: 'Filter Coffee (South Indian)', servingSize: 150, servingUnit: 'ml', calories: 85, protein: 2.5, carbs: 10, fat: 3, fiber: 0, category: 'Indian Drink' },
  { id: 'lassi_sweet', name: 'Sweet Lassi', servingSize: 200, servingUnit: 'ml', calories: 170, protein: 5, carbs: 28, fat: 4, fiber: 0, category: 'Indian Drink' },
  { id: 'lassi_salted', name: 'Salted Lassi', servingSize: 200, servingUnit: 'ml', calories: 85, protein: 5, carbs: 8, fat: 3, fiber: 0, category: 'Indian Drink' },
  { id: 'lassi_mango', name: 'Mango Lassi', servingSize: 200, servingUnit: 'ml', calories: 190, protein: 5, carbs: 32, fat: 4, fiber: 0.5, category: 'Indian Drink' },
  { id: 'chaas_buttermilk', name: 'Chaas / Buttermilk', servingSize: 200, servingUnit: 'ml', calories: 40, protein: 2.5, carbs: 4, fat: 1.5, fiber: 0, category: 'Indian Drink' },
  { id: 'nimbu_pani', name: 'Nimbu Pani (Lemon Water)', servingSize: 200, servingUnit: 'ml', calories: 45, protein: 0.5, carbs: 10, fat: 0, fiber: 0, category: 'Indian Drink' },
  { id: 'jaljeera', name: 'Jaljeera', servingSize: 200, servingUnit: 'ml', calories: 25, protein: 0.5, carbs: 5, fat: 0, fiber: 0, category: 'Indian Drink' },
  { id: 'aam_panna', name: 'Aam Panna', servingSize: 200, servingUnit: 'ml', calories: 65, protein: 0.5, carbs: 15, fat: 0, fiber: 0.5, category: 'Indian Drink' },
  { id: 'thandai', name: 'Thandai', servingSize: 200, servingUnit: 'ml', calories: 200, protein: 5, carbs: 28, fat: 7, fiber: 1, category: 'Indian Drink' },
  { id: 'badam_milk', name: 'Badam Milk', servingSize: 200, servingUnit: 'ml', calories: 180, protein: 6, carbs: 22, fat: 7, fiber: 1, category: 'Indian Drink' },
  { id: 'rose_sharbat', name: 'Rooh Afza / Rose Sharbat', servingSize: 200, servingUnit: 'ml', calories: 90, protein: 0, carbs: 22, fat: 0, fiber: 0, category: 'Indian Drink' },
  { id: 'coconut_water', name: 'Coconut Water', servingSize: 240, servingUnit: 'ml', calories: 46, protein: 1.7, carbs: 9, fat: 0.5, fiber: 2.6, category: 'Indian Drink' },
  { id: 'sugarcane_juice', name: 'Sugarcane Juice', servingSize: 200, servingUnit: 'ml', calories: 140, protein: 0.5, carbs: 34, fat: 0, fiber: 0, category: 'Indian Drink' },
  { id: 'sol_kadhi', name: 'Sol Kadhi', servingSize: 150, servingUnit: 'ml', calories: 65, protein: 1, carbs: 5, fat: 4, fiber: 0.5, category: 'Indian Drink' },

  // =====================================================
  // INDIAN SIDES / ACCOMPANIMENTS
  // =====================================================
  { id: 'raita_boondi', name: 'Boondi Raita', servingSize: 100, servingUnit: 'g', calories: 90, protein: 3, carbs: 10, fat: 4, fiber: 0.5, category: 'Indian Side' },
  { id: 'raita_cucumber', name: 'Cucumber Raita', servingSize: 100, servingUnit: 'g', calories: 60, protein: 3, carbs: 5, fat: 3, fiber: 0.5, category: 'Indian Side' },
  { id: 'mint_chutney', name: 'Mint Chutney (Pudina)', servingSize: 20, servingUnit: 'g', calories: 10, protein: 0.5, carbs: 1.5, fat: 0.2, fiber: 0.5, category: 'Indian Side' },
  { id: 'tamarind_chutney', name: 'Tamarind (Imli) Chutney', servingSize: 20, servingUnit: 'g', calories: 35, protein: 0.3, carbs: 8, fat: 0, fiber: 0.5, category: 'Indian Side' },
  { id: 'mango_pickle', name: 'Mango Pickle (Achaar)', servingSize: 15, servingUnit: 'g', calories: 30, protein: 0.3, carbs: 2, fat: 2.5, fiber: 0.5, category: 'Indian Side' },
  { id: 'lime_pickle', name: 'Lime Pickle', servingSize: 15, servingUnit: 'g', calories: 25, protein: 0.3, carbs: 3, fat: 1.5, fiber: 0.5, category: 'Indian Side' },
  { id: 'papad', name: 'Papad (Roasted, 1 piece)', servingSize: 15, servingUnit: 'g', calories: 48, protein: 3, carbs: 6, fat: 1.5, fiber: 1, category: 'Indian Side' },
  { id: 'papad_fried', name: 'Papad (Fried, 1 piece)', servingSize: 15, servingUnit: 'g', calories: 72, protein: 3, carbs: 6, fat: 4, fiber: 1, category: 'Indian Side' },
  { id: 'kachumber', name: 'Kachumber Salad', servingSize: 100, servingUnit: 'g', calories: 30, protein: 1, carbs: 5, fat: 0.5, fiber: 1.5, category: 'Indian Side' },
  { id: 'onion_salad', name: 'Onion Salad (Laccha)', servingSize: 50, servingUnit: 'g', calories: 20, protein: 0.5, carbs: 4, fat: 0, fiber: 1, category: 'Indian Side' },

  // =====================================================
  // PROTEINS (GENERAL)
  // =====================================================
  { id: 'chicken_breast', name: 'Chicken Breast (Grilled)', servingSize: 100, servingUnit: 'g', calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, category: 'Protein' },
  { id: 'egg_whole', name: 'Egg (Whole, Boiled)', servingSize: 50, servingUnit: 'g', calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8, fiber: 0, category: 'Protein' },
  { id: 'egg_white', name: 'Egg White', servingSize: 33, servingUnit: 'g', calories: 17, protein: 3.6, carbs: 0.2, fat: 0.1, fiber: 0, category: 'Protein' },
  { id: 'paneer', name: 'Paneer (Raw)', servingSize: 100, servingUnit: 'g', calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8, fiber: 0, category: 'Protein' },
  { id: 'tofu', name: 'Tofu (Firm)', servingSize: 100, servingUnit: 'g', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, fiber: 0.3, category: 'Protein' },
  { id: 'salmon', name: 'Salmon Fillet', servingSize: 100, servingUnit: 'g', calories: 208, protein: 20, carbs: 0, fat: 13, fiber: 0, category: 'Protein' },
  { id: 'tuna', name: 'Tuna (Canned)', servingSize: 100, servingUnit: 'g', calories: 116, protein: 26, carbs: 0, fat: 0.8, fiber: 0, category: 'Protein' },
  { id: 'whey_protein', name: 'Whey Protein Scoop', servingSize: 30, servingUnit: 'g', calories: 120, protein: 24, carbs: 3, fat: 1.5, fiber: 0, category: 'Protein' },
  { id: 'greek_yogurt', name: 'Greek Yogurt', servingSize: 170, servingUnit: 'g', calories: 100, protein: 17, carbs: 6, fat: 0.7, fiber: 0, category: 'Protein' },
  { id: 'cottage_cheese', name: 'Cottage Cheese', servingSize: 100, servingUnit: 'g', calories: 98, protein: 11.1, carbs: 3.4, fat: 4.3, fiber: 0, category: 'Protein' },
  { id: 'soya_chunks', name: 'Soya Chunks (Cooked)', servingSize: 50, servingUnit: 'g', calories: 170, protein: 26, carbs: 15, fat: 0.5, fiber: 7, category: 'Protein' },
  { id: 'sprouts_moong', name: 'Moong Sprouts', servingSize: 100, servingUnit: 'g', calories: 30, protein: 3, carbs: 4, fat: 0.2, fiber: 2, category: 'Protein' },

  // =====================================================
  // CARBS (GENERAL)
  // =====================================================
  { id: 'oats', name: 'Oats (Dry)', servingSize: 40, servingUnit: 'g', calories: 152, protein: 5.3, carbs: 27, fat: 2.7, fiber: 4, category: 'Carbs' },
  { id: 'bread_wheat', name: 'Whole Wheat Bread (1 slice)', servingSize: 30, servingUnit: 'g', calories: 69, protein: 3.6, carbs: 11.6, fat: 1, fiber: 1.9, category: 'Carbs' },
  { id: 'bread_white', name: 'White Bread (1 slice)', servingSize: 25, servingUnit: 'g', calories: 65, protein: 2, carbs: 12, fat: 0.8, fiber: 0.6, category: 'Carbs' },
  { id: 'sweet_potato', name: 'Sweet Potato (Baked)', servingSize: 100, servingUnit: 'g', calories: 90, protein: 2, carbs: 20.7, fat: 0.1, fiber: 3.3, category: 'Carbs' },
  { id: 'pasta', name: 'Pasta (Cooked)', servingSize: 100, servingUnit: 'g', calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8, category: 'Carbs' },
  { id: 'corn', name: 'Sweet Corn (Boiled)', servingSize: 100, servingUnit: 'g', calories: 96, protein: 3.4, carbs: 21, fat: 1.5, fiber: 2.4, category: 'Carbs' },
  { id: 'potato_boiled', name: 'Potato (Boiled)', servingSize: 100, servingUnit: 'g', calories: 87, protein: 1.9, carbs: 20, fat: 0.1, fiber: 1.8, category: 'Carbs' },

  // =====================================================
  // FRUITS
  // =====================================================
  { id: 'banana', name: 'Banana', servingSize: 118, servingUnit: 'g', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, fiber: 3.1, category: 'Fruits' },
  { id: 'apple', name: 'Apple', servingSize: 182, servingUnit: 'g', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, fiber: 4.4, category: 'Fruits' },
  { id: 'mango', name: 'Mango (1 cup diced)', servingSize: 165, servingUnit: 'g', calories: 99, protein: 1.4, carbs: 25, fat: 0.6, fiber: 2.6, category: 'Fruits' },
  { id: 'papaya', name: 'Papaya (1 cup)', servingSize: 140, servingUnit: 'g', calories: 55, protein: 0.9, carbs: 14, fat: 0.4, fiber: 2.5, category: 'Fruits' },
  { id: 'guava', name: 'Guava (1 piece)', servingSize: 100, servingUnit: 'g', calories: 68, protein: 2.6, carbs: 14, fat: 1, fiber: 5.4, category: 'Fruits' },
  { id: 'pomegranate', name: 'Pomegranate (1 cup)', servingSize: 174, servingUnit: 'g', calories: 144, protein: 2.9, carbs: 33, fat: 2, fiber: 7, category: 'Fruits' },
  { id: 'watermelon', name: 'Watermelon (1 cup)', servingSize: 152, servingUnit: 'g', calories: 46, protein: 0.9, carbs: 11.5, fat: 0.2, fiber: 0.6, category: 'Fruits' },
  { id: 'chikoo', name: 'Chikoo / Sapodilla (1 piece)', servingSize: 100, servingUnit: 'g', calories: 83, protein: 0.4, carbs: 20, fat: 1.1, fiber: 5.3, category: 'Fruits' },
  { id: 'custard_apple', name: 'Custard Apple / Sitaphal', servingSize: 100, servingUnit: 'g', calories: 94, protein: 2.1, carbs: 24, fat: 0.3, fiber: 4.4, category: 'Fruits' },
  { id: 'jamun', name: 'Jamun (Indian Blackberry)', servingSize: 100, servingUnit: 'g', calories: 60, protein: 0.7, carbs: 14, fat: 0.2, fiber: 0.6, category: 'Fruits' },
  { id: 'lychee', name: 'Lychee (5 pieces)', servingSize: 100, servingUnit: 'g', calories: 66, protein: 0.8, carbs: 17, fat: 0.4, fiber: 1.3, category: 'Fruits' },
  { id: 'orange', name: 'Orange', servingSize: 131, servingUnit: 'g', calories: 62, protein: 1.2, carbs: 15, fat: 0.2, fiber: 3.1, category: 'Fruits' },
  { id: 'grapes', name: 'Grapes (1 cup)', servingSize: 150, servingUnit: 'g', calories: 104, protein: 1.1, carbs: 27, fat: 0.2, fiber: 1.4, category: 'Fruits' },

  // =====================================================
  // FATS & NUTS
  // =====================================================
  { id: 'ghee', name: 'Ghee (1 tbsp)', servingSize: 14, servingUnit: 'g', calories: 123, protein: 0, carbs: 0, fat: 14, fiber: 0, category: 'Fats & Nuts' },
  { id: 'coconut_oil', name: 'Coconut Oil (1 tbsp)', servingSize: 14, servingUnit: 'ml', calories: 121, protein: 0, carbs: 0, fat: 13.5, fiber: 0, category: 'Fats & Nuts' },
  { id: 'mustard_oil', name: 'Mustard Oil (1 tbsp)', servingSize: 14, servingUnit: 'ml', calories: 124, protein: 0, carbs: 0, fat: 14, fiber: 0, category: 'Fats & Nuts' },
  { id: 'olive_oil', name: 'Olive Oil (1 tbsp)', servingSize: 14, servingUnit: 'ml', calories: 119, protein: 0, carbs: 0, fat: 13.5, fiber: 0, category: 'Fats & Nuts' },
  { id: 'almonds', name: 'Almonds (Badam)', servingSize: 28, servingUnit: 'g', calories: 164, protein: 6, carbs: 6, fat: 14, fiber: 3.5, category: 'Fats & Nuts' },
  { id: 'cashews', name: 'Cashews (Kaju)', servingSize: 28, servingUnit: 'g', calories: 157, protein: 5, carbs: 9, fat: 12, fiber: 1, category: 'Fats & Nuts' },
  { id: 'walnuts', name: 'Walnuts (Akhrot)', servingSize: 28, servingUnit: 'g', calories: 185, protein: 4.3, carbs: 4, fat: 18.5, fiber: 1.9, category: 'Fats & Nuts' },
  { id: 'pistachios', name: 'Pistachios (Pista)', servingSize: 28, servingUnit: 'g', calories: 159, protein: 6, carbs: 8, fat: 13, fiber: 3, category: 'Fats & Nuts' },
  { id: 'peanuts', name: 'Peanuts (Moongphali)', servingSize: 28, servingUnit: 'g', calories: 161, protein: 7, carbs: 5, fat: 14, fiber: 2.4, category: 'Fats & Nuts' },
  { id: 'peanut_butter', name: 'Peanut Butter', servingSize: 32, servingUnit: 'g', calories: 190, protein: 7, carbs: 7, fat: 16, fiber: 1.5, category: 'Fats & Nuts' },
  { id: 'flaxseeds', name: 'Flaxseeds (Alsi)', servingSize: 10, servingUnit: 'g', calories: 55, protein: 2, carbs: 3, fat: 4, fiber: 2.8, category: 'Fats & Nuts' },
  { id: 'chia_seeds', name: 'Chia Seeds', servingSize: 15, servingUnit: 'g', calories: 73, protein: 2.5, carbs: 6, fat: 4.5, fiber: 5, category: 'Fats & Nuts' },
  { id: 'avocado', name: 'Avocado (Half)', servingSize: 68, servingUnit: 'g', calories: 114, protein: 1.3, carbs: 6, fat: 10.5, fiber: 4.6, category: 'Fats & Nuts' },
  { id: 'mixed_nuts', name: 'Mixed Nuts', servingSize: 28, servingUnit: 'g', calories: 172, protein: 5, carbs: 7, fat: 15, fiber: 2, category: 'Fats & Nuts' },
  { id: 'dates', name: 'Dates (Khajoor, 3 pieces)', servingSize: 24, servingUnit: 'g', calories: 67, protein: 0.4, carbs: 18, fat: 0, fiber: 1.6, category: 'Fats & Nuts' },
  { id: 'raisins', name: 'Raisins (Kishmish)', servingSize: 20, servingUnit: 'g', calories: 60, protein: 0.6, carbs: 16, fat: 0, fiber: 0.7, category: 'Fats & Nuts' },

  // =====================================================
  // DAIRY
  // =====================================================
  { id: 'milk_whole', name: 'Whole Milk', servingSize: 244, servingUnit: 'ml', calories: 149, protein: 8, carbs: 12, fat: 8, fiber: 0, category: 'Dairy' },
  { id: 'milk_toned', name: 'Toned Milk', servingSize: 244, servingUnit: 'ml', calories: 120, protein: 8, carbs: 12, fat: 4.5, fiber: 0, category: 'Dairy' },
  { id: 'milk_skim', name: 'Skim Milk', servingSize: 244, servingUnit: 'ml', calories: 83, protein: 8.3, carbs: 12.2, fat: 0.2, fiber: 0, category: 'Dairy' },
  { id: 'curd_dahi', name: 'Curd / Dahi (Full Fat)', servingSize: 100, servingUnit: 'g', calories: 60, protein: 3.5, carbs: 5, fat: 3, fiber: 0, category: 'Dairy' },
  { id: 'curd_low_fat', name: 'Curd / Dahi (Low Fat)', servingSize: 100, servingUnit: 'g', calories: 40, protein: 4, carbs: 5, fat: 0.5, fiber: 0, category: 'Dairy' },
  { id: 'cheese_slice', name: 'Cheese Slice (Amul)', servingSize: 20, servingUnit: 'g', calories: 60, protein: 3.5, carbs: 1, fat: 5, fiber: 0, category: 'Dairy' },
  { id: 'mozzarella', name: 'Mozzarella Cheese', servingSize: 28, servingUnit: 'g', calories: 85, protein: 6, carbs: 0.7, fat: 6.3, fiber: 0, category: 'Dairy' },

  // =====================================================
  // GENERAL DRINKS
  // =====================================================
  { id: 'black_coffee', name: 'Black Coffee', servingSize: 240, servingUnit: 'ml', calories: 2, protein: 0.3, carbs: 0, fat: 0, fiber: 0, category: 'Drinks' },
  { id: 'green_tea', name: 'Green Tea', servingSize: 240, servingUnit: 'ml', calories: 2, protein: 0, carbs: 0.5, fat: 0, fiber: 0, category: 'Drinks' },
  { id: 'orange_juice', name: 'Orange Juice (Fresh)', servingSize: 200, servingUnit: 'ml', calories: 90, protein: 1.5, carbs: 21, fat: 0.4, fiber: 0.4, category: 'Drinks' },
  { id: 'protein_shake', name: 'Protein Shake (Whey + Milk)', servingSize: 300, servingUnit: 'ml', calories: 220, protein: 30, carbs: 15, fat: 5, fiber: 0, category: 'Drinks' },

  // =====================================================
  // GENERAL SNACKS
  // =====================================================
  { id: 'protein_bar', name: 'Protein Bar', servingSize: 60, servingUnit: 'g', calories: 220, protein: 20, carbs: 24, fat: 7, fiber: 3, category: 'Snacks' },
  { id: 'dark_chocolate', name: 'Dark Chocolate (85%)', servingSize: 30, servingUnit: 'g', calories: 170, protein: 2.2, carbs: 13, fat: 12, fiber: 3.1, category: 'Snacks' },
  { id: 'biscuit_digestive', name: 'Digestive Biscuit (2 pieces)', servingSize: 30, servingUnit: 'g', calories: 140, protein: 2, carbs: 20, fat: 6, fiber: 1.5, category: 'Snacks' },
  { id: 'biscuit_marie', name: 'Marie Biscuit (4 pieces)', servingSize: 28, servingUnit: 'g', calories: 115, protein: 2, carbs: 20, fat: 3, fiber: 0.5, category: 'Snacks' },
  { id: 'rusk', name: 'Rusk (1 piece)', servingSize: 20, servingUnit: 'g', calories: 80, protein: 1.5, carbs: 14, fat: 2, fiber: 0.5, category: 'Snacks' },
];

export function searchFoodsLocal(query: string): FoodItem[] {
  const q = query.toLowerCase();
  return commonFoods.filter(
    (f) => f.name.toLowerCase().includes(q) ||
           (f.brand && f.brand.toLowerCase().includes(q)) ||
           (f.category && f.category.toLowerCase().includes(q))
  );
}

export function getFoodsByCategory(category: string): FoodItem[] {
  if (category === 'All') return commonFoods;
  return commonFoods.filter((f) => f.category === category);
}
