import { adviseLift } from '../coach';
import { computeGymPRs } from '../stats';
import type { Workout, WorkoutExercise } from '../types';
import { forget, generateId, removeFrom, today } from './helpers';
import type { AppState, GetState, SetState } from './types';

export const gymActions = (set: SetState, get: GetState) => {
  /** Changes the exercises of the workout in progress, if there is one, and saves. */
  const edit = (change: (exercises: WorkoutExercise[]) => WorkoutExercise[]) => {
    set((s) => (s.activeWorkout ? { activeWorkout: { ...s.activeWorkout, exercises: change(s.activeWorkout.exercises) } } : {}));
    get().saveData();
  };
  const editSets = (exerciseIdx: number, change: (sets: WorkoutExercise['sets']) => WorkoutExercise['sets']) =>
    edit((exercises) => exercises.map((ex, i) => (i === exerciseIdx ? { ...ex, sets: change(ex.sets) } : ex)));

  return {
    startWorkout: (name, template) => {
      const exercises: WorkoutExercise[] = template
        ? template.exercises.map((e) => {
            const advice = adviseLift(e.exerciseId, get().workouts, today(), {
              weight: e.defaultWeight, reps: e.defaultReps, sets: e.defaultSets, beginner: get().profile.level !== 'experienced',
            });
            return {
              id: generateId(),
              exerciseId: e.exerciseId,
              exerciseName: e.exerciseName,
              sets: Array.from({ length: Math.max(advice.sets, e.defaultSets) }, () => ({
                id: generateId(), weight: advice.weight, reps: advice.reps, completed: false,
              })),
            };
          })
        : [];
      set({
        activeWorkout: {
          id: generateId(),
          name,
          date: today(),
          startTime: new Date().toISOString(),
          exercises,
        },
      });
      get().saveData();
    },

    addExerciseToWorkout: (exercise) => edit((exercises) => [...exercises, exercise]),
    removeExercise: (exerciseIdx) => edit((exercises) => exercises.filter((_, i) => i !== exerciseIdx)),

    updateSet: (exerciseIdx, setIdx, updates) =>
      editSets(exerciseIdx, (sets) => sets.map((st, i) => (i === setIdx ? { ...st, ...updates } : st))),
    removeSet: (exerciseIdx, setIdx) => editSets(exerciseIdx, (sets) => sets.filter((_, i) => i !== setIdx)),
    addSet: (exerciseIdx) => editSets(exerciseIdx, (sets) => {
      const last = sets[sets.length - 1];
      return [...sets, { id: generateId(), weight: last?.weight ?? 0, reps: last?.reps ?? 10, completed: false }];
    }),

    completeWorkout: () => {
      const { activeWorkout, workouts, personalRecords } = get();
      if (!activeWorkout) return null;
      const completed: Workout = {
        ...activeWorkout,
        endTime: new Date().toISOString(),
        exercises: activeWorkout.exercises
          .map((e) => ({ ...e, sets: e.sets.filter((st) => st.completed) }))
          .filter((e) => e.sets.length > 0),
      };
      const next = [completed, ...workouts];
      const newPRs = computeGymPRs(next);
      const beaten = newPRs.filter((pr) => {
        const old = personalRecords.find((p) => p.exerciseId === pr.exerciseId);
        return !old || pr.estimated1RM > old.estimated1RM;
      });
      set({ workouts: next, activeWorkout: null, restEndsAt: null });
      get().refreshDerived();
      return {
        id: completed.id,
        prs: beaten.map((p) => `${p.exerciseName}: ${p.weight}kg × ${p.reps}`),
        badges: [],
      };
    },

    cancelWorkout: () => {
      set({ activeWorkout: null, restEndsAt: null });
      get().saveData();
    },

    deleteWorkout: (id) => {
      forget(set, get, id);
      set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) }));
      get().refreshDerived();
    },

    saveTemplate: (template) => {
      set((s) => ({
        templates: s.templates.some((t) => t.id === template.id)
          ? s.templates.map((t) => (t.id === template.id ? template : t))
          : [...s.templates, template],
      }));
      get().saveData();
    },
    deleteTemplate: (id) => removeFrom(set, get, 'templates', id),
    setRestTimer: (seconds) => {
      set({ restTimerSeconds: seconds });
      get().saveData();
    },
  } satisfies Partial<AppState>;
};
