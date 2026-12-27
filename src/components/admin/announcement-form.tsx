"use client";

import { useActionState, useState } from "react";
import { useFormConfirm } from "@/components/ui/form-confirm";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import {
  deleteAnnouncementAction,
  saveAnnouncementAction,
  type AnnouncementActionState,
} from "@/server/actions/announcements";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";

const initial: AnnouncementActionState = {};

function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AnnouncementForm({
  initialValues,
}: {
  initialValues?: {
    id: string;
    title: string;
    body: string;
    status: string;
    startsAt: string | null;
    endsAt: string | null;
  };
}) {
  const [state, action, pending] = useActionState(saveAnnouncementAction, initial);
  const [delState, delAction, delPending] = useActionState(deleteAnnouncementAction, initial);
  const [dirty, setDirty] = useState(false);
  const confirm = useFormConfirm();

  return (
    <div className="space-y-6">
      <UnsavedGuard dirty={dirty} />
      {confirm.dialog}
      {(state.message || delState.message) && (
        <p
          role="status"
          className={`rounded-lg border p-3 text-sm ${
            state.ok || delState.ok ? "border-success/40 bg-success/10" : "border-border bg-muted/40"
          }`}
        >
          {state.message || delState.message}
        </p>
      )}

      <form action={action} className="space-y-4" onInput={() => setDirty(true)} onSubmit={() => setDirty(false)}>
        {initialValues?.id ? <input type="hidden" name="id" value={initialValues.id} /> : null}
        <div className="space-y-2">
          <Label htmlFor="title">Judul</Label>
          <Input id="title" name="title" required maxLength={200} defaultValue={initialValues?.title ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="body">Isi (teks biasa)</Label>
          <TextArea id="body" name="body" required maxLength={10_000} defaultValue={initialValues?.body ?? ""} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select id="status" name="status" defaultValue={initialValues?.status ?? "draft"}>
              <option value="draft">Draf</option>
              <option value="scheduled">Terjadwal</option>
              <option value="published">Terbit</option>
              <option value="hidden">Disembunyikan</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="startsAt">Mulai (opsional)</Label>
            <Input
              id="startsAt"
              name="startsAt"
              type="datetime-local"
              defaultValue={toLocalInput(initialValues?.startsAt)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endsAt">Berakhir (opsional)</Label>
            <Input
              id="endsAt"
              name="endsAt"
              type="datetime-local"
              defaultValue={toLocalInput(initialValues?.endsAt)}
            />
          </div>
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan pengumuman"}
        </Button>
      </form>

      {initialValues?.id ? (
        <form
          action={delAction}
          onSubmit={(e) => {
            confirm.guard(e, "Hapus pengumuman ini secara permanen?");
          }}
        >
          <input type="hidden" name="id" value={initialValues.id} />
          <Button type="submit" variant="outline" disabled={delPending}>
            {delPending ? "Menghapus…" : "Hapus"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
