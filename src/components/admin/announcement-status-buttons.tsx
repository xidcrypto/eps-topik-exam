"use client";

import { useActionState } from "react";
import {
  setAnnouncementStatusAction,
  type AnnouncementActionState,
} from "@/server/actions/announcements";
import { buttonClassName } from "@/components/ui/button";

const initial: AnnouncementActionState = {};

export function AnnouncementStatusButtons({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setAnnouncementStatusAction, initial);

  return (
    <div className="flex flex-wrap justify-end gap-1">
      {status !== "published" ? (
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="published" />
          <button type="submit" disabled={pending} className={buttonClassName({ variant: "outline", size: "sm" })}>
            Terbit
          </button>
        </form>
      ) : null}
      {status !== "hidden" ? (
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="hidden" />
          <button type="submit" disabled={pending} className={buttonClassName({ variant: "ghost", size: "sm" })}>
            Sembunyi
          </button>
        </form>
      ) : null}
      {state.message ? <span className="w-full text-right text-xs text-muted-foreground">{state.message}</span> : null}
    </div>
  );
}
