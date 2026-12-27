"use client";

import { buttonClassName } from "@/components/ui/button";

export function ConfirmSubmit({
  action,
  message,
  label,
  variant = "danger",
  fields,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  label: string;
  variant?: "danger" | "outline" | "secondary";
  fields?: Record<string, string>;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {fields
        ? Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))
        : null}
      <button type="submit" className={buttonClassName({ variant, size: "sm" })}>{label}</button>
    </form>
  );
}
