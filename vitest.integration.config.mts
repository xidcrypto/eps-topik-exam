import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { loadTestEnvironment } from "./tests/test-environment.mjs";

loadTestEnvironment();
export default defineConfig({
  resolve: { alias: {
    "@": fileURLToPath(new URL("./src", import.meta.url)),
    "server-only": fileURLToPath(new URL("./tests/server-only.ts", import.meta.url)),
  } },
  test: { environment: "node", include: ["tests/integration/**/*.test.ts"], fileParallelism: false, testTimeout: 15_000 },
});
