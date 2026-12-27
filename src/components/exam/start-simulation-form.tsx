"use client";

import { useActionState } from "react";
import { startSimulationAction } from "@/server/actions/exam";
import type { StartAttemptState } from "@/lib/validation/exam";
import { Button } from "@/components/ui/button";

const initial: StartAttemptState = {};

export function StartSimulationForm({
  packageId,
  label = "Mulai simulasi",
  resume = false,
}: {
  packageId: string;
  label?: string;
  resume?: boolean;
}) {
  const [state, action, pending] = useActionState(startSimulationAction, initial);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="packageId" value={packageId} />
      <input type="hidden" name="mode" value="simulation" />
      <Button type="submit" disabled={pending} variant={resume ? "secondary" : "primary"} className="w-full sm:w-auto">
        {pending ? "Memulai…" : label}
      </Button>
      {state.message ? (
        <p className="text-sm text-destructive" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
