#!/usr/bin/env node
/**
 * Downloads FFmpeg binaries for the current platform.
 * Run before building: node scripts/download-ffmpeg.js
 *
 * Places binaries in ffmpeg-bin/<os>/ for electron-builder extraResources.
 */

const fs = require("fs");
const path = require("path");
const https = require("https");
const { execSync } = require("child_process");

const FFMPEG_VERSION = "6.1";

const URLS = {
  win32: `https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-n${FFMPEG_VERSION}-latest-win64-gpl-${FFMPEG_VERSION}.zip`,
  darwin: `https://evermeet.cx/ffmpeg/getrelease/zip`,
  linux: `https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz`,
};

const platform = process.platform;
const destDir = path.join(__dirname, "..", "ffmpeg-bin", platform === "win32" ? "win" : platform === "darwin" ? "mac" : "linux");

async function main() {
  console.log(`Platform: ${platform}`);
  console.log(`Destination: ${destDir}`);

  fs.mkdirSync(destDir, { recursive: true });

  // Check if ffmpeg already exists
  const ffmpegName = platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const ffmpegDest = path.join(destDir, ffmpegName);

  if (fs.existsSync(ffmpegDest)) {
    console.log("FFmpeg already downloaded. Skipping.");
    return;
  }

  // For simplicity, copy from ffmpeg-static npm package (already installed)
  try {
    const ffmpegStatic = require("ffmpeg-static");
    console.log(`Copying from ffmpeg-static: ${ffmpegStatic}`);
    fs.copyFileSync(ffmpegStatic, ffmpegDest);

    // Make executable on Unix
    if (platform !== "win32") {
      fs.chmodSync(ffmpegDest, 0o755);
    }

    console.log(`FFmpeg copied to: ${ffmpegDest}`);
  } catch (err) {
    console.error("Failed to copy FFmpeg from ffmpeg-static:", err.message);
    console.log("Please install ffmpeg-static: npm install ffmpeg-static");
    process.exit(1);
  }
}

main().catch(console.error);
