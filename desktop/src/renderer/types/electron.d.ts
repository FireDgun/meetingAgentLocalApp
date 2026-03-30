interface LocalRecording {
  id: number;
  meeting_id: string | null;
  title: string | null;
  local_video_path: string;
  local_audio_path: string | null;
  duration_seconds: number | null;
  status: string;
  created_at: string;
}

interface ElectronAPI {
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  startRecording: () => Promise<{ success: boolean; videoPath?: string; audioPath?: string; error?: string }>;
  stopRecording: () => Promise<{ success: boolean; videoPath?: string; audioPath?: string; durationSeconds?: number; localId?: number; error?: string }>;
  uploadForAnalysis: (filePath: string, title: string, localId?: number) => Promise<{ success: boolean; meeting?: any; error?: string }>;
  pollStatus: (meetingId: string) => Promise<{ id: string; status: string }>;
  getMeetingDetail: (meetingId: string) => Promise<{ success: boolean; meeting?: any; error?: string }>;
  getLocalRecordings: () => Promise<LocalRecording[]>;
  openLocalVideo: (videoPath: string) => Promise<void>;
  deleteLocalRecording: (localId: number) => Promise<{ success: boolean; error?: string }>;
  renameRecording: (localId: number, title: string) => Promise<{ success: boolean; error?: string }>;
  updateRecordingStatus: (localId: number, status: string) => Promise<{ success: boolean; error?: string }>;
  deleteCloudMeeting: (meetingId: string) => Promise<{ success: boolean; error?: string }>;
  openExternal: (url: string) => Promise<void>;
  registerComputer: (apiUrl: string, token: string) => Promise<any>;
  onRecordingStatus: (callback: (status: string) => void) => () => void;
  onNotification: (callback: (title: string, body: string) => void) => () => void;
}

interface Window {
  electronAPI: ElectronAPI;
}
