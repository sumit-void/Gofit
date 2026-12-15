# GoFit - Your Complete Fitness Companion

An all-in-one fitness tracking app built with Expo/React Native. Track gym workouts, runs, nutrition, and more with a premium dark theme design.

## Features

### Gym Tracking
- Pre-built workout templates (Push/Pull/Legs/Upper Body)
- Start empty workouts and add exercises on the fly
- 70+ exercises across 12 muscle groups
- Set/rep/weight logging with completion tracking
- Rest timer with adjustable intervals
- Personal Records (PR) tracking with estimated 1RM
- Workout history with volume stats

### Run Tracking
- GPS-based distance and pace tracking
- Real-time stats: distance, pace, speed, calories
- Pause/resume functionality
- Run history with detailed metrics

### Nutrition
- Calorie and macro tracking (protein, carbs, fat)
- Meal sections: breakfast, lunch, dinner, snack
- 45+ common foods including Indian cuisine
- USDA FoodData Central search for 300k+ foods
- Barcode scanner via OpenFoodFacts API
- Manual food entry with custom foods
- Water intake tracking with quick-add buttons

### Profile & Tools
- BMI, BMR/TDEE, and 1RM calculators
- Body weight logging and history
- Customizable daily targets (calories, macros, water)
- Activity streak tracking
- Weekly activity visualization

### Design
- Premium dark theme with green accent
- Gradient components and glassmorphism cards
- Smooth animations and haptic feedback
- Responsive layout for mobile and web

## Tech Stack

- **Framework**: Expo SDK 58 + React Native
- **Language**: TypeScript
- **Navigation**: Expo Router (file-based)
- **State**: Zustand with AsyncStorage persistence
- **Backend**: Supabase (optional, schema included)
- **APIs**: USDA FoodData Central, OpenFoodFacts
- **UI**: Custom design system with @expo/vector-icons

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npx expo start

# Run on web
npx expo start --web
```

## Supabase Setup (Optional)

1. Create a project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in the SQL Editor
3. Copy `.env.example` to `.env` and add your credentials
4. Enable Google OAuth in Authentication > Providers

## Project Structure

```
src/
  app/           # Expo Router screens
    (auth)/      # Login screen
    (tabs)/      # Main tab navigation (Dashboard, Gym, Run, Nutrition, Profile)
    food/        # Barcode scanner
  components/    # Reusable UI components
    ui/          # Design system (Card, Button, ProgressRing, etc.)
  lib/           # Business logic
    store.ts     # Zustand state management
    theme.ts     # Design tokens
    types.ts     # TypeScript types
    calculators.ts
    api/         # API clients (USDA, OpenFoodFacts)
    supabase.ts  # Supabase client
  data/          # Static data
    exercises.ts # 70+ exercise library
    foods.ts     # Common foods database
supabase/
  schema.sql     # Database schema with RLS
```

## License

MIT
