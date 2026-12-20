import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Calendar,
  TrendingUp,
  Leaf,
  Heart,
  Download,
  Loader2,
  Utensils,
} from "lucide-react";
import { platformPlanApi } from "@/lib/platform-api";
import { mapMealPlanToView, type MappedPlanView } from "@/lib/mapSevenDayPlan";
import { SevenDayMeals } from "@/components/SevenDayMeals";
import { toast } from "sonner";

interface DietPlan {
  id?: string;
  name: string;
  description?: string;
  duration_days: number;
  status?: string;
  target_calories?: number;
  target_protein_g?: number;
  target_carbs_g?: number;
  target_fat_g?: number;
  diet_type?: string;
  dosha_type?: string;
  nutrition_from_constraints: boolean;
  view: MappedPlanView;
}

const DietPlanView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(() => {
    if (id) {
      fetchPlanData(id); // UUID string
    }
  }, [id]);

  const fetchPlanData = async (planId: string) => {
    try {
      setIsLoading(true);
      const data = await platformPlanApi.getById(planId);
      const view = mapMealPlanToView(data.meal_plan);
      const average = view.average_daily;
      const mappedPlan: DietPlan = {
        id: data.id,
        name: `Diet Plan v${data.plan_version || 1}`,
        description: `Created ${new Date(data.created_at).toLocaleDateString()}`,
        duration_days: view.duration_days || 7,
        status: data.status || "active",
        target_calories: data.constraints_snapshot?.calories_target || average?.calories,
        target_protein_g: data.constraints_snapshot?.protein_g || average?.protein_g,
        target_carbs_g: data.constraints_snapshot?.carbs_g || average?.carbs_g,
        target_fat_g: data.constraints_snapshot?.fat_g || average?.fat_g,
        diet_type: data.constraints_snapshot?.diet_type,
        nutrition_from_constraints: Boolean(
          data.constraints_snapshot?.calories_target ||
            data.constraints_snapshot?.protein_g ||
            data.constraints_snapshot?.carbs_g ||
            data.constraints_snapshot?.fat_g
        ),
        view,
      };
      setPlan(mappedPlan);
    } catch (error: any) {
      console.error("Failed to fetch diet plan:", error);
      toast.error(error.message || "Failed to load diet plan");
      navigate(-1);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      toast.loading("Exporting diet plan as PDF...", { id: "export" });

      if (!plan) {
        throw new Error("No plan data available");
      }

      const failedMeals = plan.view.meals.filter((meal) => meal.validation_failed || meal.recipe_missing);
      let allowPartial = false;
      if (failedMeals.length > 0) {
        allowPartial = confirm(
          `${failedMeals.length} meal(s) have missing or failed recipes. Export a partial PDF anyway?`
        );
        if (!allowPartial) {
          toast.error("PDF export cancelled until recipes are reviewed", { id: "export" });
          return;
        }
      }
      const blob = await platformPlanApi.exportPdf(plan.id || "", allowPartial);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `diet-plan-${plan.name?.replace(/\s+/g, "-")}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Diet plan PDF exported successfully!", { id: "export" });
    } catch (error: any) {
      console.error("Failed to export diet plan:", error);
      toast.error(error.message || "Failed to export diet plan", { id: "export" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-semibold">Diet plan not found</h2>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="rounded-xl"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-primary">{plan.name}</h1>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={plan.status === "active" ? "default" : "secondary"}>
                {plan.status || "active"}
              </Badge>
              <div className="flex items-center gap-2">
                <Button onClick={handleExportPdf} variant="default" className="rounded-xl">
                  <Download className="w-4 h-4 mr-2" />
                  Export PDF
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Plan Overview */}
        <div className="wellness-card wellness-gradient">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="text-lg font-semibold">{plan.duration_days} days</p>
              </div>
            </div>

            {plan.target_calories && (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary/10">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Daily Calories</p>
                  <p className="text-lg font-semibold">{plan.target_calories}</p>
                </div>
              </div>
            )}

            {plan.diet_type && (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary/10">
                  <Leaf className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Diet Type</p>
                  <p className="text-lg font-semibold capitalize">{plan.diet_type}</p>
                </div>
              </div>
            )}

            {plan.dosha_type && (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary/10">
                  <Heart className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Dosha Type</p>
                  <p className="text-lg font-semibold">{plan.dosha_type}</p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10">
                <Utensils className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Meals</p>
                <p className="text-lg font-semibold">{plan.view.meals.length}</p>
              </div>
            </div>
          </div>

          {/* Nutritional Targets */}
          {(plan.target_protein_g || plan.target_carbs_g || plan.target_fat_g) && (
            <div className="mt-6 pt-6 border-t border-border/50">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                {plan.nutrition_from_constraints ? "Daily Nutritional Targets" : "Average daily nutrition"}
              </h3>
              <div className="grid grid-cols-3 gap-4">
                {plan.target_protein_g && (
                  <div className="p-3 rounded-xl bg-primary/10">
                    <p className="text-xs text-muted-foreground">Protein</p>
                    <p className="text-lg font-semibold text-primary">
                      {plan.target_protein_g}g
                    </p>
                  </div>
                )}
                {plan.target_carbs_g && (
                  <div className="p-3 rounded-xl bg-accent/20">
                    <p className="text-xs text-muted-foreground">Carbs</p>
                    <p className="text-lg font-semibold text-accent-foreground">
                      {plan.target_carbs_g}g
                    </p>
                  </div>
                )}
                {plan.target_fat_g && (
                  <div className="p-3 rounded-xl bg-secondary">
                    <p className="text-xs text-muted-foreground">Fat</p>
                    <p className="text-lg font-semibold text-secondary-foreground">
                      {plan.target_fat_g}g
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {plan.view.meals.some((meal) => meal.validation_failed || meal.recipe_missing) && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {plan.view.meals.filter((meal) => meal.validation_failed || meal.recipe_missing).length} meal(s) need recipe review before sharing.
          </div>
        )}

        {/* Meal Plan Tabs */}
        <div className="wellness-card">
          <h2 className="text-2xl font-semibold mb-6">Meal Plan</h2>
          <SevenDayMeals view={plan.view} />
        </div>
      </main>
    </div>
  );
};

export default DietPlanView;

