import { spawn, spawnSync, ChildProcess } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

// Resolve FFmpeg path: bundled in extraResources for production, ffmpeg-static for dev
function resolveFFmpegPath(): string {
  const { app } = require("electron");
  const isDev = !app.isPackaged;

  if (isDev) {
    try {
      return require("ffmpeg-static");
    } catch {
      return "ffmpeg";
    }
  }

  // Production: FFmpeg is in extraResources/ffmpeg/
  const isWin = process.platform === "win32";
  const ffmpegName = isWin ? "ffmpeg.exe" : "ffmpeg";
  const resourcePath = path.join(process.resourcesPath, "ffmpeg", ffmpegName);

  if (fs.existsSync(resourcePath)) {
    console.log(`[Recorder] Using bundled FFmpeg: ${resourcePath}`);
    return resourcePath;
  }

  console.warn("[Recorder] Bundled FFmpeg not found, falling back to system ffmpeg");
  return "ffmpeg";
}

const ffmpegPath = resolveFFmpegPath();

let ffmpegProcess: ChildProcess | null = null;
let currentVideoPath: string | null = null;
let currentAudioPath: string | null = null;
let recordingStartTime: number | null = null;

function getRecordingsDir(): string {
  const dir = path.join(os.homedir(), "MeetingMind", "recordings");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Auto-detect the first available audio input device on Windows via ffmpeg.
 * Returns the device name, or null if no audio device is found.
 */
function getWindowsAudioDevice(): string | null {
  const result = spawnSync(ffmpegPath, ["-list_devices", "true", "-f", "dshow", "-i", "dummy"], {
    encoding: "utf-8",
    timeout: 5000,
  });
  // FFmpeg prints device list to stderr
  const output = (result.stderr || "") + (result.stdout || "");
  const lines = output.split(/\r?\n/);
  for (const line of lines) {
    if (line.includes("(audio)") && line.includes('"')) {
      const match = line.match(/"([^"]+)"/);
      if (match) {
        console.log(`[Recorder] Detected audio device: "${match[1]}"`);
        return match[1];
      }
    }
  }
  console.log("[Recorder] No audio device detected — will record video only");
  return null;
}

export function startRecording(): { videoPath: string; audioPath: string } {
  if (ffmpegProcess) {
    throw new Error("Already recording");
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const dir = getRecordingsDir();
  currentVideoPath = path.join(dir, `${timestamp}.mp4`);
  currentAudioPath = path.join(dir, `${timestamp}.mp3`);
  recordingStartTime = Date.now();

  const isWin = process.platform === "win32";
  const isMac = process.platform === "darwin";

  const args: string[] = [];

  if (isWin) {
    const audioDevice = getWindowsAudioDevice();
    // Screen capture
    args.push("-f", "gdigrab", "-framerate", "15", "-i", "desktop");
    // Audio capture (if mic available)
    if (audioDevice) {
      args.push("-f", "dshow", "-i", `audio=${audioDevice}`);
    }
    args.push(
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-preset", "ultrafast",
      "-crf", "28",
    );
    if (audioDevice) {
      args.push("-c:a", "aac", "-b:a", "128k");
    }
    args.push("-y", currentVideoPath);
  } else if (isMac) {
    // "1:0" = screen 1 + audio 0, "1:none" = screen only
    args.push(
      "-f", "avfoundation",
      "-framerate", "15",
      "-i", "1:0",
      "-c:v", "libx264",
      "-preset", "ultrafast",
      "-crf", "28",
      "-c:a", "aac",
      "-b:a", "128k",
      "-y",
      currentVideoPath
    );
  } else {
    args.push(
      "-f", "x11grab",
      "-framerate", "15",
      "-i", ":0.0",
      "-f", "pulse",
      "-i", "default",
      "-c:v", "libx264",
      "-preset", "ultrafast",
      "-crf", "28",
      "-c:a", "aac",
      "-b:a", "128k",
      "-y",
      currentVideoPath
    );
  }

  console.log(`[Recorder] Starting FFmpeg: ${args.join(" ")}`);
  ffmpegProcess = spawn(ffmpegPath, args, { stdio: "pipe" });

  ffmpegProcess.stderr?.on("data", (data) => {
    console.log(`[FFmpeg] ${data.toString().trim()}`);
  });

  ffmpegProcess.on("error", (err) => {
    console.error("[Recorder] FFmpeg error:", err);
    ffmpegProcess = null;
  });

  ffmpegProcess.on("close", (code) => {
    console.log(`[Recorder] FFmpeg exited with code ${code}`);
  });

  return { videoPath: currentVideoPath, audioPath: currentAudioPath };
}

export async function stopRecording(): Promise<{
  videoPath: string;
  audioPath: string;
  durationSeconds: number;
} | null> {
  if (!ffmpegProcess || !currentVideoPath || !currentAudioPath) {
    return null;
  }

  const proc = ffmpegProcess;
  const videoPath = currentVideoPath;
  const audioPath = currentAudioPath;
  const duration = recordingStartTime ? Math.round((Date.now() - recordingStartTime) / 1000) : 0;

  // Clear state immediately to prevent double-stop
  ffmpegProcess = null;
  currentVideoPath = null;
  currentAudioPath = null;
  recordingStartTime = null;

  return new Promise((resolve) => {
    let resolved = false;
    const finish = () => {
      if (resolved) return;
      resolved = true;

      // Extract audio from video for upload to backend
      console.log(`[Recorder] Extracting audio to ${audioPath}`);
      const extractProcess = spawn(ffmpegPath, [
        "-i", videoPath,
        "-vn",
        "-acodec", "libmp3lame",
        "-b:a", "128k",
        "-y",
        audioPath,
      ]);

      extractProcess.on("close", (code) => {
        console.log(`[Recorder] Audio extraction exited with code ${code}`);
        resolve({ videoPath, audioPath, durationSeconds: duration });
      });

      extractProcess.on("error", () => {
        resolve({ videoPath, audioPath, durationSeconds: duration });
      });
    };

    proc.once("close", finish);

    // Try graceful stop: send 'q' + newline
    try {
      proc.stdin?.write("q\n");
      proc.stdin?.end();
    } catch {
      // stdin might already be closed
    }

    // Fallback 1: taskkill on Windows / SIGTERM on others after 2 seconds
    setTimeout(() => {
      if (!resolved) {
        try {
          if (process.platform === "win32") {
            spawn("taskkill", ["/PID", String(proc.pid), "/F", "/T"]);
          } else {
            proc.kill("SIGTERM");
          }
        } catch {}
      }
    }, 2000);

    // Fallback 2: force resolve after 5 seconds
    setTimeout(() => {
      if (!resolved) {
        try { proc.kill("SIGKILL"); } catch {}
        finish();
      }
    }, 5000);
  });
}

export function isRecording(): boolean {
  return ffmpegProcess !== null;
}

export function getRecordingDuration(): number {
  if (!recordingStartTime) return 0;
  return Math.round((Date.now() - recordingStartTime) / 1000);
}
