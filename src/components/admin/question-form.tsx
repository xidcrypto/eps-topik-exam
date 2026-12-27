"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import { saveQuestionAction } from "@/server/actions/content";
import type { QuestionFormState } from "@/lib/validation/content";
import { Button, buttonClassName } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";
import { MediaUploader } from "@/components/admin/media-uploader";

type CategoryOption = { id: string; name: string; section: "reading" | "listening" };
type QuestionValues = {
  categoryId?: string;
  prompt?: string;
  passage?: string | null;
  explanation?: string | null;
  imageId?: string | null;
  audioId?: string | null;
  status?: "draft" | "published";
  options?: Array<{ position: number; text?: string | null; imageId?: string | null; isCorrect: boolean }>;
};

export function QuestionForm({
  categories,
  initial,
  questionId,
}: {
  categories: CategoryOption[];
  initial?: QuestionValues;
  questionId?: string;
}) {
  const bound = saveQuestionAction.bind(null, questionId);
  const [state, action, pending] = useActionState<QuestionFormState, FormData>(bound, {});
  const [dirty, setDirty] = useState(false);
  const [imageId, setImageId] = useState(initial?.imageId ?? "");
  const [audioId, setAudioId] = useState(initial?.audioId ?? "");
  const correctDefault = initial?.options?.find((option) => option.isCorrect)?.position ?? 1;

  return (
    <form action={action} className="space-y-6" onInput={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <UnsavedGuard dirty={dirty} />
      {state.message ? <p role="alert" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">{state.message}</p> : null}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="categoryId">Kategori</Label>
          <Select id="categoryId" name="categoryId" required defaultValue={initial?.categoryId ?? ""}>
            <option value="" disabled>Pilih kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.section === "reading" ? "Membaca" : "Mendengar"} — {category.name}
              </option>
            ))}
          </Select>
          {state.errors?.categoryId ? <p className="text-sm text-destructive">{state.errors.categoryId.join(" ")}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={initial?.status ?? "draft"}>
            <option value="draft">Draf</option>
            <option value="published">Terbit</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prompt">Pertanyaan (한국어)</Label>
        <TextArea id="prompt" name="prompt" required defaultValue={initial?.prompt ?? ""} maxLength={4000} />
        {state.errors?.prompt ? <p className="text-sm text-destructive">{state.errors.prompt.join(" ")}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="passage">Wacana / bacaan (opsional)</Label>
        <TextArea id="passage" name="passage" defaultValue={initial?.passage ?? ""} maxLength={8000} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="explanation">Penjelasan (opsional)</Label>
        <TextArea id="explanation" name="explanation" defaultValue={initial?.explanation ?? ""} maxLength={4000} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Label htmlFor="imageId">ID gambar soal</Label>
          <Input id="imageId" name="imageId" value={imageId} onChange={(event) => setImageId(event.target.value)} placeholder="UUID gambar" />
          <MediaUploader accept="image/jpeg,image/png,image/webp" label="Unggah gambar" onUploaded={(media) => setImageId(media.id)} />
        </div>
        <div className="space-y-3">
          <Label htmlFor="audioId">ID audio soal</Label>
          <Input id="audioId" name="audioId" value={audioId} onChange={(event) => setAudioId(event.target.value)} placeholder="UUID audio" />
          <MediaUploader accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4" label="Unggah audio" onUploaded={(media) => setAudioId(media.id)} />
          {state.errors?.audioId ? <p className="text-sm text-destructive">{state.errors.audioId.join(" ")}</p> : null}
        </div>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Empat pilihan jawaban</legend>
        {state.errors?.options ? <p className="text-sm text-destructive">{state.errors.options.join(" ")}</p> : null}
        <div className="space-y-3">
          {[1, 2, 3, 4].map((position) => {
            const option = initial?.options?.find((item) => item.position === position);
            return (
              <div key={position} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[auto_1fr]">
                <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
                  <input type="radio" name="correct" value={position} defaultChecked={correctDefault === position} required className="size-4" />
                  Benar
                </label>
                <div className="space-y-2">
                  <Label htmlFor={`option${position}`}>Pilihan {position}</Label>
                  <Input id={`option${position}`} name={`option${position}`} defaultValue={option?.text ?? ""} maxLength={1000} />
                  <Input name={`option${position}ImageId`} defaultValue={option?.imageId ?? ""} placeholder="ID gambar pilihan (opsional)" />
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan soal"}</Button>
        <Link href="/admin/questions" className={buttonClassName({ variant: "outline" })}>Kembali</Link>
      </div>
    </form>
  );
}
