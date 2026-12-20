/**
 * Maps the stored NCP meal plan into a flat meal list.
 *
 * Source of truth: platform_diet_plans.meal_plan.seven_day_plan
 * Shape: { days: { day_1: { meals: { breakfast: { recipe, allocated_foods, validation } } } } }
 */

export interface MappedMeal {
  id: string;
  day_number: number;
  day_name?: string;
  meal_type: string;
  order_in_day: number;
  meal_time: string;
  food_dish: string;
  portion?: string;
  notes?: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  ingredients?: string[];
  cooking_steps?: string[];
  serving_instructions?: string;
  cooking_time_minutes?: number;
  recipe_missing?: boolean;
  validation_failed?: boolean;
}

export interface DailyNutrition {
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
}

export interface MappedPlanView {
  duration_days: number;
  meals: MappedMeal[];
  average_daily?: DailyNutrition;
  source: "seven_day_plan" | "meal_allocation" | "none";
  incomplete_reason?: string;
}

const MEAL_ORDER = [
  "early_morning",
  "breakfast",
  "mid_morning",
  "snack1",
  "snack",
  "lunch",
  "snack2",
  "evening",
  "evening_snack",
  "dinner",
  "snack3",
  "bedtime",
];

type LooseRecord = Record<string, any>;

function asRecord(value: unknown): LooseRecord | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as LooseRecord;
  }
  return null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function mealOrder(mealName: string): number {
  const index = MEAL_ORDER.indexOf(mealName.toLowerCase());
  return index === -1 ? MEAL_ORDER.length : index;
}

function dayNumberFromKey(dayKey: string, dayData: LooseRecord): number {
  if (typeof dayData.day_number === "number" && dayData.day_number > 0) {
    return dayData.day_number;
  }
  const match = /^day_(\d+)$/i.exec(dayKey);
  return match ? Number(match[1]) : 0;
}

function nutritionOf(food: LooseRecord): LooseRecord {
  return asRecord(food.nutrition) || {};
}

function sumFoods(foods: LooseRecord[]): DailyNutrition {
  const totals = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  let sawAny = false;
  for (const food of foods) {
    const nutrition = nutritionOf(food);
    for (const key of Object.keys(totals) as Array<keyof typeof totals>) {
      const value = Number(nutrition[key]);
      if (Number.isFinite(value)) {
        totals[key] += value;
        sawAny = true;
      }
    }
  }
  if (!sawAny) return {};
  return {
    calories: round1(totals.calories),
    protein_g: round1(totals.protein_g),
    carbs_g: round1(totals.carbs_g),
    fat_g: round1(totals.fat_g),
  };
}

function portionOf(foods: LooseRecord[]): string | undefined {
  const parts = foods
    .map((food) => {
      const name = food.display_name || food.food_id;
      if (!name) return null;
      const grams = Number(food.quantity_g);
      return Number.isFinite(grams) ? `${name} — ${round1(grams)} g` : String(name);
    })
    .filter(Boolean);
  return parts.length ? parts.join("; ") : undefined;
}

function notesOf(meal: LooseRecord, recipe: LooseRecord | null): string | undefined {
  const validation = asRecord(meal.validation);
  const warnings = Array.isArray(validation?.warnings) ? validation.warnings : [];
  const pieces: string[] = [];
  if (!recipe) {
    pieces.push("Recipe pending. Allocated foods are shown below.");
  } else if (validation?.validation_failed || validation?.is_valid === false) {
    pieces.push("Recipe needs review.");
  }
  if (warnings.length) {
    pieces.push(warnings.join(" "));
  }
  if (recipe?.serving_instructions) {
    pieces.push(String(recipe.serving_instructions));
  }
  return pieces.length ? pieces.join(" ") : undefined;
}

