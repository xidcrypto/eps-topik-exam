import "server-only";
import { headers } from "next/headers";
import { env } from "@/lib/env";

export async function hasTrustedOrigin() {
  // Also reject missing Origin; this protects direct POSTs outside the form UI.
  return (await headers()).get("origin") === new URL(env.APP_URL).origin;
}
