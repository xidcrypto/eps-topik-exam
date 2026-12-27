import "server-only";
import { parseEnvironment } from "@/lib/validation/env";

export const env = parseEnvironment(process.env);
