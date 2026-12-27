import { expect, test } from "@playwright/test";

test("application and database are ready over HTTP", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", database: "ok" });
  const home = await request.get("/");
  expect(home.status()).toBe(200);
  expect(await home.text()).toContain("Bukan situs resmi HRD Korea");
});
