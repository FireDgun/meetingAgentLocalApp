import { Gavel, ArrowUpRight, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MeetingAnalysis } from "@shared/types";

const priorityColors: Record<string, string> = {
  high: "text-red-400 bg-red-500/10 border-red-500/20",
  medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  low: "text-green-400 bg-green-500/10 border-green-500/20",
};

export default function InsightsPanel({ analysis }: { analysis: MeetingAnalysis }) {
  const { t } = useTranslation();
  const hasDecisions = analysis.decisions && analysis.decisions.length > 0;
  const hasFollowUps = analysis.follow_ups && analysis.follow_ups.length > 0;

  if (!hasDecisions && !hasFollowUps) {
    return (
      <div className="glass-card p-8 text-center">
        <p className="text-gray-500 text-sm">{t("meeting.noInsights")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Decisions */}
      {hasDecisions && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-4">
            <Gavel className="w-4 h-4 text-accent" />
            {t("meeting.decisionsMade")}
          </h3>
          <ul className="space-y-4">
            {analysis.decisions!.map((decision, i) => (
              <li key={i} className="border-l-2 border-accent/30 pl-4">
                <p className="text-sm text-gray-300 font-medium">
                  {typeof decision === "string" ? decision : decision.text}
                </p>
                {typeof decision !== "string" && (
                  <>
                    {decision.context && (
                      <p className="text-xs text-gray-500 mt-1">{decision.context}</p>
                    )}
                    {decision.participants && decision.participants.length > 0 && (
                      <div className="flex gap-1.5 mt-2">
                        {decision.participants.map((p, j) => (
                          <span
                            key={j}
                            className="px-2 py-0.5 bg-surface-hover text-gray-400 text-xs rounded-full"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Follow-ups */}
      {hasFollowUps && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-4">
            <ArrowUpRight className="w-4 h-4 text-accent" />
            {t("meeting.followUps")}
          </h3>
          <ul className="space-y-3">
            {analysis.follow_ups!.map((followUp, i) => {
              const text = typeof followUp === "string" ? followUp : followUp.text;
              const owner = typeof followUp === "string" ? null : followUp.owner;
              const priority = typeof followUp === "string" ? null : followUp.priority;

              return (
                <li key={i} className="flex items-start gap-3">
                  {priority && (
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded-full border shrink-0 mt-0.5 ${
                        priorityColors[priority] || priorityColors.medium
                      }`}
                    >
                      {priority}
                    </span>
                  )}
                  <div className="flex-1">
                    <p className="text-sm text-gray-300">{text}</p>
                    {owner && (
                      <p className="text-xs text-gray-500 mt-1">
                        {t("meeting.owner") + ":"} <span className="text-gray-400">{owner}</span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
