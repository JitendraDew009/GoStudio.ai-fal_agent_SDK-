import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Reservation } from "./generationLedger";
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
 CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,fingerprint TEXT NOT NULL,phase TEXT NOT NULL,lease TEXT NOT NULL,started INTEGER NOT NULL,request TEXT UNIQUE,approved INTEGER NOT NULL DEFAULT 1 CHECK(approved=1),usage_count INTEGER NOT NULL DEFAULT 1 CHECK(usage_count>=0));
 CREATE UNIQUE INDEX IF NOT EXISTS active_owner ON jobs(owner) WHERE phase IN ('upload','submitting','queued');
 CREATE INDEX IF NOT EXISTS daily ON jobs(started);`);
    if (
      !this.db
        .prepare("SELECT name FROM pragma_table_info('jobs') WHERE name=?")
        .get("approved")
    )
      this.db.exec(
        "ALTER TABLE jobs ADD COLUMN approved INTEGER NOT NULL DEFAULT 1 CHECK(approved=1)",
      );
    if (
      !this.db
        .prepare("SELECT name FROM pragma_table_info('jobs') WHERE name=?")
        .get("usage_count")
    )
      this.db.exec(
        "ALTER TABLE jobs ADD COLUMN usage_count INTEGER NOT NULL DEFAULT 1 CHECK(usage_count>=0)",
      );
  }
  close() {
    this.db.close();
  }
  reserve(
    owner: string,
    id: string,
    fingerprint: string,
    limit: number,
    approved: boolean,
    now = Date.now(),
  ): Reservation {
    if (approved !== true)
      return { error: "User approval is required before generation." };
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
          .prepare(
            "SELECT coalesce(sum(usage_count), 0) AS total FROM jobs WHERE started>=? OR phase IN ('submitting','queued')",
          )
          .get(now - 86400000);
        if (
          !Number.isSafeInteger(limit) ||
          limit <= 0 ||
          Number(count?.total) >= limit
        )
          return { error: "The daily generation limit has been reached." };
        const lease = crypto.randomUUID();
        db.prepare(
          "INSERT INTO jobs(id,owner,fingerprint,phase,lease,started,request,approved,usage_count) VALUES(?,?,?,'upload',?,?,NULL,1,1)",
        ).run(id, owner, fingerprint, lease, now);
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
  submitting(lease: string, now = Date.now()) {
    if (
      !this.db
        .prepare(
          "UPDATE jobs SET phase='submitting', started=? WHERE phase='upload' AND lease=? AND started>=?",
        )
        .run(now, lease, now - 300000).changes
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
