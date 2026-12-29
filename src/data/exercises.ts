import { Exercise } from '../lib/types';

export const exercises: Exercise[] = [
  // CHEST
  { id: 'bench_press', name: 'Bench Press', muscleGroup: 'chest', equipment: 'barbell', type: 'strength' },
  { id: 'incline_bench', name: 'Incline Bench Press', muscleGroup: 'chest', equipment: 'barbell', type: 'strength' },
  { id: 'decline_bench', name: 'Decline Bench Press', muscleGroup: 'chest', equipment: 'barbell', type: 'strength' },
  { id: 'db_bench', name: 'Dumbbell Bench Press', muscleGroup: 'chest', equipment: 'dumbbell', type: 'strength' },
  { id: 'incline_db', name: 'Incline DB Press', muscleGroup: 'chest', equipment: 'dumbbell', type: 'strength' },
  { id: 'chest_fly', name: 'Cable Fly', muscleGroup: 'chest', equipment: 'cable', type: 'strength' },
  { id: 'pec_deck', name: 'Pec Deck', muscleGroup: 'chest', equipment: 'machine', type: 'strength' },
  { id: 'pushup', name: 'Push Up', muscleGroup: 'chest', equipment: 'bodyweight', type: 'strength' },
  { id: 'dips_chest', name: 'Dips (Chest)', muscleGroup: 'chest', equipment: 'bodyweight', type: 'strength' },

  // BACK
  { id: 'deadlift', name: 'Deadlift', muscleGroup: 'back', equipment: 'barbell', type: 'strength' },
  { id: 'barbell_row', name: 'Barbell Row', muscleGroup: 'back', equipment: 'barbell', type: 'strength' },
  { id: 'pullup', name: 'Pull Up', muscleGroup: 'back', equipment: 'bodyweight', type: 'strength' },
  { id: 'chinup', name: 'Chin Up', muscleGroup: 'back', equipment: 'bodyweight', type: 'strength' },
  { id: 'lat_pulldown', name: 'Lat Pulldown', muscleGroup: 'back', equipment: 'cable', type: 'strength' },
  { id: 'seated_row', name: 'Seated Cable Row', muscleGroup: 'back', equipment: 'cable', type: 'strength' },
  { id: 'db_row', name: 'Dumbbell Row', muscleGroup: 'back', equipment: 'dumbbell', type: 'strength' },
  { id: 'tbar_row', name: 'T-Bar Row', muscleGroup: 'back', equipment: 'barbell', type: 'strength' },
  { id: 'face_pull', name: 'Face Pull', muscleGroup: 'back', equipment: 'cable', type: 'strength' },

  // SHOULDERS
  { id: 'ohp', name: 'Overhead Press', muscleGroup: 'shoulders', equipment: 'barbell', type: 'strength' },
  { id: 'db_shoulder_press', name: 'DB Shoulder Press', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },
  { id: 'lateral_raise', name: 'Lateral Raise', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },
  { id: 'front_raise', name: 'Front Raise', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },
  { id: 'rear_delt_fly', name: 'Rear Delt Fly', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },
  { id: 'arnold_press', name: 'Arnold Press', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },
  { id: 'upright_row', name: 'Upright Row', muscleGroup: 'shoulders', equipment: 'barbell', type: 'strength' },
  { id: 'shrugs', name: 'Shrugs', muscleGroup: 'shoulders', equipment: 'dumbbell', type: 'strength' },

  // BICEPS
  { id: 'barbell_curl', name: 'Barbell Curl', muscleGroup: 'biceps', equipment: 'barbell', type: 'strength' },
  { id: 'db_curl', name: 'Dumbbell Curl', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'strength' },
  { id: 'hammer_curl', name: 'Hammer Curl', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'strength' },
  { id: 'preacher_curl', name: 'Preacher Curl', muscleGroup: 'biceps', equipment: 'barbell', type: 'strength' },
  { id: 'cable_curl', name: 'Cable Curl', muscleGroup: 'biceps', equipment: 'cable', type: 'strength' },
  { id: 'concentration_curl', name: 'Concentration Curl', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'strength' },
  { id: 'incline_curl', name: 'Incline DB Curl', muscleGroup: 'biceps', equipment: 'dumbbell', type: 'strength' },

  // TRICEPS
  { id: 'tricep_pushdown', name: 'Tricep Pushdown', muscleGroup: 'triceps', equipment: 'cable', type: 'strength' },
  { id: 'overhead_ext', name: 'Overhead Tricep Extension', muscleGroup: 'triceps', equipment: 'cable', type: 'strength' },
  { id: 'skullcrusher', name: 'Skull Crusher', muscleGroup: 'triceps', equipment: 'barbell', type: 'strength' },
  { id: 'close_grip_bench', name: 'Close Grip Bench', muscleGroup: 'triceps', equipment: 'barbell', type: 'strength' },
  { id: 'dips_tricep', name: 'Dips (Tricep)', muscleGroup: 'triceps', equipment: 'bodyweight', type: 'strength' },
  { id: 'kickback', name: 'Tricep Kickback', muscleGroup: 'triceps', equipment: 'dumbbell', type: 'strength' },

  // LEGS
  { id: 'squat', name: 'Barbell Squat', muscleGroup: 'legs', equipment: 'barbell', type: 'strength' },
  { id: 'front_squat', name: 'Front Squat', muscleGroup: 'legs', equipment: 'barbell', type: 'strength' },
  { id: 'leg_press', name: 'Leg Press', muscleGroup: 'legs', equipment: 'machine', type: 'strength' },
  { id: 'leg_extension', name: 'Leg Extension', muscleGroup: 'legs', equipment: 'machine', type: 'strength' },
  { id: 'leg_curl', name: 'Leg Curl', muscleGroup: 'legs', equipment: 'machine', type: 'strength' },
  { id: 'romanian_dl', name: 'Romanian Deadlift', muscleGroup: 'legs', equipment: 'barbell', type: 'strength' },
  { id: 'lunges', name: 'Lunges', muscleGroup: 'legs', equipment: 'dumbbell', type: 'strength' },
  { id: 'bulgarian_split', name: 'Bulgarian Split Squat', muscleGroup: 'legs', equipment: 'dumbbell', type: 'strength' },
  { id: 'hack_squat', name: 'Hack Squat', muscleGroup: 'legs', equipment: 'machine', type: 'strength' },
  { id: 'goblet_squat', name: 'Goblet Squat', muscleGroup: 'legs', equipment: 'dumbbell', type: 'strength' },

  // GLUTES
  { id: 'hip_thrust', name: 'Hip Thrust', muscleGroup: 'glutes', equipment: 'barbell', type: 'strength' },
  { id: 'glute_bridge', name: 'Glute Bridge', muscleGroup: 'glutes', equipment: 'bodyweight', type: 'strength' },
  { id: 'cable_kickback', name: 'Cable Kickback', muscleGroup: 'glutes', equipment: 'cable', type: 'strength' },
  { id: 'sumo_deadlift', name: 'Sumo Deadlift', muscleGroup: 'glutes', equipment: 'barbell', type: 'strength' },

  // ABS
  { id: 'crunch', name: 'Crunch', muscleGroup: 'abs', equipment: 'bodyweight', type: 'strength' },
  { id: 'plank', name: 'Plank', muscleGroup: 'abs', equipment: 'bodyweight', type: 'strength' },
  { id: 'leg_raise', name: 'Hanging Leg Raise', muscleGroup: 'abs', equipment: 'bodyweight', type: 'strength' },
  { id: 'cable_crunch', name: 'Cable Crunch', muscleGroup: 'abs', equipment: 'cable', type: 'strength' },
  { id: 'russian_twist', name: 'Russian Twist', muscleGroup: 'abs', equipment: 'bodyweight', type: 'strength' },
  { id: 'ab_wheel', name: 'Ab Wheel Rollout', muscleGroup: 'abs', equipment: 'other', type: 'strength' },
  { id: 'mountain_climber', name: 'Mountain Climbers', muscleGroup: 'abs', equipment: 'bodyweight', type: 'cardio' },

  // CALVES
  { id: 'calf_raise_standing', name: 'Standing Calf Raise', muscleGroup: 'calves', equipment: 'machine', type: 'strength' },
  { id: 'calf_raise_seated', name: 'Seated Calf Raise', muscleGroup: 'calves', equipment: 'machine', type: 'strength' },

  // FOREARMS
  { id: 'wrist_curl', name: 'Wrist Curl', muscleGroup: 'forearms', equipment: 'barbell', type: 'strength' },
  { id: 'reverse_curl', name: 'Reverse Curl', muscleGroup: 'forearms', equipment: 'barbell', type: 'strength' },
  { id: 'farmers_walk', name: "Farmer's Walk", muscleGroup: 'forearms', equipment: 'dumbbell', type: 'strength' },

  // CARDIO
  { id: 'treadmill', name: 'Treadmill', muscleGroup: 'cardio', equipment: 'machine', type: 'cardio' },
  { id: 'cycling', name: 'Stationary Bike', muscleGroup: 'cardio', equipment: 'machine', type: 'cardio' },
  { id: 'rowing', name: 'Rowing Machine', muscleGroup: 'cardio', equipment: 'machine', type: 'cardio' },
  { id: 'elliptical', name: 'Elliptical', muscleGroup: 'cardio', equipment: 'machine', type: 'cardio' },
  { id: 'stairclimber', name: 'Stair Climber', muscleGroup: 'cardio', equipment: 'machine', type: 'cardio' },
  { id: 'jump_rope', name: 'Jump Rope', muscleGroup: 'cardio', equipment: 'other', type: 'cardio' },
  { id: 'burpees', name: 'Burpees', muscleGroup: 'full_body', equipment: 'bodyweight', type: 'plyometric' },
];

export const muscleGroupLabels: Record<string, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  legs: 'Legs',
  glutes: 'Glutes',
  abs: 'Abs',
  forearms: 'Forearms',
  calves: 'Calves',
  full_body: 'Full Body',
  cardio: 'Cardio',
};

export const muscleGroupIcons: Record<string, string> = {
  chest: 'body',
  back: 'body',
  shoulders: 'body',
  biceps: 'arm-flex',
  triceps: 'arm-flex',
  legs: 'walk',
  glutes: 'body',
  abs: 'body',
  forearms: 'hand-left',
  calves: 'walk',
  full_body: 'body',
  cardio: 'heart',
};

export function getExercisesByMuscle(group: string): Exercise[] {
  return exercises.filter((e) => e.muscleGroup === group);
}

export function searchExercises(query: string): Exercise[] {
  const q = query.toLowerCase();
  return exercises.filter(
    (e) => e.name.toLowerCase().includes(q) || e.muscleGroup.includes(q) || e.equipment.includes(q)
  );
}
