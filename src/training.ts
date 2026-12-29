// The training and eating plan that starts on 29 Dec 2026. A week is fixed: each session
// sits a set number of days after the rest day, and meals follow the session.

import { daysBetween, weekdayIndex } from './dates';
import type { Macros, SessionId } from './plan';

export const TRAINING_START = '2026-12-29';
const FIRST_MONDAY = '2027-01-04';

export const inTraining = (date: string) => date >= TRAINING_START;

const WEEK: SessionId[] = ['rest', 'push', 'pull', 'walk', 'legs', 'upper', 'long-walk'];

export const weekSession = (date: string, restDay: number): SessionId => WEEK[(weekdayIndex(date) - restDay + 7) % 7];

// 0 is the short first week, then weeks run Monday to Sunday.
export const trainingWeek = (date: string) => (date < FIRST_MONDAY ? 0 : Math.floor(daysBetween(FIRST_MONDAY, date) / 7) + 1);

// The fourth week is lighter, then every fourth after it.
export const isLightWeek = (week: number) => week % 4 === 3;

export type StrengthId = 'push' | 'pull' | 'legs' | 'upper';

interface Move {
  id: string;
  name: string;
  sets: number;
  reps?: number; // grows by 2 from the second week
  fixed?: string; // a hold, or reps that stay the same
  each?: string;
  key?: 'pull-ups' | 'extra-set';
  rest?: number;
  easier?: string;
}

const PULL_REST = 180;
export const SET_REST = 120;

const MOVES: Record<StrengthId, Move[]> = {
  push: [
    { id: 'push-ups', name: 'Push ups', sets: 5, reps: 15, key: 'extra-set', easier: 'Easier: hands on a sturdy table or sofa.' },
    { id: 'pike-push-ups', name: 'Pike push ups', sets: 3, reps: 8 },
    { id: 'plank', name: 'Plank', sets: 3, fixed: '40 sec' },
  ],
  pull: [
    { id: 'pull-ups', name: 'Pull ups', sets: 5, key: 'pull-ups', rest: PULL_REST, easier: 'Easier: use a band, or lower slowly.' },
    { id: 'slow-pull-ups', name: 'Slow lowering pull ups', sets: 3, fixed: '3', rest: PULL_REST },
    { id: 'knee-raises', name: 'Hanging knee raises', sets: 3, reps: 10 },
  ],
  legs: [
    { id: 'squats', name: 'Squats', sets: 4, reps: 15, key: 'extra-set' },
    { id: 'lunges', name: 'Lunges', sets: 3, reps: 10, each: ' each leg' },
    { id: 'glute-bridges', name: 'Glute bridges', sets: 3, reps: 15 },
    { id: 'calf-raises', name: 'Calf raises', sets: 3, reps: 20 },
  ],
  upper: [
    { id: 'push-ups', name: 'Push ups', sets: 4, reps: 15, key: 'extra-set', easier: 'Easier: hands on a sturdy table or sofa.' },
    { id: 'pull-ups', name: 'Pull ups', sets: 4, key: 'pull-ups', rest: PULL_REST, easier: 'Easier: use a band, or lower slowly.' },
    { id: 'side-plank', name: 'Side plank', sets: 3, fixed: '30 sec each side' },
  ],
};

export interface PlannedMove {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rest: number;
  easier?: string;
}

// Week 1 adds reps, week 2 adds a set to the main moves, week 4 swaps the extra pull up
// set for an extra rep. Lighter weeks, and tired days, halve the sets.
export function movesFor(session: StrengthId, week: number, light: boolean): PlannedMove[] {
  return MOVES[session].map((m) => {
    const pullUpReps = week >= 4 ? 6 : 5;
    const extraSet = m.key === 'extra-set' ? week >= 2 : m.key === 'pull-ups' && (week === 2 || week === 3);
    const sets = m.sets + (extraSet ? 1 : 0);
    const reps = m.key === 'pull-ups' ? `${pullUpReps}` : (m.fixed ?? `${m.reps! + (week >= 1 ? 2 : 0)}${m.each ?? ''}`);
    return { id: m.id, name: m.name, sets: light ? Math.ceil(sets / 2) : sets, reps, rest: m.rest ?? SET_REST, easier: m.easier };
  });
}

export const walkMinutes = (session: 'walk' | 'long-walk', week: number) => (session === 'walk' ? (week >= 2 ? 50 : 45) : week >= 4 ? 75 : 60);

export const WEEKLY_STEPS = 8000;
export const EASY_STEPS = 5000;

export const PAIN_ADVICE = `Leg day and walks are off today, and steps drop to ${EASY_STEPS.toLocaleString('en-US')}. Get persistent pain checked.`;
export const FATIGUE_ADVICE = 'Two days of this in a row halves your sets. Eat an extra cup of rice today.';

export interface PlannedMeal extends Macros {
  id: string;
  slot: string;
  name: string;
}

const LUNCH: Partial<Record<SessionId, string>> = {
  push: 'Ayam bakar',
  pull: 'Ayam kicap and ginger',
  walk: 'Steamed chicken',
  legs: 'Black pepper chicken',
  upper: 'Ayam bakar',
  'long-walk': 'Ayam kunyit',
  rest: 'Steamed chicken',
};

const DINNER: Partial<Record<SessionId, string>> = {
  push: 'Chicken soup',
  pull: 'Grilled chicken',
  walk: 'Chicken soup',
  legs: 'Tom yam chicken',
  upper: 'Stir fried chicken',
  'long-walk': 'Chicken soup',
  rest: 'Tom yam chicken',
};

// Rice once a day, at lunch. Legs and the long walk get a potato at dinner. Figures are estimates.
export function mealsFor(session: SessionId): PlannedMeal[] {
  const potato = session === 'legs' || session === 'long-walk';
  return [
    { id: 'plan-breakfast', slot: 'Breakfast', name: '3 eggs, 1 banana', kcal: 320, protein: 19, carbs: 28, fat: 15 },
    { id: 'plan-lunch', slot: 'Lunch', name: `${LUNCH[session]} 200 g, 1.5 cups rice, 2 cups salad`, kcal: 740, protein: 66, carbs: 76, fat: 16 },
    {
      id: 'plan-dinner',
      slot: 'Dinner',
      name: `${DINNER[session]} 200 g, 3 to 4 cups salad${potato ? ', 1 potato' : ''}`,
      kcal: potato ? 590 : 460,
      protein: potato ? 65 : 62,
      carbs: potato ? 42 : 12,
      fat: 16,
    },
    { id: 'plan-snack', slot: 'Snack', name: '1 glass of milk, 1 fruit', kcal: 230, protein: 8, carbs: 32, fat: 8 },
  ];
}

export const mealTargets = (session: SessionId): Macros =>
  mealsFor(session).reduce((t, m) => ({ kcal: t.kcal + m.kcal, protein: t.protein + m.protein, carbs: t.carbs + m.carbs, fat: t.fat + m.fat }), {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });

export const MEALS_NOTE =
  'Chicken is cooked weight, no skin. About 1 tablespoon of oil in the whole day. Have cooked greens like kailan or sawi instead of salad 2 or 3 times a week.';

export const TRAINING_WATER_NOTE = '2.5 to 3 L today, spread out.';

