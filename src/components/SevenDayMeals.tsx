import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, Utensils } from "lucide-react";
import { useState } from "react";
import type { MappedMeal, MappedPlanView } from "@/lib/mapSevenDayPlan";

function mealsForDay(meals: MappedMeal[], dayNumber: number): MappedMeal[] {
  return meals
    .filter((meal) => meal.day_number === dayNumber)
    .sort((a, b) => a.order_in_day - b.order_in_day);
}

export function SevenDayMeals({ view }: { view: MappedPlanView }) {
  const [selectedDay, setSelectedDay] = useState("1");
  const days = Array.from({ length: view.duration_days || 7 }, (_, index) => index + 1);

  if (!view.meals.length) {
    return (
      <div className="text-center py-12">
        <Utensils className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
        <p className="text-muted-foreground">
          {view.incomplete_reason || "No meals planned for this plan."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {view.incomplete_reason && (
        <p className="text-sm text-muted-foreground">{view.incomplete_reason}</p>
      )}
      <Tabs value={selectedDay} onValueChange={setSelectedDay}>
        <TabsList className="mb-6 flex flex-wrap h-auto">
          {days.map((day) => (
            <TabsTrigger key={day} value={day.toString()}>
              Day {day}
            </TabsTrigger>
          ))}
        </TabsList>
        {days.map((day) => {
          const meals = mealsForDay(view.meals, day);
          return (
            <TabsContent key={day} value={day.toString()}>
              <div className="space-y-4">
                {meals.length > 0 ? (
                  meals.map((meal) => (
                    <div
                      key={meal.id}
                      className="p-6 rounded-2xl bg-gradient-to-br from-primary/5 to-accent/5 border border-border/50"
                    >
                      <div className="flex items-start justify-between mb-4 gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            <Badge variant="outline">{meal.meal_type}</Badge>
                            {meal.recipe_missing && <Badge variant="secondary">Recipe pending</Badge>}
                            {meal.validation_failed && <Badge variant="secondary">Needs review</Badge>}
                            {meal.cooking_time_minutes !== undefined && (
                              <span className="text-sm text-muted-foreground">
                                {meal.cooking_time_minutes} min
                              </span>
                            )}
                            {meal.meal_time && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="w-4 h-4" />
                                <span>{meal.meal_time}</span>
                              </div>
                            )}
                          </div>
                          <h3 className="text-xl font-semibold mb-2">{meal.food_dish}</h3>
                        </div>
                        {meal.calories !== undefined && (
                          <div className="text-right">
                            <p className="text-2xl font-bold text-primary">{meal.calories}</p>
                            <p className="text-xs text-muted-foreground">calories</p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        {meal.protein_g !== undefined && (
                          <div>
                            <p className="text-xs text-muted-foreground">Protein</p>
                            <p className="font-medium">{meal.protein_g}g</p>
                          </div>
                        )}
                        {meal.carbs_g !== undefined && (
                          <div>
                            <p className="text-xs text-muted-foreground">Carbs</p>
                            <p className="font-medium">{meal.carbs_g}g</p>
                          </div>
                        )}
                        {meal.fat_g !== undefined && (
                          <div>
                            <p className="text-xs text-muted-foreground">Fat</p>
                            <p className="font-medium">{meal.fat_g}g</p>
                          </div>
                        )}
                      </div>

                      {meal.portion && (
                        <div className="mb-3">
                          <p className="text-xs text-muted-foreground mb-1">Foods</p>
                          <p className="text-sm">{meal.portion}</p>
                        </div>
                      )}

                      {meal.ingredients && meal.ingredients.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-muted-foreground mb-1">Ingredients</p>
                          <ul className="text-sm list-disc pl-5 space-y-1">
                            {meal.ingredients.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {meal.cooking_steps && meal.cooking_steps.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-muted-foreground mb-1">Method</p>
                          <ol className="text-sm list-decimal pl-5 space-y-1">
                            {meal.cooking_steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {meal.notes && (
                        <div className="mt-3 p-3 rounded-xl bg-muted/50">
                          <p className="text-sm">{meal.notes}</p>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <Utensils className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground">No meals planned for this day</p>
                  </div>
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
