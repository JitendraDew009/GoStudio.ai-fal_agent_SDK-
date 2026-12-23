import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
export function ledgerPath() {
  const dir = process.env.STUDIO_DATA_DIR || join(homedir(), ".product-studio");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return join(dir, "jobs.sqlite");
}
// Unknown submission outcomes stay locked, even after a crash or timeout.
export class JobLedger {
  private db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,fingerprint TEXT NOT NULL,phase TEXT NOT NULL,lease TEXT NOT NULL,started INTEGER NOT NULL,request TEXT UNIQUE);
 CREATE UNIQUE INDEX IF NOT EXISTS active_owner ON jobs(owner) WHERE phase IN ('upload','submitting','queued');
 CREATE INDEX IF NOT EXISTS daily ON jobs(started);`);
  }
  close() {
    this.db.close();
  }
  reserve(
    owner: string,
    id: string,
    fingerprint: string,
    limit: number,
    now = Date.now(),
  ) {
    const db = this.db;
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = () => {
        db.prepare("DELETE FROM jobs WHERE phase='upload' AND started < ?").run(
          now - 300000,
        );
        const row = db.prepare("SELECT * FROM jobs WHERE id=?").get(id);
        if (row) {
          if (row.owner !== owner || row.fingerprint !== fingerprint)
            return { error: "Operation does not match the approved edit." };
          if (row.request) return { requestId: String(row.request) };
          return {
            error:
              "Submission pending or unconfirmed. Check the existing job before retrying.",
          };
        }
        if (
          db
            .prepare(
              "SELECT id FROM jobs WHERE owner=? AND phase IN ('upload','submitting','queued')",
            )
            .get(owner)
        )
          return { error: "An edit is still pending. Resume that edit first." };
        const count = db
          .prepare("SELECT count(*) AS total FROM jobs WHERE started>=?")
          .get(now - 86400000);
        if (
          !Number.isSafeInteger(limit) ||
          limit <= 0 ||
          Number(count?.total) >= limit
        )
          return { error: "The daily generation limit has been reached." };
        const lease = crypto.randomUUID();
        db.prepare("INSERT INTO jobs VALUES(?,?,?,'upload',?,?,NULL)").run(
          id,
          owner,
          fingerprint,
          lease,
          now,
        );
        return { lease };
      };
      const reservation = result();
      db.exec("COMMIT");
      return reservation;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  abandon(lease: string) {
    this.db
      .prepare("DELETE FROM jobs WHERE lease=? AND phase='upload'")
      .run(lease);
  }
  rejected(lease: string) {
    this.db
      .prepare(
        "DELETE FROM jobs WHERE lease=? AND phase='submitting' AND request IS NULL",
      )
      .run(lease);
  }
  submitting(lease: string) {
    if (
      !this.db
        .prepare(
          "UPDATE jobs SET phase='submitting' WHERE phase='upload' AND lease=?",
        )
        .run(lease).changes
    )
      throw Error("Upload lease expired");
  }
  accept(lease: string, request: string) {
    if (
      !this.db
        .prepare(
          "UPDATE jobs SET request=?,phase='queued' WHERE phase='submitting' AND lease=?",
        )
        .run(request, lease).changes
    )
      throw Error("Unknown operation");
  }
  owns(owner: string, request: string) {
    return Boolean(
      this.db
        .prepare("SELECT id FROM jobs WHERE owner=? AND request=?")
        .get(owner, request),
    );
  }
  finish(owner: string, request: string, phase: "completed" | "failed") {
    this.db
      .prepare(
        "UPDATE jobs SET phase=? WHERE owner=? AND request=? AND phase='queued'",
      )
      .run(phase, owner, request);
  }
}
export function withLedger<T>(fn: (ledger: JobLedger) => T) {
  const ledger = new JobLedger(ledgerPath());
  try {
    return fn(ledger);
  } finally {
    ledger.close();
  }
}
