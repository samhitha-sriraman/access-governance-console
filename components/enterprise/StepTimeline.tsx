type StepTimelineItem = {
  label: string;
  description?: string;
  state?: "done" | "active" | "upcoming";
};

type StepTimelineProps = {
  steps: StepTimelineItem[];
};

const stateClass: Record<NonNullable<StepTimelineItem["state"]>, string> = {
  done: "bg-emerald-500",
  active: "bg-slate-700",
  upcoming: "bg-slate-300",
};

export function StepTimeline({ steps }: StepTimelineProps) {
  return (
    <ol className="space-y-3">
      {steps.map((step, index) => {
        const state = step.state ?? "upcoming";
        return (
          <li key={`${step.label}-${index}`} className="flex gap-3">
            <span className={`mt-1 h-2.5 w-2.5 rounded-full ${stateClass[state]}`} />
            <div>
              <p className="text-sm font-medium text-slate-800">{step.label}</p>
              {step.description ? <p className="text-xs text-slate-500">{step.description}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
