"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** Intercepts a form submit and asks in a dialog. `locked` requires an explicit button. */
export function useFormConfirm(locked = false) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement | null>(null);
  const armed = useRef(false);

  const guard = (event: FormEvent<HTMLFormElement>, nextMessage: string) => {
    if (armed.current) {
      armed.current = false;
      return;
    }
    event.preventDefault();
    formRef.current = event.currentTarget;
    setMessage(nextMessage);
    setOpen(true);
  };

  const dialog: ReactNode = (
    <Dialog
      open={open}
      locked={locked}
      history={!locked}
      onOpenChange={setOpen}
      title={locked ? "Konfirmasi diperlukan" : "Konfirmasi"}
      description={message}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button
            type="button"
            variant={locked ? "primary" : "danger"}
            onClick={() => {
              armed.current = true;
              setOpen(false);
              formRef.current?.requestSubmit();
            }}
          >
            Lanjutkan
          </Button>
        </>
      }
    />
  );

  return { guard, dialog };
}
