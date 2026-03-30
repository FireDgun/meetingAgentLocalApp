import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, FileText, ListChecks, Tag, BarChart3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { MeetingDetail, SentimentPoint, SpeakerStat } from "@shared/types";

const PIE_COLORS = ["#7c3aed", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

type Tab = "summary" | "transcript" | "emotions" | "insights";

const priorityColors: Record<string, string> = {
  high: "text-red-400 bg-red-500/10 border-red-500/20",
  medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  low: "text-green-400 bg-green-500/10 border-green-500/20",
};

export default function RecordingDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [tab, setTab] = useState<Tab>("summary");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !window.electronAPI) return;

    let cancelled = false;

    const fetchDetail = async (): Promise<boolean> => {
      try {
        const result = await window.electronAPI.getMeetingDetail(id);
        if (!cancelled && result.success && result.meeting) {
          setMeeting(result.meeting);
          setLoading(false);
          return true;
        }
      } catch { /* ignore */ }
      return false;
    };

    const poll = async () => {
      const result = await window.electronAPI.pollStatus(id);
      if (cancelled) return;
      if (result.status === "ready") {
        await fetchDetail();
      } else if (result.status === "error") {
        setLoading(false);
      }
    };

    // Try fetching detail immediately (might already be ready)
    fetchDetail().then((found) => {
      if (!found && !cancelled) {
        poll(); // Start polling if not ready yet
      }
    });

    const interval = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [id]);

  const tabs: { key: Tab; label: string; icon: typeof FileText }[] = [
    { key: "summary", label: t("recording.summary"), icon: FileText },
    { key: "insights", label: t("recording.insights"), icon: ListChecks },
    { key: "transcript", label: t("recording.transcript"), icon: FileText },
    { key: "emotions", label: t("recording.emotions"), icon: BarChart3 },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("common.back")}
        </button>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold">
            {meeting?.title || t("recording.meetingAnalysis")}
          </h1>
          {meeting?.analysis?.meeting_type && (
            <span className="px-2.5 py-0.5 bg-accent/10 text-accent text-xs font-medium rounded-full border border-accent/20">
              {t(`meetingTypes.${meeting.analysis.meeting_type}`, meeting.analysis.meeting_type)}
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-12 h-12 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-gray-400 text-sm">{t("recording.processing")}</p>
          <p className="text-gray-600 text-xs">{t("recording.processingTime")}</p>
        </div>
      ) : !meeting ? (
        <div className="glass-card p-8 text-center text-gray-500">
          {t("recording.notAvailable")}
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-1 bg-surface-elevated p-1 rounded-xl w-fit">
            {tabs.map((tabItem) => {
              const Icon = tabItem.icon;
              return (
                <button
                  key={tabItem.key}
                  onClick={() => setTab(tabItem.key)}
                  className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    tab === tabItem.key
                      ? "bg-accent text-white"
                      : "text-gray-400 hover:text-white hover:bg-surface-hover"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tabItem.label}
                </button>
              );
            })}
          </div>

          {/* Content */}
          {tab === "summary" && meeting.analysis && (
            <div className="space-y-4">
              {meeting.analysis.summary && (
                <div className="glass-card p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                    <FileText className="w-4 h-4 text-accent" />
                    {t("recording.summary")}
                  </h3>
                  <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">
                    {meeting.analysis.summary}
                  </p>
                </div>
              )}

              {meeting.analysis.key_topics && (
                <div className="glass-card p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                    <Tag className="w-4 h-4 text-accent" />
                    {t("recording.keyTopics")}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {meeting.analysis.key_topics.map((topic, i) => (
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

              {meeting.analysis.action_items && (
                <div className="glass-card p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
                    <ListChecks className="w-4 h-4 text-accent" />
                    {t("recording.actionItems")}
                  </h3>
                  <ul className="space-y-3">
                    {meeting.analysis.action_items.map((item: any, i: number) => {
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
                                {assignee && <span className="text-xs text-gray-500">{t("recording.assignee")}: <span className="text-gray-400">{assignee}</span></span>}
                                {deadline && <span className="text-xs text-gray-500">{t("recording.due")}: <span className="text-gray-400">{deadline}</span></span>}
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === "transcript" && meeting.transcript && (
            <div className="glass-card p-5 max-h-[500px] overflow-y-auto space-y-2">
              {meeting.transcript.segments?.map((seg, i) => (
                <div key={i} className="flex gap-3">
                  <span className="text-xs text-gray-600 font-mono w-12 shrink-0">
                    {Math.floor(seg.start / 60)}:{Math.floor(seg.start % 60).toString().padStart(2, "0")}
                  </span>
                  <div>
                    {seg.speaker_label && (
                      <span className="text-xs font-semibold text-accent me-2">{seg.speaker_label}</span>
                    )}
                    <span className="text-sm text-gray-300">{seg.text}</span>
                  </div>
                </div>
              )) || (
                <p className="text-sm text-gray-400 whitespace-pre-line">{meeting.transcript.full_text}</p>
              )}
            </div>
          )}

          {tab === "emotions" && meeting.analysis && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {meeting.analysis.speaker_stats && (
                <div className="glass-card p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("recording.speakerDistribution")}</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={Object.entries(meeting.analysis.speaker_stats).map(([name, stat]) => ({
                          name,
                          value: stat.talk_time_percent,
                        }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {Object.keys(meeting.analysis.speaker_stats).map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: "8px", fontSize: "12px" }}
                      />
                      <Legend formatter={(v: string) => <span className="text-gray-300 text-xs">{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {meeting.analysis.sentiment_timeline && meeting.analysis.sentiment_timeline.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("recording.sentiment")}</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart
                      data={meeting.analysis.sentiment_timeline.map((p) => ({
                        time: Math.floor(p.time / 60),
                        score: p.score,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                      <XAxis dataKey="time" stroke="#555" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}m`} />
                      <YAxis domain={[-1, 1]} stroke="#555" tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: "8px", fontSize: "12px" }}
                      />
                      <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {tab === "insights" && meeting.analysis && (
            <div className="space-y-4">
              {meeting.analysis.decisions && meeting.analysis.decisions.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("recording.decisionsMade")}</h3>
                  <ul className="space-y-4">
                    {meeting.analysis.decisions.map((decision: any, i: number) => (
                      <li key={i} className="border-l-2 border-accent/30 ps-4">
                        <p className="text-sm text-gray-300 font-medium">
                          {typeof decision === "string" ? decision : decision.text}
                        </p>
                        {typeof decision !== "string" && decision.context && (
                          <p className="text-xs text-gray-500 mt-1">{decision.context}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {meeting.analysis.follow_ups && meeting.analysis.follow_ups.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("recording.followUps")}</h3>
                  <ul className="space-y-3">
                    {meeting.analysis.follow_ups.map((followUp: any, i: number) => {
                      const text = typeof followUp === "string" ? followUp : followUp.text;
                      const owner = typeof followUp === "string" ? null : followUp.owner;
                      const priority = typeof followUp === "string" ? null : followUp.priority;
                      return (
                        <li key={i} className="flex items-start gap-3">
                          {priority && (
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-full border shrink-0 mt-0.5 ${priorityColors[priority] || priorityColors.medium}`}>
                              {priority}
                            </span>
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-gray-300">{text}</p>
                            {owner && (
                              <p className="text-xs text-gray-500 mt-1">{t("recording.owner")}: <span className="text-gray-400">{owner}</span></p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {(!meeting.analysis.decisions || meeting.analysis.decisions.length === 0) &&
               (!meeting.analysis.follow_ups || meeting.analysis.follow_ups.length === 0) && (
                <div className="glass-card p-8 text-center">
                  <p className="text-gray-500 text-sm">{t("recording.noInsights")}</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
