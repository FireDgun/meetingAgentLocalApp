import { BrowserWindow, ipcMain, Notification, shell } from "electron";
import { machineIdSync } from "node-machine-id";
import os from "os";
import fs from "fs";
import path from "path";
import https from "https";
import http from "http";
import { startRecording, stopRecording, isRecording } from "./recorder";
import {
  addRecording,
  getRecordings,
  updateRecordingMeetingId,
  updateRecordingStatus,
  updateRecordingTitle,
  deleteRecording,
} from "./localDb";

export function setupIPC() {
  // Window controls
  ipcMain.on("window:minimize", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });
  ipcMain.on("window:maximize", (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win?.isMaximized()) win.unmaximize();
    else win?.maximize();
  });
  ipcMain.on("window:close", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });

  // Recording
  ipcMain.handle("recording:start", async (event) => {
    try {
      const result = startRecording();
      event.sender.send("recording:status", "recording");
      return { success: true, ...result };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle("recording:stop", async (event) => {
    try {
      const result = await stopRecording();
      event.sender.send("recording:status", "stopped");
      if (result) {
        const inserted = addRecording({
          videoPath: result.videoPath,
          audioPath: result.audioPath,
          durationSeconds: result.durationSeconds,
        });
        return { success: true, ...result, localId: inserted.lastInsertRowid };
      }
      return { success: false, error: "No recording in progress" };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Upload
  ipcMain.handle("meeting:upload", async (_event, filePath: string, title: string, localId?: number) => {
    try {
      // Input validation
      if (typeof filePath !== "string" || !filePath) return { success: false, error: "Invalid file path" };
      if (typeof title !== "string") return { success: false, error: "Invalid title" };

      const token = global.authToken;
      const apiUrl = global.apiUrl || "http://localhost:8001";

      if (!token) return { success: false, error: "Not authenticated" };
      if (!fs.existsSync(filePath)) return { success: false, error: "File not found" };

      const fileBuffer = fs.readFileSync(filePath);
      const boundary = `----FormBoundary${Date.now()}`;
      const fileName = path.basename(filePath);
      const mimeType = filePath.endsWith(".mp4") ? "video/mp4" : "audio/mpeg";

      const bodyParts = [
        `--${boundary}\r\n`,
        `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`,
        `Content-Type: ${mimeType}\r\n\r\n`,
      ];
      const bodyEnd = `\r\n--${boundary}--\r\n`;

      const bodyBuffer = Buffer.concat([
        Buffer.from(bodyParts.join("")),
        fileBuffer,
        Buffer.from(bodyEnd),
      ]);

      const url = new URL(`${apiUrl}/api/v1/meetings/upload?title=${encodeURIComponent(title)}`);
      const isHttps = url.protocol === "https:";
      const reqModule = isHttps ? https : http;

      return new Promise((resolve) => {
        const req = reqModule.request(
          {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": `multipart/form-data; boundary=${boundary}`,
              "Content-Length": bodyBuffer.length,
            },
          },
          (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
              if (res.statusCode === 401) {
                resolve({ success: false, error: "Session expired. Please log in again." });
                return;
              }
              try {
                const parsed = JSON.parse(data);
                // Update local DB with the remote meeting ID
                if (localId && parsed.id) {
                  updateRecordingMeetingId(localId, parsed.id);
                }
                resolve({ success: true, meeting: parsed });
              } catch {
                resolve({ success: false, error: "Invalid response" });
              }
            });
          }
        );
        req.on("error", (err) => resolve({ success: false, error: err.message }));
        req.write(bodyBuffer);
        req.end();
      });
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Poll status
  ipcMain.handle("meeting:poll-status", async (_event, meetingId: string) => {
    try {
      if (typeof meetingId !== "string" || !meetingId) return { status: "error" };
      const token = global.authToken;
      const apiUrl = global.apiUrl || "http://localhost:8001";
      if (!token) return { status: "error" };

      const url = new URL(`${apiUrl}/api/v1/meetings/${meetingId}/status`);
      const isHttps = url.protocol === "https:";
      const reqModule = isHttps ? https : http;

      return new Promise((resolve) => {
        const req = reqModule.request(
          {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname,
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          },
          (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
              try {
                const parsed = JSON.parse(data);
                if (parsed.status === "ready") {
                  new Notification({
                    title: "MeetingMind",
                    body: "Meeting analysis is ready!",
                  }).show();
                }
                resolve(parsed);
              } catch {
                resolve({ status: "error" });
              }
            });
          }
        );
        req.on("error", () => resolve({ status: "error" }));
        req.end();
      });
    } catch {
      return { status: "error" };
    }
  });

  // Get meeting detail (full data with analysis, transcript, etc.)
  ipcMain.handle("meeting:get-detail", async (_event, meetingId: string) => {
    try {
      if (typeof meetingId !== "string" || !meetingId) return { success: false, error: "Invalid meeting ID" };
      const token = global.authToken;
      const apiUrl = global.apiUrl || "http://localhost:8001";
      if (!token) return { success: false, error: "Not authenticated" };

      const url = new URL(`${apiUrl}/api/v1/meetings/${meetingId}`);
      const isHttps = url.protocol === "https:";
      const reqModule = isHttps ? https : http;

      return new Promise((resolve) => {
        const req = reqModule.request(
          {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname,
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          },
          (res) => {
            let data = "";
            res.on("data", (chunk) => (data += chunk));
            res.on("end", () => {
              if (res.statusCode === 200) {
                try {
                  resolve({ success: true, meeting: JSON.parse(data) });
                } catch {
                  resolve({ success: false, error: "Invalid response" });
                }
              } else {
                resolve({ success: false, error: `HTTP ${res.statusCode}` });
              }
            });
          }
        );
        req.on("error", (err) => resolve({ success: false, error: err.message }));
        req.end();
      });
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Local recordings
  ipcMain.handle("local:get-recordings", () => {
    return getRecordings();
  });

  ipcMain.handle("local:open-video", async (_event, videoPath: string) => {
    if (typeof videoPath !== "string" || !videoPath) return;
    // Only allow opening video files (prevent arbitrary file opening)
    const ext = path.extname(videoPath).toLowerCase();
    const allowedExts = [".mp4", ".webm", ".mkv", ".avi", ".mov"];
    if (!allowedExts.includes(ext)) return;
    await shell.openPath(videoPath);
  });

  // Delete local recording (DB + files)
  ipcMain.handle("local:delete-recording", async (_event, localId: number) => {
    if (typeof localId !== "number" || localId <= 0) return { success: false, error: "Invalid ID" };
    try {
      const paths = deleteRecording(localId);
      if (!paths) return { success: false, error: "Recording not found" };

      // Delete video file
      if (paths.local_video_path && fs.existsSync(paths.local_video_path)) {
        fs.unlinkSync(paths.local_video_path);
      }
      // Delete audio file
      if (paths.local_audio_path && fs.existsSync(paths.local_audio_path)) {
        fs.unlinkSync(paths.local_audio_path);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Rename recording
  ipcMain.handle("local:rename-recording", async (_event, localId: number, title: string) => {
    if (typeof localId !== "number" || localId <= 0) return { success: false, error: "Invalid ID" };
    if (typeof title !== "string" || !title.trim()) return { success: false, error: "Invalid title" };
    try {
      updateRecordingTitle(localId, title);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Update local recording status
  ipcMain.handle("local:update-status", async (_event, localId: number, status: string) => {
    if (typeof localId !== "number" || localId <= 0) return { success: false, error: "Invalid ID" };
    if (typeof status !== "string" || !status) return { success: false, error: "Invalid status" };
    try {
      updateRecordingStatus(localId, status);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Delete meeting from cloud
  ipcMain.handle("meeting:delete-cloud", async (_event, meetingId: string) => {
    if (typeof meetingId !== "string" || !meetingId) return { success: false, error: "Invalid meeting ID" };
    try {
      const token = global.authToken;
      const apiUrl = global.apiUrl || "http://localhost:8001";
      if (!token) return { success: false, error: "Not authenticated" };

      const url = new URL(`${apiUrl}/api/v1/meetings/${meetingId}`);
      const isHttps = url.protocol === "https:";
      const reqModule = isHttps ? https : http;

      return new Promise((resolve) => {
        const req = reqModule.request(
          {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname,
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          },
          (res) => {
            if (res.statusCode === 204 || res.statusCode === 200) {
              resolve({ success: true });
            } else {
              resolve({ success: false, error: `HTTP ${res.statusCode}` });
            }
          }
        );
        req.on("error", (err) => resolve({ success: false, error: err.message }));
        req.end();
      });
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Open URL in default browser (validate URL to prevent arbitrary protocol handlers)
  ipcMain.handle("shell:open-external", async (_event, url: string) => {
    if (typeof url !== "string") return;
    try {
      const parsed = new URL(url);
      // Only allow http/https to prevent file:// or custom protocol attacks
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        await shell.openExternal(url);
      }
    } catch {
      // Invalid URL, silently ignore
    }
  });

  // Computer registration
  ipcMain.handle("computer:register", async (_event, apiUrl: string, token: string) => {
    if (typeof apiUrl !== "string" || !apiUrl) return { error: "Invalid API URL" };
    if (typeof token !== "string" || !token) return { error: "Invalid token" };

    // Validate apiUrl is a proper URL
    try {
      const urlCheck = new URL(apiUrl);
      if (urlCheck.protocol !== "http:" && urlCheck.protocol !== "https:") {
        return { error: "Invalid API URL protocol" };
      }
    } catch {
      return { error: "Invalid API URL" };
    }

    // Store for later use
    (global as any).authToken = token;
    (global as any).apiUrl = apiUrl;

    const mid = machineIdSync();
    const name = os.hostname();

    const url = new URL(`${apiUrl}/api/v1/team/computers?name=${encodeURIComponent(name)}&machine_id=${mid}`);
    const isHttps = url.protocol === "https:";
    const reqModule = isHttps ? https : http;

    return new Promise((resolve) => {
      const req = reqModule.request(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname + url.search,
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => {
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve({ error: "Failed to register" });
            }
          });
        }
      );
      req.on("error", (err) => resolve({ error: err.message }));
      req.end();
    });
  });
}

// Global type augmentation
declare global {
  var authToken: string | undefined;
  var apiUrl: string | undefined;
}
