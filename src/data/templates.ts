import { colors } from '../lib/theme';
import { WorkoutTemplate } from '../lib/types';

const defaultTemplates: WorkoutTemplate[] = [
  {
    id: 'push', name: 'Push Day', color: colors.accent.green, icon: 'body',
    exercises: [
      { exerciseId: 'bench_press', exerciseName: 'Bench Press', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'incline_db', exerciseName: 'Incline DB Press', defaultSets: 3, defaultReps: 10, defaultWeight: 20 },
      { exerciseId: 'ohp', exerciseName: 'Overhead Press', defaultSets: 3, defaultReps: 8, defaultWeight: 40 },
      { exerciseId: 'lateral_raise', exerciseName: 'Lateral Raise', defaultSets: 3, defaultReps: 15, defaultWeight: 8 },
      { exerciseId: 'tricep_pushdown', exerciseName: 'Tricep Pushdown', defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
    ],
  },
  {
    id: 'pull', name: 'Pull Day', color: colors.brand.blue, icon: 'body',
    exercises: [
      { exerciseId: 'deadlift', exerciseName: 'Deadlift', defaultSets: 4, defaultReps: 5, defaultWeight: 100 },
      { exerciseId: 'barbell_row', exerciseName: 'Barbell Row', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'lat_pulldown', exerciseName: 'Lat Pulldown', defaultSets: 3, defaultReps: 10, defaultWeight: 50 },
      { exerciseId: 'face_pull', exerciseName: 'Face Pull', defaultSets: 3, defaultReps: 15, defaultWeight: 15 },
      { exerciseId: 'barbell_curl', exerciseName: 'Barbell Curl', defaultSets: 3, defaultReps: 10, defaultWeight: 25 },
    ],
  },
  {
    id: 'legs', name: 'Leg Day', color: colors.status.warning, icon: 'walk',
    exercises: [
      { exerciseId: 'squat', exerciseName: 'Barbell Squat', defaultSets: 4, defaultReps: 8, defaultWeight: 80 },
      { exerciseId: 'romanian_dl', exerciseName: 'Romanian Deadlift', defaultSets: 3, defaultReps: 10, defaultWeight: 60 },
      { exerciseId: 'leg_press', exerciseName: 'Leg Press', defaultSets: 3, defaultReps: 12, defaultWeight: 120 },
      { exerciseId: 'leg_curl', exerciseName: 'Leg Curl', defaultSets: 3, defaultReps: 12, defaultWeight: 40 },
      { exerciseId: 'calf_raise_standing', exerciseName: 'Standing Calf Raise', defaultSets: 4, defaultReps: 15, defaultWeight: 60 },
    ],
  },
  {
    id: 'upper', name: 'Upper Body', color: '#8B5CF6', icon: 'body',
    exercises: [
      { exerciseId: 'bench_press', exerciseName: 'Bench Press', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'barbell_row', exerciseName: 'Barbell Row', defaultSets: 4, defaultReps: 8, defaultWeight: 60 },
      { exerciseId: 'db_shoulder_press', exerciseName: 'DB Shoulder Press', defaultSets: 3, defaultReps: 10, defaultWeight: 16 },
      { exerciseId: 'db_curl', exerciseName: 'Dumbbell Curl', defaultSets: 3, defaultReps: 10, defaultWeight: 12 },
      { exerciseId: 'tricep_pushdown', exerciseName: 'Tricep Pushdown', defaultSets: 3, defaultReps: 12, defaultWeight: 25 },
    ],
  },
];

export const gymTemplates = (custom: WorkoutTemplate[]): WorkoutTemplate[] =>
  [...defaultTemplates.filter((d) => !custom.some((t) => t.id === d.id)), ...custom];
