import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveStorageDir } from "@/lib/storage-path";

describe("resolveStorageDir", () => {
  it("keeps an absolute path even when the working directory moved", () => {
    expect(resolveStorageDir("/var/eps/storage", "/tmp/.next/standalone", () => false)).toBe("/var/eps/storage");
  });

  it("uses storage next to the app when Next standalone changed the working directory", () => {
    const cwd = path.join("/home/boxd/exam", ".next", "standalone");
    const appStorage = path.resolve(cwd, "../..", "storage");
    expect(resolveStorageDir("./storage", cwd, (candidate) => candidate === appStorage)).toBe(appStorage);
  });

  it("prefers storage in the current working directory when that folder exists", () => {
    const cwd = "/home/boxd/exam";
    const local = path.resolve(cwd, "storage");
    expect(resolveStorageDir("./storage", cwd, (candidate) => candidate === local)).toBe(local);
  });
});
