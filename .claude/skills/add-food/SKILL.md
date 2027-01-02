---
name: add-food
description: Add or correct foods in GoFit's built-in list. Use when asked to add a dish, a cuisine or a snack, or to fix calories or protein.
---

# Add foods

Foods live in `src/data/foods.ts`. Read the entries around the place you are adding to, and match them.

1. Search first, including other spellings (`grep -i "poha\|pohe" src/data/foods.ts`). Correct an entry instead of adding a second one.
2. Use one serving people really eat and recognise: one roti, one katori, one plate. Write the grams.
3. Get the numbers from a source you can name, such as USDA FoodData Central or the Indian Food Composition Tables. If you can only estimate, tell the user which ones are estimates.
4. Check the sum: `4 × protein + 4 × carbs + 9 × fat` should be within about 15% of the calories.
5. Use an existing category. An `id` must be unique and must never change, because favourites use it.
6. If people say it another way ("anda", "chawal"), teach `src/lib/foodText.ts`, and add the sentence to its test.
7. Milk, nuts, gluten, egg and meat are found by name in `src/lib/foodFacts.ts`. Check that the new name is understood, because someone with an allergy relies on it.

Finish with the `check` skill.
