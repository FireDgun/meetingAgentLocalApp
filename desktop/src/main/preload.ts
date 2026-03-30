import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  // Window controls
  minimizeWindow: () => ipcRenderer.send("window:minimize"),
  maximizeWindow: () => ipcRenderer.send("window:maximize"),
  closeWindow: () => ipcRenderer.send("window:close"),

  // Recording
  startRecording: () => ipcRenderer.invoke("recording:start"),
  stopRecording: () => ipcRenderer.invoke("recording:stop"),

  // Upload & status
  uploadForAnalysis: (filePath: string, title: string, localId?: number) =>
    ipcRenderer.invoke("meeting:upload", filePath, title, localId),
  pollStatus: (meetingId: string) => ipcRenderer.invoke("meeting:poll-status", meetingId),
  getMeetingDetail: (meetingId: string) => ipcRenderer.invoke("meeting:get-detail", meetingId),

  // Local recordings
  getLocalRecordings: () => ipcRenderer.invoke("local:get-recordings"),
  openLocalVideo: (videoPath: string) => ipcRenderer.invoke("local:open-video", videoPath),

  // Recording management
  deleteLocalRecording: (localId: number) =>
    ipcRenderer.invoke("local:delete-recording", localId),
  renameRecording: (localId: number, title: string) =>
    ipcRenderer.invoke("local:rename-recording", localId, title),
  updateRecordingStatus: (localId: number, status: string) =>
    ipcRenderer.invoke("local:update-status", localId, status),

  // Cloud management
  deleteCloudMeeting: (meetingId: string) =>
    ipcRenderer.invoke("meeting:delete-cloud", meetingId),

  // Shell
  openExternal: (url: string) => ipcRenderer.invoke("shell:open-external", url),

  // Computer registration
  registerComputer: (apiUrl: string, token: string) =>
    ipcRenderer.invoke("computer:register", apiUrl, token),

  // Events
  onRecordingStatus: (callback: (status: string) => void) => {
    const handler = (_event: any, status: string) => callback(status);
    ipcRenderer.on("recording:status", handler);
    return () => ipcRenderer.removeListener("recording:status", handler);
  },
  onNotification: (callback: (title: string, body: string) => void) => {
    const handler = (_event: any, title: string, body: string) => callback(title, body);
    ipcRenderer.on("notification", handler);
    return () => ipcRenderer.removeListener("notification", handler);
  },
});
