import { describe, expect, it } from "vitest";
import { parseEnvironment } from "@/lib/validation/env";

const valid = { DATABASE_URL: "mysql://user:password@localhost:3306/exam", APP_URL: "http://localhost:3000" };

describe("environment validation", () => {
  it("accepts MySQL credentials and supplies defaults", () => {
    expect(parseEnvironment(valid)).toMatchObject({ NODE_ENV: "development", STORAGE_DIR: "./storage" });
  });
  it.each([undefined, "postgres://user:password@localhost/db", "mysql://localhost/db", "mysql://user:password@localhost/"])("rejects missing or invalid database URL %s", (url) => {
    expect(() => parseEnvironment({ ...valid, DATABASE_URL: url })).toThrow("DATABASE_URL");
  });
  it("reports invalid fields without exposing credentials", () => {
    expect(() => parseEnvironment({ ...valid, DATABASE_URL: "sensitive-password", APP_URL: "file:///etc/passwd" })).toThrow("Invalid environment variables: DATABASE_URL, APP_URL");
  });
});
