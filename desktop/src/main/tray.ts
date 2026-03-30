import { Tray, Menu, nativeImage, app, Notification } from "electron";
import path from "path";
import { getMainWindow } from "./main";
import { isRecording } from "./recorder";

let tray: Tray | null = null;

interface RecentRecording {
  id: string;
  title: string;
}

/** Stores the last 5 recordings for the tray submenu. */
let recentRecordings: RecentRecording[] = [];

/**
 * Add a recording to the recent recordings list.
 * Keeps only the last 5 entries.
 */
export function addRecentRecording(id: string, title: string) {
  // Remove duplicate if exists
  recentRecordings = recentRecordings.filter((r) => r.id !== id);
  // Add to front
  recentRecordings.unshift({ id, title });
  // Keep only 5
  recentRecordings = recentRecordings.slice(0, 5);
  // Refresh the tray menu to show updated list
  updateTrayMenu();
}

/**
 * Show a system notification when meeting analysis is complete.
 * Can be called from main.ts or ipc.ts when analysis finishes.
 */
export function notifyAnalysisComplete(title: string) {
  if (!Notification.isSupported()) return;

  const notification = new Notification({
    title: "MeetingMind",
    body: `Analysis complete: ${title}`,
    icon: app.isPackaged
      ? path.join(process.resourcesPath, "tray-icon.png")
      : path.join(__dirname, "../../assets/tray-icon.png"),
  });

  notification.on("click", () => {
    const win = getMainWindow();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });

  notification.show();
}

export function setupTray() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, "tray-icon.png")
    : path.join(__dirname, "../../assets/tray-icon.png");

  // Create a small tray icon (fallback to default if file not found)
  let icon: Electron.NativeImage;
  try {
    icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  } catch {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip("MeetingMind");

  updateTrayMenu();

  tray.on("click", () => {
    const win = getMainWindow();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });
}

export function updateTrayMenu() {
  if (!tray) return;

  const recording = isRecording();

  // Build Recent Recordings submenu items
  const recentSubmenu: Electron.MenuItemConstructorOptions[] =
    recentRecordings.length > 0
      ? recentRecordings.map((rec) => ({
          label: rec.title || "Untitled Recording",
          click: () => {
            const win = getMainWindow();
            if (win) {
              if (win.isMinimized()) win.restore();
              win.show();
              win.focus();
              // Navigate to the recording detail page
              win.webContents.send("navigate-to", `/meetings/${rec.id}`);
            }
          },
        }))
      : [{ label: "No recent recordings", enabled: false }];

  const contextMenu = Menu.buildFromTemplate([
    {
      label: recording ? "Stop Recording" : "Start Recording",
      click: () => {
        const win = getMainWindow();
        if (win && !win.isDestroyed()) {
          win.webContents.send("tray-toggle-recording");
        }
      },
    },
    { type: "separator" },
    {
      label: "Recent Recordings",
      submenu: recentSubmenu,
    },
    { type: "separator" },
    {
      label: "Open MeetingMind",
      click: () => {
        const win = getMainWindow();
        if (win) {
          win.show();
          win.focus();
        }
      },
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

export function destroyTray() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}
