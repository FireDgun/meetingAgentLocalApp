import path from "path";
import os from "os";
import fs from "fs";

let db: any;
let dbPath: string;

export async function initLocalDb() {
  const initSqlJs = require("sql.js");
  const SQL = await initSqlJs();

  const dbDir = path.join(os.homedir(), "MeetingMind");
  fs.mkdirSync(dbDir, { recursive: true });
  dbPath = path.join(dbDir, "local.db");

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS recordings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meeting_id TEXT,
      title TEXT,
      local_video_path TEXT NOT NULL,
      local_audio_path TEXT,
      duration_seconds INTEGER,
      status TEXT DEFAULT 'recorded',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Migration: add title column for existing databases
  try {
    db.run("ALTER TABLE recordings ADD COLUMN title TEXT");
  } catch {
    // Column already exists — ignore
  }

  saveDb();
}

function saveDb() {
  if (!db || !dbPath) return;
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
}

export function addRecording(data: {
  meetingId?: string;
  title?: string;
  videoPath: string;
  audioPath?: string;
  durationSeconds?: number;
}) {
  db.run(
    "INSERT INTO recordings (meeting_id, title, local_video_path, local_audio_path, duration_seconds) VALUES (?, ?, ?, ?, ?)",
    [data.meetingId || null, data.title || null, data.videoPath, data.audioPath || null, data.durationSeconds || null]
  );
  saveDb();

  const result = db.exec("SELECT last_insert_rowid() as id");
  return { lastInsertRowid: result[0]?.values[0]?.[0] || 0 };
}

export function updateRecordingMeetingId(localId: number, meetingId: string) {
  db.run("UPDATE recordings SET meeting_id = ?, status = 'uploaded' WHERE id = ?", [meetingId, localId]);
  saveDb();
}

export function getRecordings(): any[] {
  const result = db.exec("SELECT * FROM recordings ORDER BY created_at DESC LIMIT 100");
  if (!result.length) return [];

  const columns = result[0].columns;
  return result[0].values.map((row: any[]) => {
    const obj: any = {};
    columns.forEach((col: string, i: number) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

export function updateRecordingStatus(localId: number, status: string) {
  db.run("UPDATE recordings SET status = ? WHERE id = ?", [status, localId]);
  saveDb();
}

export function updateRecordingTitle(localId: number, title: string) {
  db.run("UPDATE recordings SET title = ? WHERE id = ?", [title, localId]);
  saveDb();
}

export function deleteRecording(localId: number): {
  local_video_path: string | null;
  local_audio_path: string | null;
} | null {
  const result = db.exec("SELECT local_video_path, local_audio_path FROM recordings WHERE id = ?", [localId]);
  if (!result.length || !result[0].values.length) return null;

  const [videoPath, audioPath] = result[0].values[0];
  db.run("DELETE FROM recordings WHERE id = ?", [localId]);
  saveDb();

  return {
    local_video_path: videoPath as string | null,
    local_audio_path: audioPath as string | null,
  };
}

export function getDb() {
  return db;
}
