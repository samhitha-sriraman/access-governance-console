"use client";

import { useState } from "react";
import { Card } from "@/components/enterprise/Card";

type AiSummary = {
  summary: string;
  review_checks: string[];
  suggested_next_step: string;
  generated_at?: string;
};

type RequestAiSummarySectionProps = {
  requestId: string;
  initialSummary: AiSummary | null;
  showWarningWhenEmpty?: boolean;
  onSummaryChange?: (summary: AiSummary) => void;
};

export function RequestAiSummarySection({
  requestId,
  initialSummary,
  showWarningWhenEmpty = false,
  onSummaryChange,
}: RequestAiSummarySectionProps) {
  const [summary, setSummary] = useState<AiSummary | null>(initialSummary);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generateSummary() {
    setError(null);
    setIsGenerating(true);
    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: requestId }),
      });
      const payload = (await response.json()) as AiSummary | { error?: string };
      if (!response.ok) {
        setError(payload && "error" in payload ? payload.error ?? "Failed to generate summary." : "Failed to generate summary.");
        return;
      }
      const next = payload as AiSummary;
      setSummary(next);
      onSummaryChange?.(next);
    } catch {
      setError("Unable to generate AI summary right now.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Card title="AI Summary" subtitle="Compliance-oriented explanation and action checklist.">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={generateSummary}
          disabled={isGenerating}
          className="rounded-xl border border-[#0875e1] bg-[#0875e1] px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#0666c3] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? "Generating..." : "Generate AI Summary"}
        </button>
        {summary?.generated_at ? (
          <p className="text-xs text-slate-500">
            Generated: {new Date(summary.generated_at).toLocaleString()}
          </p>
        ) : null}
      </div>

      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
      {showWarningWhenEmpty && !summary ? (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          AI summary is not generated yet. Generate before approval for an audit-friendly narrative.
        </div>
      ) : null}

      {summary ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary</p>
            <p className="mt-1 text-sm text-slate-700">{summary.summary}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Review Checklist</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {summary.review_checks.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested Next Step</p>
            <p className="mt-1 text-sm text-slate-700">{summary.suggested_next_step}</p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          No AI summary yet. Generate one to capture an audit-friendly assessment.
        </p>
      )}
    </Card>
  );
}
