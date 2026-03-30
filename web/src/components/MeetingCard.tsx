import { Link } from "react-router-dom";
import { Calendar, Clock, CheckCircle2, Loader2, AlertCircle, FileAudio } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Meeting } from "@shared/types";
import clsx from "clsx";

const statusConfig: Record<string, { color: string; icon: typeof CheckCircle2; labelKey: string }> = {
  uploaded: { color: "text-blue-400", icon: FileAudio, labelKey: "meeting.statusUploaded" },
  transcribing: { color: "text-yellow-400", icon: Loader2, labelKey: "meeting.statusTranscribing" },
  transcribed: { color: "text-yellow-400", icon: Loader2, labelKey: "meeting.statusTranscribed" },
  analyzing: { color: "text-purple-400", icon: Loader2, labelKey: "meeting.statusAnalyzing" },
  ready: { color: "text-green-400", icon: CheckCircle2, labelKey: "meeting.statusReady" },
  error: { color: "text-red-400", icon: AlertCircle, labelKey: "meeting.statusError" },
};

export default function MeetingCard({ meeting }: { meeting: Meeting }) {
  const { t } = useTranslation();
  const status = statusConfig[meeting.status] || statusConfig.uploaded;
  const StatusIcon = status.icon;
  const isAnimated = ["transcribing", "transcribed", "analyzing"].includes(meeting.status);

  return (
    <Link
      to={`/meetings/${meeting.id}`}
      className="glass-card p-5 block hover:bg-surface-hover/50 transition-all duration-200 group"
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="font-semibold text-white group-hover:text-accent transition-colors truncate mr-3">
          {meeting.title || t("meeting.untitled")}
        </h3>
        <div className={clsx("flex items-center gap-1.5 text-xs font-medium shrink-0", status.color)}>
          <StatusIcon className={clsx("w-3.5 h-3.5", isAnimated && "animate-spin")} />
          {t(status.labelKey)}
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {new Date(meeting.recorded_at).toLocaleDateString()}
        </span>
        {meeting.duration_seconds && (
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {Math.round(meeting.duration_seconds / 60)}m
          </span>
        )}
      </div>
    </Link>
  );
}
