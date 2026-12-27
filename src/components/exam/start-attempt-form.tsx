"use client";

import { useActionState } from "react";
import { startCategoryPracticeAction, startSimulationAction } from "@/server/actions/exam";
import type { StartAttemptState } from "@/lib/validation/exam";
import { Button } from "@/components/ui/button";

const initial: StartAttemptState = {};

export function StartPackageAttemptForm({
  packageId,
  mode,
  label,
  variant = "primary",
  block = false,
}: {
  packageId: string;
  mode: "simulation" | "practice";
  label: string;
  variant?: "primary" | "secondary" | "outline";
  block?: boolean;
}) {
  const [state, action, pending] = useActionState(startSimulationAction, initial);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="packageId" value={packageId} />
      <input type="hidden" name="mode" value={mode} />
      <Button type="submit" disabled={pending} variant={variant} className={block ? "w-full" : "w-full sm:w-auto"}>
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

export function StartCategoryPracticeForm({
  categoryId,
  label = "Latihan kategori",
  block = false,
}: {
  categoryId: string;
  label?: string;
  block?: boolean;
}) {
  const [state, action, pending] = useActionState(startCategoryPracticeAction, initial);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="categoryId" value={categoryId} />
      <Button type="submit" disabled={pending} variant="outline" className={block ? "w-full" : "w-full sm:w-auto"}>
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

/** @deprecated use StartPackageAttemptForm */
export function StartSimulationForm(props: { packageId: string; label?: string; resume?: boolean }) {
  return (
    <StartPackageAttemptForm
      packageId={props.packageId}
      mode="simulation"
      label={props.label ?? "Mulai simulasi"}
      variant={props.resume ? "secondary" : "primary"}
    />
  );
}
