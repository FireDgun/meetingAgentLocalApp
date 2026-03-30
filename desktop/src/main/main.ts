import { app, BrowserWindow, globalShortcut, shell } from "electron";
import path from "path";
import { setupIPC } from "./ipc";
import { initLocalDb } from "./localDb";
import { setupAutoUpdater } from "./autoUpdater";
import { setupTray, destroyTray, updateTrayMenu } from "./tray";

let mainWindow: BrowserWindow | null = null;

const isDev = !app.isPackaged;

// Allowed origins for navigation
const ALLOWED_ORIGINS = isDev
  ? ["http://localhost:3000"]
  : ["file://"];

function isAllowedUrl(url: string): boolean {
  try {
    return ALLOWED_ORIGINS.some((origin) => url.startsWith(origin));
  } catch {
    return false;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: "hidden",
    ...(process.platform !== "darwin"
      ? {
          titleBarOverlay: {
            color: "#0f0f14",
            symbolColor: "#999999",
            height: 32,
          },
        }
      : {}),
    backgroundColor: "#0f0f0f",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
    },
    show: false,
  });

  // Smooth show
  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  // Prevent navigation to untrusted URLs
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedUrl(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!isAllowedUrl(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  // Minimize to tray instead of closing (production only)
  mainWindow.on("close", (event) => {
    if (!app.isPackaged) return; // Dev mode: close normally
    if (!(app as any)._forceQuit) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await initLocalDb();
  setupIPC();
  createWindow();
  setupAutoUpdater();
  setupTray();

  // Global hotkey: Ctrl+Shift+R to toggle recording
  globalShortcut.register("CommandOrControl+Shift+R", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("global-toggle-recording");
      updateTrayMenu();
      // Also show the window briefly if it's hidden
      if (!mainWindow.isVisible()) {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow?.show();
    }
  });
});

// Handle force quit (Cmd+Q on macOS, quit from tray)
app.on("before-quit", () => {
  (app as any)._forceQuit = true;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  destroyTray();
});

export function getMainWindow() {
  return mainWindow;
}
