import { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { AyurvedaAssessment } from "@/components/AyurvedaAssessment";
import { QuestionnaireSection } from "@/lib/platform-api";
import { Loader2 } from "lucide-react";

interface DoshaQuizStepProps {
  sections: QuestionnaireSection[];
  answers: Record<string, string | string[]>;
  setAnswers: Dispatch<SetStateAction<Record<string, string | string[]>>>;
  skipped: boolean;
  onSkip: () => void;
  onResume: () => void;
  loading?: boolean;
}

export const DoshaQuizStep = ({
  sections,
  answers,
  setAnswers,
  skipped,
  onSkip,
  onResume,
  loading = false,
}: DoshaQuizStepProps) => {
  if (skipped) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/40 p-6 space-y-3">
          <h3 className="text-lg font-semibold">Dosha Quiz skipped</h3>
          <p className="text-sm text-muted-foreground">
            This client will continue without Ayurveda quiz answers. NCP step 8 will be skipped
            unless quiz data is added later.
          </p>
          <Button type="button" variant="outline" onClick={onResume}>
            Take Dosha Quiz instead
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-muted/30 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          The Dosha Quiz is optional for now. You can skip it and continue creating the client.
        </p>
        <Button type="button" variant="outline" onClick={onSkip}>
          Skip Dosha Quiz
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <AyurvedaAssessment sections={sections} answers={answers} setAnswers={setAnswers} />
      )}
    </div>
  );
};
