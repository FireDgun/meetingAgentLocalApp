import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import SessionButton from "../components/SessionButton";
import LiveWaveform from "../components/LiveWaveform";
import RecordingCard from "../components/RecordingCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";

export default function Home() {
  const { t } = useTranslation();
  const [isRecording, setIsRecording] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [duration, setDuration] = useState(0);
  const [recordings, setRecordings] = useState<LocalRecording[]>([]);
  const [uploadingIds, setUploadingIds] = useState<Set<number>>(new Set());
  const uploadingIdsRef = useRef<Set<number>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<LocalRecording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const pollingIntervalsRef = useRef<Map<number, ReturnType<typeof setInterval>>>(new Map());
  const hasResumedPollingRef = useRef(false);
  const { showToast } = useToast();

  const loadRecordings = useCallback(async () => {
    if (!window.electronAPI) return;
    const recs = await window.electronAPI.getLocalRecordings();
    setRecordings(recs);
    return recs;
  }, []);

  useEffect(() => {
    loadRecordings();
  }, [loadRecordings]);

  useEffect(() => {
    if (isRecording && !isStopping) {
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRecording, isStopping]);

  useEffect(() => {
    if (hasResumedPollingRef.current || recordings.length === 0) return;
    hasResumedPollingRef.current = true;

    recordings.forEach((rec) => {
      if (
        ["uploaded", "transcribing", "analyzing"].includes(rec.status) &&
        rec.meeting_id &&
        !pollingIntervalsRef.current.has(rec.id)
      ) {
        startPolling(rec.id, rec.meeting_id);
      }
    });
  }, [recordings]);

  useEffect(() => {
    return () => {
      pollingIntervalsRef.current.forEach((interval) => clearInterval(interval));
    };
  }, []);

  const startPolling = (localId: number, meetingId: string) => {
    if (pollingIntervalsRef.current.has(localId)) {
      clearInterval(pollingIntervalsRef.current.get(localId)!);
    }

    const interval = setInterval(async () => {
      if (!window.electronAPI) return;
      try {
        const result = await window.electronAPI.pollStatus(meetingId);
        if (!result?.status) return;
        await window.electronAPI.updateRecordingStatus(localId, result.status);
        await loadRecordings();
        if (result.status === "ready") {
          clearInterval(interval);
          pollingIntervalsRef.current.delete(localId);
          showToast(t("home.analysisComplete"), "success");
        } else if (result.status === "error") {
          clearInterval(interval);
          pollingIntervalsRef.current.delete(localId);
          showToast(t("home.analysisFailed"), "error");
        }
      } catch {}
    }, 5000);

    pollingIntervalsRef.current.set(localId, interval);
  };

  const toggleRecording = async () => {
    if (!window.electronAPI || isStopping) return;
    if (isRecording) {
      setIsStopping(true);
      setIsRecording(false);
      setDuration(0);
      const result = await window.electronAPI.stopRecording();
      setIsStopping(false);
      if (result?.success) {
        await loadRecordings();
        showToast(t("home.recordingSaved"), "success");
      }
    } else {
      const result = await window.electronAPI.startRecording();
      if (result.success) {
        setIsRecording(true);
        setDuration(0);
      }
    }
  };

  const handlePlay = (recording: LocalRecording) => {
    window.electronAPI?.openLocalVideo(recording.local_video_path);
  };

  const handleUpload = async (recording: LocalRecording) => {
    if (!recording.local_video_path || !window.electronAPI) return;
    if (uploadingIdsRef.current.has(recording.id)) return;
    uploadingIdsRef.current.add(recording.id);
    setUploadingIds((prev) => new Set(prev).add(recording.id));

    const title = recording.title || `Recording ${recording.created_at.slice(0, 16)}`;
    const result = await window.electronAPI.uploadForAnalysis(recording.local_video_path, title, recording.id);

    if (result.success && result.meeting) {
      await loadRecordings();
      showToast(t("home.uploaded"), "success");
      const meetingId = result.meeting.id;
      if (meetingId) startPolling(recording.id, meetingId);
    } else {
      showToast(result.error || t("home.uploadFailed"), "error");
    }

    uploadingIdsRef.current.delete(recording.id);
    setUploadingIds((prev) => {
      const next = new Set(prev);
      next.delete(recording.id);
      return next;
    });
  };

  const handleRename = async (recording: LocalRecording, newTitle: string) => {
    if (!window.electronAPI) return;
    const result = await window.electronAPI.renameRecording(recording.id, newTitle);
    if (result.success) await loadRecordings();
  };

  const handleDeleteRequest = (recording: LocalRecording) => {
    setConfirmDelete(recording);
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete || !window.electronAPI) return;
    if (confirmDelete.meeting_id) {
      await window.electronAPI.deleteCloudMeeting(confirmDelete.meeting_id);
    }
    const result = await window.electronAPI.deleteLocalRecording(confirmDelete.id);
    if (result.success) {
      if (pollingIntervalsRef.current.has(confirmDelete.id)) {
        clearInterval(pollingIntervalsRef.current.get(confirmDelete.id)!);
        pollingIntervalsRef.current.delete(confirmDelete.id);
      }
      await loadRecordings();
      showToast(t("home.recordingDeleted"), "info");
    } else {
      showToast(result.error || t("home.deleteError"), "error");
    }
    setConfirmDelete(null);
  };

  const handleOpenDashboard = (recording: LocalRecording) => {
    if (!recording.meeting_id || !window.electronAPI) return;
    const apiUrl = localStorage.getItem("api_url") || "http://localhost:8001";
    const webUrl = apiUrl.replace(":8001", ":5173");
    window.electronAPI.openExternal(`${webUrl}/meetings/${recording.meeting_id}`);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8">
        <SessionButton isRecording={isRecording} isStopping={isStopping} duration={duration} onClick={toggleRecording} />
        <LiveWaveform isActive={isRecording} />
      </div>

      <div className="px-6 pb-6">
        <h2 className="text-sm font-semibold text-gray-400 mb-3">{t("home.recentRecordings")}</h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {recordings.length === 0 ? (
            <p className="text-center text-gray-600 text-sm py-8">{t("home.noRecordings")}</p>
          ) : (
            recordings.map((rec) => (
              <RecordingCard
                key={rec.id}
                recording={rec}
                isUploading={uploadingIds.has(rec.id)}
                onPlay={() => handlePlay(rec)}
                onUpload={() => handleUpload(rec)}
                onDelete={() => handleDeleteRequest(rec)}
                onRename={(newTitle) => handleRename(rec, newTitle)}
                onOpenDashboard={rec.status === "ready" && rec.meeting_id ? () => handleOpenDashboard(rec) : undefined}
              />
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        title={t("home.deleteTitle")}
        message={confirmDelete?.meeting_id ? t("home.deleteMessageCloud") : t("home.deleteMessage")}
        confirmLabel={t("common.delete")}
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
