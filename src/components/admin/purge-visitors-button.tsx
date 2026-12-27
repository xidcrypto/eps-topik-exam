"use client";

import { useActionState } from "react";
import { useFormConfirm } from "@/components/ui/form-confirm";
import {
  purgeVisitorRawDataAction,
  type VisitorsAdminState,
} from "@/server/actions/visitors-admin";
import { Button } from "@/components/ui/button";

const initial: VisitorsAdminState = {};

export function PurgeVisitorsButton() {
  const [state, action, pending] = useActionState(purgeVisitorRawDataAction, initial);
  const confirm = useFormConfirm();
  return (
    <div className="space-y-2">
      {confirm.dialog}
      <form
        action={action}
        onSubmit={(e) => {
          confirm.guard(e, "Hapus data kunjungan mentah di luar masa retensi? Agregat harian tetap disimpan.");
        }}
      >
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? "Membersihkan…" : "Bersihkan data mentah kedaluwarsa"}
        </Button>
      </form>
      {state.message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
