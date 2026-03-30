import { autoUpdater, UpdateInfo } from "electron-updater";
import { app, Notification } from "electron";
import { getMainWindow } from "./main";

/**
 * Silent auto-updater — NEVER interrupts the user.
 *
 * Flow:
 * 1. Check for updates silently on app launch
 * 2. Download update in background (no progress bar, no dialog)
 * 3. When download completes: show a subtle system notification
 * 4. Apply update automatically when user quits the app naturally
 * 5. If user doesn't restart for 3+ days: send IPC to show a subtle badge
 */

let updateDownloaded = false;
let downloadedAt: number | null = null;
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export function setupAutoUpdater() {
  if (!app.isPackaged) return;

  // Configure: fully silent, no dialogs
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  // --- Events ---

  autoUpdater.on("checking-for-update", () => {
    console.log("[AutoUpdater] Checking for updates...");
  });

  autoUpdater.on("update-available", (info: UpdateInfo) => {
    console.log(`[AutoUpdater] Update available: v${info.version}. Downloading silently...`);
  });

  autoUpdater.on("update-not-available", () => {
    console.log("[AutoUpdater] No update available.");
  });

  autoUpdater.on("download-progress", (progress) => {
    // Log only, never show to user
    console.log(`[AutoUpdater] Download: ${Math.round(progress.percent)}%`);
  });

  autoUpdater.on("update-downloaded", (info: UpdateInfo) => {
    console.log(`[AutoUpdater] Update v${info.version} downloaded.`);
    updateDownloaded = true;
    downloadedAt = Date.now();

    // Show a subtle, non-blocking system notification
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: "MeetingMind Update Ready",
        body: `Version ${info.version} will be installed on next restart.`,
        silent: true,
      });
      notification.show();
    }

    // Send message to renderer for subtle badge
    notifyRenderer("update-ready", info.version);
  });

  autoUpdater.on("error", (err) => {
    console.error("[AutoUpdater] Error:", err.message);
    // Silently fail — never bother the user with update errors
  });

  // Initial check (delayed by 10 seconds to not slow down startup)
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 10_000);

  // Check periodically (every 6 hours)
  setInterval(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 6 * 60 * 60 * 1000);

  // After 3 days, remind the user with a badge if they haven't restarted
  setInterval(() => {
    if (updateDownloaded && downloadedAt && Date.now() - downloadedAt > THREE_DAYS_MS) {
      notifyRenderer("update-nudge", null);
    }
  }, 12 * 60 * 60 * 1000); // Check every 12 hours
}

function notifyRenderer(channel: string, data: any) {
  const win = getMainWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, data);
  }
}

export function isUpdateDownloaded(): boolean {
  return updateDownloaded;
}

export function installUpdate() {
  if (updateDownloaded) {
    autoUpdater.quitAndInstall(false, true);
  }
}
