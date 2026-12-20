import assert from "node:assert/strict";
import { mapMealPlanToView } from "./mapSevenDayPlan.ts";

const sevenDayPlan = {
  plan_duration_days: 7,
  nutrition_summary: {
    average_daily: { calories: 2194.94, protein_g: 100.66, carbs_g: 287.14, fat_g: 65.8 },
  },
  days: {
    day_1: {
      day_number: 1,
      day_name: "Sunday",
      meals: {
        lunch: {
          meal_name: "lunch",
          recipe: {
            dish_name: "Rajmah Barley Khichdi",
            ingredients: ["Rajmah — 83.9 g", "Barley — 126.7 g"],
            cooking_steps: ["Soak", "Simmer"],
            serving_instructions: "Serve hot",
            approx_cooking_time_minutes: 35,
          },
          validation: { is_valid: false, validation_failed: true, warnings: ["Missing foods"] },
          allocated_foods: [
            { display_name: "Rajmah", quantity_g: 83.9, nutrition: { calories: 250, protein_g: 15.9, carbs_g: 41.6, fat_g: 1.4 } },
            { display_name: "Barley", quantity_g: 126.7, nutrition: { calories: 400, protein_g: 13.9, carbs_g: 77.7, fat_g: 1.6 } },
          ],
        },
        breakfast: {
          meal_name: "breakfast",
          allocated_foods: [
            { display_name: "Ragi", quantity_g: 30, nutrition: { calories: 100, protein_g: 3, carbs_g: 20, fat_g: 1 } },
          ],
        },
      },
    },
  },
};

const mapped = mapMealPlanToView({ seven_day_plan: sevenDayPlan });
assert.equal(mapped.source, "seven_day_plan");
assert.equal(mapped.meals.length, 2);
assert.equal(mapped.meals[0].meal_type, "Breakfast");
assert.equal(mapped.meals[1].food_dish, "Rajmah Barley Khichdi");
assert.equal(mapped.meals[1].calories, 650);
assert.equal(mapped.meals[1].protein_g, 29.8);
assert.equal(mapped.meals[1].validation_failed, true);
assert.equal(mapped.meals[1].cooking_time_minutes, 35);
assert.equal(mapped.meals[0].recipe_missing, true);
assert.match(mapped.meals[1].portion || "", /Rajmah — 83.9 g/);
assert.equal(mapped.average_daily?.calories, 2194.9);

const allocationOnly = mapMealPlanToView({
  meal_allocation: {
    days: {
      day_2: {
        day_number: 2,
        meals: {
          dinner: {
            allocated_foods: [{ display_name: "Paneer", quantity_g: 35, nutrition: { calories: 100, protein_g: 7, carbs_g: 1, fat_g: 8 } }],
          },
        },
      },
    },
  },
});
assert.equal(allocationOnly.source, "meal_allocation");
assert.equal(allocationOnly.meals[0].day_number, 2);
assert.equal(allocationOnly.meals[0].food_dish, "Paneer");
assert.match(allocationOnly.incomplete_reason || "", /recipes have not been generated/);

const interventionOnly = mapMealPlanToView({
  category_wise_foods: { cereal: [{ food_id: "A001" }] },
});
assert.equal(interventionOnly.source, "none");
assert.equal(interventionOnly.meals.length, 0);
assert.match(interventionOnly.incomplete_reason || "", /category food lists/);

console.log("mapSevenDayPlan tests passed");
