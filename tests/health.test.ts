import { beforeEach, describe, expect, it, vi } from "vitest";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/server/db", () => ({ pool: { query } }));
import { GET } from "@/app/api/health/route";

describe("database readiness", () => {
  beforeEach(() => { query.mockReset(); });

  it("returns uncached success when the schema is reachable", async () => {
    query.mockResolvedValue([[], []]);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok", database: "ok" });
  });

  it("returns 503 without leaking connection errors", async () => {
    query.mockRejectedValue(new Error("mysql://user:secret@internal-host/database"));
    const response = await GET();
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "unavailable", database: "unavailable" });
  });
});
