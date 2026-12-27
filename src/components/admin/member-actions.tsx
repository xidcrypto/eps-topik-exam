"use client";

import { useActionState } from "react";
import {
  resetMemberPasswordAction,
  revokeMemberSessionsAction,
  setMemberActiveAction,
  type MemberActionState,
} from "@/server/actions/members";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const initial: MemberActionState = {};

export function MemberActions({
  userId,
  active,
  isSelf,
}: {
  userId: string;
  active: boolean;
  isSelf: boolean;
}) {
  const [activeState, activeAction, activePending] = useActionState(setMemberActiveAction, initial);
  const [resetState, resetAction, resetPending] = useActionState(resetMemberPasswordAction, initial);
  const [revokeState, revokeAction, revokePending] = useActionState(revokeMemberSessionsAction, initial);

  const message = activeState.message || resetState.message || revokeState.message;
  const ok = activeState.ok || resetState.ok || revokeState.ok;

  return (
    <div className="space-y-6">
      {message ? (
        <p
          role="status"
          className={`rounded-lg border p-3 text-sm ${ok ? "border-success/40 bg-success/10" : "border-border bg-muted/40"}`}
        >
          {message}
        </p>
      ) : null}

      <form
        action={activeAction}
        className="space-y-3"
        onSubmit={(e) => {
          if (
            !window.confirm(
              active ? "Nonaktifkan akun ini dan cabut sesinya?" : "Aktifkan kembali akun ini?",
            )
          ) {
            e.preventDefault();
          }
        }}
      >
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="active" value={active ? "0" : "1"} />
        <Button type="submit" variant={active ? "outline" : "primary"} disabled={activePending || isSelf}>
          {activePending ? "Memproses…" : active ? "Nonaktifkan akun" : "Aktifkan akun"}
        </Button>
        {isSelf ? <p className="text-xs text-muted-foreground">Tidak dapat menonaktifkan akun sendiri.</p> : null}
      </form>

      <form
        action={revokeAction}
        className="space-y-3"
        onSubmit={(e) => {
          if (!window.confirm("Cabut semua sesi masuk anggota ini?")) e.preventDefault();
        }}
      >
        <input type="hidden" name="userId" value={userId} />
        <Button type="submit" variant="outline" disabled={revokePending}>
          {revokePending ? "Memproses…" : "Cabut semua sesi"}
        </Button>
      </form>

      <form
        action={resetAction}
        className="space-y-3 rounded-xl border border-border p-4"
        onSubmit={(e) => {
          if (!window.confirm("Ganti kata sandi dan cabut semua sesi?")) e.preventDefault();
        }}
      >
        <input type="hidden" name="userId" value={userId} />
        <div className="space-y-2">
          <Label htmlFor="password">Kata sandi baru (12–128 karakter)</Label>
          <Input id="password" name="password" type="password" minLength={12} maxLength={128} required autoComplete="new-password" />
        </div>
        <Button type="submit" disabled={resetPending}>
          {resetPending ? "Menyimpan…" : "Reset kata sandi"}
        </Button>
      </form>
    </div>
  );
}
