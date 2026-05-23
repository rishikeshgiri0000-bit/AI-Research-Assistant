import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.DATABASE_URL?.replace("file:", "") ?? "./dev.db";
const RESOLVED = path.resolve(DB_PATH);
fs.mkdirSync(path.dirname(RESOLVED), { recursive: true });

const globalForDb = globalThis as unknown as { _db: Database.Database | undefined };

export const db: Database.Database =
  globalForDb._db ??
  (() => {
    const d = new Database(RESOLVED);
    d.pragma("journal_mode = WAL");
    d.pragma("foreign_keys = ON");
    d.exec(`
      CREATE TABLE IF NOT EXISTS ResearchSession (
        id TEXT PRIMARY KEY, query TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
        report TEXT, createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS Source (
        id TEXT PRIMARY KEY, url TEXT NOT NULL, title TEXT NOT NULL,
        snippet TEXT NOT NULL, content TEXT NOT NULL, relevance REAL NOT NULL, sessionId TEXT NOT NULL,
        FOREIGN KEY (sessionId) REFERENCES ResearchSession(id)
      );
      CREATE TABLE IF NOT EXISTS Message (
        id TEXT PRIMARY KEY, role TEXT NOT NULL, content TEXT NOT NULL, sessionId TEXT NOT NULL,
        createdAt TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (sessionId) REFERENCES ResearchSession(id)
      );
    `);
    return d;
  })();

if (process.env.NODE_ENV !== "production") globalForDb._db = db;

function cuid() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export interface ResearchSession { id: string; query: string; status: string; report: string | null; createdAt: string; }
export interface Source { id: string; url: string; title: string; snippet: string; content: string; relevance: number; sessionId: string; }
export interface Message { id: string; role: string; content: string; sessionId: string; createdAt: string; }

export const sessions = {
  create(query: string): ResearchSession {
    const id = cuid();
    db.prepare("INSERT INTO ResearchSession (id, query) VALUES (?, ?)").run(id, query);
    return db.prepare<[string], ResearchSession>("SELECT * FROM ResearchSession WHERE id = ?").get(id)!;
  },
  findById(id: string) {
    return db.prepare<[string], ResearchSession>("SELECT * FROM ResearchSession WHERE id = ?").get(id);
  },
  update(id: string, data: Partial<Pick<ResearchSession, "status" | "report">>) {
    const fields = Object.keys(data).map((k) => k + " = ?").join(", ");
    db.prepare(`UPDATE ResearchSession SET ${fields} WHERE id = ?`).run(...Object.values(data), id);
  },
  list() {
    return db.prepare<[], ResearchSession>(
      "SELECT id, query, status, createdAt FROM ResearchSession ORDER BY createdAt DESC"
    ).all();
  },
};

export const sources = {
  createMany(items: Omit<Source, "id">[]) {
    const ins = db.prepare("INSERT INTO Source (id,url,title,snippet,content,relevance,sessionId) VALUES (?,?,?,?,?,?,?)");
    db.transaction((rows: Omit<Source, "id">[]) => {
      for (const r of rows) ins.run(cuid(), r.url, r.title, r.snippet, r.content, r.relevance, r.sessionId);
    })(items);
  },
  findBySession(sessionId: string) {
    return db.prepare<[string], Source>("SELECT * FROM Source WHERE sessionId = ? ORDER BY relevance DESC").all(sessionId);
  },
};

export const messages = {
  create(data: Pick<Message, "role" | "content" | "sessionId">): Message {
    const id = cuid();
    db.prepare("INSERT INTO Message (id,role,content,sessionId) VALUES (?,?,?,?)").run(id, data.role, data.content, data.sessionId);
    return db.prepare<[string], Message>("SELECT * FROM Message WHERE id = ?").get(id)!;
  },
  findBySession(sessionId: string) {
    return db.prepare<[string], Message>("SELECT * FROM Message WHERE sessionId = ? ORDER BY createdAt ASC").all(sessionId);
  },
};
