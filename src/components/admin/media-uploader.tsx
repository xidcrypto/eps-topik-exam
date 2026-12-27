"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input, Label } from "@/components/ui/input";

type UploadResult = {
  ok: boolean;
  message?: string;
  media?: { id: string; type: "image" | "audio"; mime: string; originalName: string };
};

export function MediaUploader({
  accept,
  label,
  onUploaded,
}: {
  accept: string;
  label: string;
  onUploaded?: (media: NonNullable<UploadResult["media"]>) => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string>();
  const [lastId, setLastId] = useState<string>();

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPending(true);
    setMessage(undefined);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body, credentials: "same-origin" });
      const result = (await response.json()) as UploadResult;
      if (!result.ok || !result.media) {
        setMessage(result.message ?? "Unggahan gagal.");
        return;
      }
      setLastId(result.media.id);
      setMessage(`Berhasil: ${result.media.originalName}`);
      onUploaded?.(result.media);
      router.refresh();
    } catch {
      setMessage("Unggahan gagal.");
    } finally {
      setPending(false);
      event.target.value = "";
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-dashed border-border p-4">
      <Label htmlFor={`upload-${label}`}>{label}</Label>
      <Input id={`upload-${label}`} type="file" accept={accept} disabled={pending} onChange={onChange} />
      <p className="text-xs text-muted-foreground">MIME dicek dari isi berkas. Gambar max 5 MB, audio max 20 MB.</p>
      {pending ? <p className="text-sm text-muted-foreground">Mengunggah…</p> : null}
      {message ? <p className="text-sm" role="status">{message}</p> : null}
      {lastId ? <p className="break-all text-xs text-muted-foreground">ID media: {lastId}</p> : null}
    </div>
  );
}
