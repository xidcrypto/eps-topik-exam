"use client";

import { useActionState } from "react";
import {
  purgeVisitorRawDataAction,
  type VisitorsAdminState,
} from "@/server/actions/visitors-admin";
import { Button } from "@/components/ui/button";

const initial: VisitorsAdminState = {};

export function PurgeVisitorsButton() {
  const [state, action, pending] = useActionState(purgeVisitorRawDataAction, initial);
  return (
    <div className="space-y-2">
      <form
        action={action}
        onSubmit={(e) => {
          if (
            !window.confirm(
              "Hapus data kunjungan mentah di luar masa retensi? Agregat harian tetap disimpan.",
            )
          ) {
            e.preventDefault();
          }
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
