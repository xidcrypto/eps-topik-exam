import { redirect } from "next/navigation";
import { listActiveAttemptsForUser } from "@/server/services/exam";

/**
 * While a member has an in-progress attempt, bounce them back to the exam page.
 * Call from member pages outside /exam and /results.
 */
export async function enforceActiveAttemptRedirect(userId: string, currentPath: string) {
  if (currentPath.startsWith("/exam/") || currentPath.startsWith("/results/")) return;
  const active = await listActiveAttemptsForUser(userId);
  if (active[0]) {
    redirect(`/exam/${active[0].id}`);
  }
}
