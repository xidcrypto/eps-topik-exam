import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";

async function main() {
  const pool = createDatabasePool(parseEnvironment(process.env).DATABASE_URL);
  try {
    const connection = await pool.getConnection();
    try {
      const expectedTables = [
        "users",
        "sessions",
        "settings",
        "auth_rate_limits",
        "categories",
        "media",
        "questions",
        "options",
        "packages",
        "package_questions",
        "audit_logs",
        "attempts",
        "attempt_answers",
        "page_views",
        "daily_stats",
        "announcements",
      ];
      const [tables] = await connection.query<RowDataPacket[]>(
        "SELECT TABLE_NAME, TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?)",
        [expectedTables],
      );
      assert.equal(tables.length, expectedTables.length);
      assert(tables.every((table) => table.TABLE_COLLATION.startsWith("utf8mb4_")));
      await connection.beginTransaction();
      const id = randomUUID();
      const now = new Date("2026-01-02T03:04:05.123Z");
      await connection.execute("INSERT INTO users (id, email, password_hash, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)", [id, `${id}@example.invalid`, "not-a-login-hash", "한국어 연습 🌱", now, now]);
      const [rows] = await connection.execute<RowDataPacket[]>("SELECT name, created_at FROM users WHERE id = ?", [id]);
      assert.equal(rows[0].name, "한국어 연습 🌱");
      assert.equal(rows[0].created_at.toISOString(), now.toISOString());
      console.log("Database checks passed: migrated tables, utf8mb4, Hangul/emoji, UTC round-trip.");
    } finally {
      await connection.rollback();
      connection.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Database checks failed. Check connectivity, schema, charset, and UTC configuration.");
  process.exitCode = 1;
});
