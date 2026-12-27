import { loadEnvFile } from "node:process";

export function loadTestEnvironment() {
  loadEnvFile(".env.test");
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (!url.pathname.endsWith("_test")) throw new Error("Tests require a separate database ending in _test.");
}
