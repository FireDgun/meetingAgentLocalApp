import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMeetingDetail } from "@/hooks/useMeetings";
import TranscriptView from "@/components/TranscriptView";
import SummaryPanel from "@/components/SummaryPanel";
import InsightsPanel from "@/components/InsightsPanel";
import EmotionChart from "@/components/EmotionChart";
import SentimentTimeline from "@/components/SentimentTimeline";
import api from "@/lib/api";

type Tab = "summary" | "transcript" | "insights" | "emotions";

export default function MeetingDetail() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { meeting, loading } = useMeetingDetail(id);
  const [tab, setTab] = useState<Tab>("summary");
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-4 w-48" />
        <div className="skeleton h-96 w-full rounded-2xl mt-6" />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-gray-500">{t("meeting.notFound")}</p>
      </div>
    );
  }

  const handleDelete = async () => {
    if (!confirm(t("meeting.deleteConfirm"))) return;
    await api.delete(`/meetings/${id}`);
    navigate("/");
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "summary", label: t("meeting.summary") },
    { key: "insights", label: t("meeting.insights") },
    { key: "transcript", label: t("meeting.transcript") },
    { key: "emotions", label: t("meeting.emotions") },
  ];

  const meetingType = meeting.analysis?.meeting_type;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("common.back")}
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{meeting.title || t("meeting.untitled")}</h1>
            {meetingType && (
              <span className="px-2.5 py-0.5 bg-accent/10 text-accent text-xs font-medium rounded-full border border-accent/20">
                {t(`meetingTypes.${meetingType}`, meetingType)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(meeting.recorded_at).toLocaleString()}
            </span>
            {meeting.duration_seconds && (
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {Math.round(meeting.duration_seconds / 60)} {t("meeting.minutes")}
              </span>
            )}
          </div>
        </div>
        <button onClick={handleDelete} className="btn-secondary text-red-400 hover:text-red-300">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Status bar */}
      {meeting.status !== "ready" && (
        <div className="glass-card p-4 text-sm text-yellow-400">
          {t("meeting.statusLabel")}: <span className="font-semibold capitalize">{meeting.status}</span>
          {["transcribing", "analyzing"].includes(meeting.status) && ` — ${t("meeting.processing")}`}
        </div>
      )}

      {/* Tabs */}
      {meeting.status === "ready" && (
        <>
          <div className="flex gap-1 bg-surface-elevated p-1 rounded-xl w-fit">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  tab === t.key
                    ? "bg-accent text-white"
                    : "text-gray-400 hover:text-white hover:bg-surface-hover"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            {tab === "summary" && meeting.analysis && <SummaryPanel analysis={meeting.analysis} />}
            {tab === "insights" && meeting.analysis && <InsightsPanel analysis={meeting.analysis} />}
            {tab === "transcript" && meeting.transcript && (
              <TranscriptView transcript={meeting.transcript} />
            )}
            {tab === "emotions" && meeting.analysis && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {meeting.analysis.speaker_stats && (
                  <EmotionChart speakerStats={meeting.analysis.speaker_stats} />
                )}
                {meeting.analysis.sentiment_timeline && (
                  <SentimentTimeline data={meeting.analysis.sentiment_timeline} />
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
