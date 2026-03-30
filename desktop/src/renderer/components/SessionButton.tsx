import { Mic, Square, Loader2 } from "lucide-react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

interface Props {
  isRecording: boolean;
  isStopping: boolean;
  duration: number;
  onClick: () => void;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function SessionButton({ isRecording, isStopping, duration, onClick }: Props) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Record button with pulse ring */}
      <div className="relative">
        {isRecording && !isStopping && (
          <>
            <div className="absolute inset-0 rounded-full bg-red-500/30 pulse-ring" style={{ margin: "-12px" }} />
            <div
              className="absolute inset-0 rounded-full bg-red-500/20 pulse-ring"
              style={{ margin: "-24px", animationDelay: "0.5s" }}
            />
          </>
        )}
        <button
          onClick={onClick}
          disabled={isStopping}
          className={clsx(
            "relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ease-out",
            isStopping
              ? "bg-gray-600 cursor-not-allowed opacity-70"
              : isRecording
                ? "bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30"
                : "bg-accent hover:bg-accent-light shadow-lg shadow-accent/30 hover:scale-105"
          )}
        >
          {isStopping ? (
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          ) : isRecording ? (
            <Square className="w-8 h-8 text-white" fill="white" />
          ) : (
            <Mic className="w-10 h-10 text-white" />
          )}
        </button>
      </div>

      {/* Status text */}
      <div className="text-center">
        {isStopping ? (
          <>
            <p className="text-yellow-400 text-sm font-medium">{t("session.savingRecording")}</p>
            <p className="text-xs text-gray-500 mt-1">{t("session.pleaseWait")}</p>
          </>
        ) : isRecording ? (
          <>
            <p className="text-red-400 text-sm font-medium animate-pulse">{t("session.recording")}</p>
            <p className="text-3xl font-mono font-bold text-white mt-1">{formatDuration(duration)}</p>
          </>
        ) : (
          <>
            <p className="text-gray-400 text-sm">{t("session.clickToStart")}</p>
            <p className="text-xs text-gray-600 mt-1">{t("session.audioCapture")}</p>
          </>
        )}
      </div>
    </div>
  );
}
