"use client";

import { useFormConfirm } from "@/components/ui/form-confirm";
import { buttonClassName } from "@/components/ui/button";

export function ConfirmSubmit({
  action,
  message,
  label,
  variant = "danger",
  fields,
  locked = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  label: string;
  variant?: "danger" | "outline" | "secondary";
  fields?: Record<string, string>;
  locked?: boolean;
}) {
  const confirm = useFormConfirm(locked);
  return (
    <>
      <form
        action={action}
        onSubmit={(event) => {
          confirm.guard(event, message);
        }}
      >
        {fields
          ? Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))
          : null}
        <button type="submit" className={buttonClassName({ variant, size: "sm" })}>
          {label}
        </button>
      </form>
      {confirm.dialog}
    </>
  );
}
