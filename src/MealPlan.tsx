import { fmt } from './components';
import { MEALS_NOTE, inTraining, mealsFor, type PlannedMeal } from './training';
import { dayPlan } from './rules';
import { updateDay, type Store } from './store';

// The day's planned meals, each logged with one tap.
export function MealPlan({ store, date }: { store: Store; date: string }) {
  if (!inTraining(date)) return null;
  const logged = new Set((store.days[date]?.meals ?? []).map((m) => m.id));

  const toggle = ({ slot, name, ...meal }: PlannedMeal) =>
    updateDay(date, (d) => {
      const meals = d.meals ?? [];
      return {
        ...d,
        meals: meals.some((m) => m.id === meal.id) ? meals.filter((m) => m.id !== meal.id) : [...meals, { ...meal, name: `${slot}: ${name}` }],
      };
    });

  return (
    <section class="panel">
      <h3>Meals</h3>
      <p class="muted-text">Tap Ate it to log a meal. Log anything different on the Log tab.</p>
      <ul>
        {mealsFor(dayPlan(store, date).session).map((m) => {
          const on = logged.has(m.id);
          return (
            <li class="meal plan-meal" key={m.id}>
              <div>
                <span class="meal-name">{m.slot}</span>
                <span class="plan-meal-food">{m.name}</span>
                <span class="meal-macros num">
                  {fmt(m.kcal)} kcal · P {m.protein} · C {m.carbs} · F {m.fat}
                </span>
              </div>
              <button type="button" class={on ? 'chip chip-on' : 'chip'} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Log'} ${m.slot}`} onClick={() => toggle(m)}>
                {on ? 'Logged' : 'Ate it'}
              </button>
            </li>
          );
        })}
      </ul>
      <p class="muted-text">{MEALS_NOTE}</p>
    </section>
  );
}