function mapMeal(
  dayKey: string,
  dayData: LooseRecord,
  mealName: string,
  meal: LooseRecord,
  order: number
): MappedMeal {
  const recipe = asRecord(meal.recipe);
  const foods = Array.isArray(meal.allocated_foods) ? meal.allocated_foods : [];
  const totals = asRecord(meal.total_nutrition) || sumFoods(foods);
  const dayNumber = dayNumberFromKey(dayKey, dayData);
  const dish =
    recipe?.dish_name ||
    recipe?.name ||
    foods.map((food: LooseRecord) => food.display_name).filter(Boolean).join(", ") ||
    titleCase(mealName);

  return {
    id: `${dayKey}-${mealName}`,
    day_number: dayNumber,
    day_name: dayData.day_name,
    meal_type: titleCase(meal.meal_name || mealName),
    order_in_day: order,
    meal_time: "",
    food_dish: String(dish),
    portion: portionOf(foods),
    notes: notesOf(meal, recipe),
    calories: Number.isFinite(Number(totals.calories)) ? round1(Number(totals.calories)) : undefined,
    protein_g: Number.isFinite(Number(totals.protein_g)) ? round1(Number(totals.protein_g)) : undefined,
    carbs_g: Number.isFinite(Number(totals.carbs_g)) ? round1(Number(totals.carbs_g)) : undefined,
    fat_g: Number.isFinite(Number(totals.fat_g)) ? round1(Number(totals.fat_g)) : undefined,
    ingredients: Array.isArray(recipe?.ingredients) ? recipe.ingredients.map(String) : undefined,
    cooking_steps: Array.isArray(recipe?.cooking_steps) ? recipe.cooking_steps.map(String) : undefined,
    serving_instructions: recipe?.serving_instructions ? String(recipe.serving_instructions) : undefined,
    cooking_time_minutes: Number.isFinite(Number(recipe?.approx_cooking_time_minutes))
      ? Number(recipe?.approx_cooking_time_minutes)
      : undefined,
    recipe_missing: !recipe,
    validation_failed: Boolean(asRecord(meal.validation)?.validation_failed || asRecord(meal.validation)?.is_valid === false),
  };
}

function mapDays(days: LooseRecord): MappedMeal[] {
  const meals: MappedMeal[] = [];
  for (const [dayKey, rawDay] of Object.entries(days)) {
    const dayData = asRecord(rawDay);
    if (!dayData) continue;
    const rawMeals = asRecord(dayData.meals) || {};
    const mealNames = Object.keys(rawMeals).sort((a, b) => mealOrder(a) - mealOrder(b));
    mealNames.forEach((mealName, index) => {
      const meal = asRecord(rawMeals[mealName]);
      if (!meal) return;
      meals.push(mapMeal(dayKey, dayData, mealName, meal, index + 1));
    });
  }
  return meals.sort((a, b) => a.day_number - b.day_number || a.order_in_day - b.order_in_day);
}

function averageDaily(source: LooseRecord | null): DailyNutrition | undefined {
  const summary = asRecord(source?.nutrition_summary);
  const average = asRecord(summary?.average_daily);
  if (!average) return undefined;
  const result: DailyNutrition = {};
  for (const key of ["calories", "protein_g", "carbs_g", "fat_g"] as const) {
    const value = Number(average[key]);
    if (Number.isFinite(value)) result[key] = round1(value);
  }
  return Object.keys(result).length ? result : undefined;
}

export function mapMealPlanToView(mealPlan: unknown): MappedPlanView {
  const plan = asRecord(mealPlan);
  if (!plan) {
    return {
      duration_days: 7,
      meals: [],
      source: "none",
      incomplete_reason: "No meal plan was saved.",
    };
  }

  const sevenDay = asRecord(plan.seven_day_plan);
  const allocation = asRecord(plan.meal_allocation);
  const directDays = asRecord(plan.days);

  if (sevenDay?.days) {
    const meals = mapDays(sevenDay.days);
    return {
      duration_days: Number(sevenDay.plan_duration_days) || 7,
      meals,
      average_daily: averageDaily(sevenDay),
      source: "seven_day_plan",
    };
  }

  if (allocation?.days) {
    const meals = mapDays(allocation.days);
    return {
      duration_days: Number(allocation.plan_duration_days) || 7,
      meals,
      average_daily: averageDaily(allocation),
      source: "meal_allocation",
      incomplete_reason: "Foods are allocated, but recipes have not been generated for this plan version.",
    };
  }

  if (directDays) {
    return {
      duration_days: Number(plan.plan_duration_days) || 7,
      meals: mapDays(directDays),
      average_daily: averageDaily(plan),
      source: "seven_day_plan",
    };
  }

  if (plan.category_wise_foods) {
    return {
      duration_days: 7,
      meals: [],
      source: "none",
      incomplete_reason:
        "This plan version only has category food lists from Food Intervention. Meals and recipes were saved on a later plan version.",
    };
  }

  return {
    duration_days: 7,
    meals: [],
    source: "none",
    incomplete_reason: "This plan has no allocated meals.",
  };
}
