import { FileText, ListChecks, Tag, HelpCircle, CheckCircle2, Circle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MeetingAnalysis } from "@shared/types";

export default function SummaryPanel({ analysis }: { analysis: MeetingAnalysis }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      {/* Summary */}
      {analysis.summary && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
            <FileText className="w-4 h-4 text-accent" />
            {t("meeting.summary")}
          </h3>
          <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">{analysis.summary}</p>
        </div>
      )}

      {/* Key Topics */}
      {analysis.key_topics && analysis.key_topics.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
            <Tag className="w-4 h-4 text-accent" />
            {t("meeting.keyTopics")}
          </h3>
          <div className="flex flex-wrap gap-2">
            {analysis.key_topics.map((topic, i) => (
              <span
                key={i}
                className="px-3 py-1 bg-accent/10 text-accent text-xs font-medium rounded-full border border-accent/20"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Items */}
      {analysis.action_items && analysis.action_items.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
            <ListChecks className="w-4 h-4 text-accent" />
            {t("meeting.actionItems")}
          </h3>
          <ul className="space-y-3">
            {analysis.action_items.map((item, i) => {
              // Support both old format (plain string) and new format (object with text/assignee/deadline)
              const text = typeof item === "string" ? item : item.text;
              const assignee = typeof item === "string" ? null : item.assignee;
              const deadline = typeof item === "string" ? null : item.deadline;

              return (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                  <span className="w-5 h-5 rounded-full bg-accent/10 text-accent text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div>
                    <span>{text}</span>
                    {(assignee || deadline) && (
                      <div className="flex gap-3 mt-1">
                        {assignee && (
                          <span className="text-xs text-gray-500">
                            {t("meeting.assignee") + ":"} <span className="text-gray-400">{assignee}</span>
                          </span>
                        )}
                        {deadline && (
                          <span className="text-xs text-gray-500">
                            {t("meeting.due") + ":"} <span className="text-gray-400">{deadline}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Questions */}
      {analysis.questions && analysis.questions.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
            <HelpCircle className="w-4 h-4 text-accent" />
            {t("meeting.questionsRaised")}
          </h3>
          <ul className="space-y-2">
            {analysis.questions.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                {(q as any).answered ? (
                  <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-gray-600 shrink-0 mt-0.5" />
                )}
                <span>
                  <span className="text-white font-medium">{q.speaker}:</span> {q.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
