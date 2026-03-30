import { useEffect, useRef, useState } from "react";
import {
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  FileVideo,
  Upload,
  Pencil,
  Trash2,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

interface Props {
  recording: LocalRecording;
  isUploading?: boolean;
  onPlay: () => void;
  onUpload: () => void;
  onDelete: () => void;
  onRename: (newTitle: string) => void;
  onOpenDashboard?: () => void;
}

export default function RecordingCard({
  recording,
  isUploading = false,
  onPlay,
  onUpload,
  onDelete,
  onRename,
  onOpenDashboard,
}: Props) {
  const { t } = useTranslation();

  const statusMap: Record<string, { color: string; icon: typeof CheckCircle2; label: string }> = {
    recorded: { color: "text-blue-400", icon: FileVideo, label: t("recording.statusRecorded") },
    uploaded: { color: "text-yellow-400", icon: Upload, label: t("recording.statusUploaded") },
    transcribing: { color: "text-yellow-400", icon: Loader2, label: t("recording.statusTranscribing") },
    analyzing: { color: "text-purple-400", icon: Loader2, label: t("recording.statusAnalyzing") },
    ready: { color: "text-green-400", icon: CheckCircle2, label: t("recording.statusReady") },
    error: { color: "text-red-400", icon: AlertCircle, label: t("recording.statusError") },
  };

  const status = statusMap[recording.status] || statusMap.recorded;
  const StatusIcon = status.icon;
  const isAnimated = ["transcribing", "analyzing"].includes(recording.status);
  const isProcessing = ["uploaded", "transcribing", "analyzing"].includes(recording.status);

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const displayTitle =
    recording.title || recording.created_at.replace("T", " ").slice(0, 16);

  const startEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditValue(displayTitle);
    setIsEditing(true);
  };

  const submitRename = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== displayTitle) {
      onRename(trimmed);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") submitRename();
    else if (e.key === "Escape") setIsEditing(false);
  };

  return (
    <div className="glass-card p-4 flex items-center justify-between gap-4 group hover:bg-surface-hover/30 transition-all duration-200">
      <div
        onClick={onPlay}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onPlay(); }}
        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
      >
        <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
          <FileVideo className="w-5 h-5 text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {isEditing ? (
              <input
                ref={inputRef}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={submitRename}
                onKeyDown={handleKeyDown}
                onClick={(e) => e.stopPropagation()}
                className="input-field text-sm py-0.5 px-1.5 w-full max-w-[220px]"
              />
            ) : (
              <>
                <p className="text-sm font-medium text-white truncate">{displayTitle}</p>
                <button
                  onClick={startEditing}
                  className="opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity shrink-0"
                  title={t("common.rename")}
                >
                  <Pencil className="w-3 h-3 text-gray-400" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
            {recording.duration_seconds != null && recording.duration_seconds > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {Math.round(recording.duration_seconds / 60)}m
              </span>
            )}
            <span className={clsx("flex items-center gap-1", status.color)}>
              <StatusIcon className={clsx("w-3 h-3", isAnimated && "animate-spin")} />
              {isUploading ? t("recording.uploading") : status.label}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {recording.status === "recorded" && !recording.meeting_id && recording.local_video_path && (
          <button
            onClick={(e) => { e.stopPropagation(); onUpload(); }}
            disabled={isUploading}
            className={clsx(
              "text-xs py-1.5 px-4 rounded-lg font-medium transition-all flex items-center gap-1.5",
              isUploading
                ? "bg-accent/20 text-accent/70 cursor-not-allowed"
                : "btn-primary opacity-0 group-hover:opacity-100"
            )}
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                {t("recording.uploading")}
              </>
            ) : (
              t("recording.analyze")
            )}
          </button>
        )}

        {recording.status === "error" && (
          <button
            onClick={(e) => { e.stopPropagation(); onUpload(); }}
            className="text-xs py-1.5 px-3 rounded-lg font-medium bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 transition-colors opacity-0 group-hover:opacity-100 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3 h-3" />
            {t("recording.retry")}
          </button>
        )}

        {recording.meeting_id && onOpenDashboard && !isProcessing && (
          <button
            onClick={(e) => { e.stopPropagation(); onOpenDashboard(); }}
            className="text-xs py-1.5 px-3 rounded-lg font-medium bg-accent/10 text-accent hover:bg-accent/20 transition-colors opacity-0 group-hover:opacity-100 flex items-center gap-1.5"
            title={t("recording.view")}
          >
            <ExternalLink className="w-3 h-3" />
            {t("recording.view")}
          </button>
        )}

        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
          title={t("common.delete")}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
