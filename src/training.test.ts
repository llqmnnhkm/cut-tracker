import { describe, expect, it } from 'vitest';
import { dayPlan, targetsFor } from './rules';
import { emptyStore } from './store';
import { isLightWeek, mealsFor, trainingWeek } from './training';
import { buildChecklist } from './workout';

const list = (date: string, store = emptyStore()) => buildChecklist(dayPlan(store, date));
const details = (date: string, store = emptyStore()) =>
  Object.fromEntries(list(date, store).groups.flatMap((g) => g.items.map((i) => [i.id, i.detail])));

describe('training plan', () => {
  it('starts on Tuesday 29 Dec with pull day and runs a fixed week', () => {
    const days = ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'];
    expect(days.map((d) => dayPlan(emptyStore(), d).session)).toEqual(['pull', 'walk', 'legs', 'upper', 'long-walk', 'rest', 'push']);
    expect(dayPlan(emptyStore(), '2026-12-28').week).toBeNull();
  });

  it('follows the chosen rest day', () => {
    const store = emptyStore();
    store.settings.restDay = 5;
    expect(dayPlan(store, '2027-01-01').session).toBe('rest');
    expect(dayPlan(store, '2027-01-02').session).toBe('push');
  });

  it('builds up week by week', () => {
    expect(details('2026-12-29')).toMatchObject({ 'pull-ups': '5 × 5', 'slow-pull-ups': '3 × 3', 'knee-raises': '3 × 10' });
    expect(details('2027-01-04')).toMatchObject({ 'push-ups': '5 × 17', 'pike-push-ups': '3 × 10', plank: '3 × 40 sec' });
    expect(details('2027-01-12')).toMatchObject({ 'pull-ups': '6 × 5' });
    expect(details('2027-01-14')).toMatchObject({ squats: '5 × 17', lunges: '3 × 12 each leg' });
    expect(details('2027-01-18')).toMatchObject({ 'push-ups': '3 × 17' });
    expect(details('2027-01-26')).toMatchObject({ 'pull-ups': '5 × 6' });
    expect(details('2027-01-13')).toMatchObject({ walk: '50 min' });
    expect(details('2027-01-23')).toMatchObject({ 'long-walk': '60 min' });
    expect(details('2027-01-30')).toMatchObject({ 'long-walk': '75 min' });
    expect(isLightWeek(trainingWeek('2027-01-24'))).toBe(true);
    expect(isLightWeek(trainingWeek('2027-01-25'))).toBe(false);
  });

  it('eases off for pain and tiredness', () => {
    const store = emptyStore();
    store.days['2026-12-30'] = { flags: { fatigue: true } };
    store.days['2026-12-31'] = { flags: { fatigue: true } };
    expect(details('2026-12-31', store)).toMatchObject({ squats: '2 × 15' });
    store.days['2026-12-31'] = { flags: { pain: true } };
    expect(list('2026-12-31', store).groups).toEqual([]);
    expect(dayPlan(store, '2026-12-31').steps).toBe(5000);
  });

  it('sets the food targets from the meals, with a potato on hard days', () => {
    expect(targetsFor('2026-12-29')).toEqual({ kcal: 1750, protein: 155, carbs: 148, fat: 55 });
    expect(targetsFor('2026-12-31')!.kcal).toBe(1880);
    expect(mealsFor('legs')[2].name).toContain('potato');
    expect(targetsFor('2026-12-31', { training: { kcal: 2000, protein: 1, carbs: 1, fat: 1 } })!.kcal).toBe(2000);
    for (const s of ['push', 'pull', 'walk', 'legs', 'upper', 'long-walk', 'rest'] as const) expect(JSON.stringify(mealsFor(s))).not.toContain('undefined');
  });
});
