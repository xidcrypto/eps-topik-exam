"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { QuestionPreview, isMediaId } from "@/components/admin/question-preview";
import { MediaUploader } from "@/components/admin/media-uploader";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import { autosaveQuestionDraftAction, saveQuestionAction } from "@/server/actions/content";
import type { QuestionFormState } from "@/lib/validation/content";
import { Button, buttonClassName } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";

type CategoryOption = { id: string; name: string; section: "reading" | "listening" };
type OptionDraft = { text: string; imageId: string };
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

function blankOptions(initial?: QuestionValues["options"]): OptionDraft[] {
  return [1, 2, 3, 4].map((position) => {
    const option = initial?.find((item) => item.position === position);
    return { text: option?.text ?? "", imageId: option?.imageId ?? "" };
  });
}

function snapshotOf(input: {
  categoryId: string;
  prompt: string;
  passage: string;
  explanation: string;
  imageId: string;
  audioId: string;
  status: "draft" | "published";
  correct: number;
  options: OptionDraft[];
}) {
  return JSON.stringify(input);
}

export function QuestionForm({
  categories,
  initial,
  questionId: initialQuestionId,
  trashed = false,
}: {
  categories: CategoryOption[];
  initial?: QuestionValues;
  questionId?: string;
  trashed?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const savingRef = useRef(false);
  const queuedRef = useRef(false);
  const bound = saveQuestionAction.bind(null, initialQuestionId);
  const [state, action, pending] = useActionState<QuestionFormState, FormData>(bound, {});
  const [questionId, setQuestionId] = useState(initialQuestionId);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [status, setStatus] = useState<"draft" | "published">(initial?.status ?? "draft");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [passage, setPassage] = useState(initial?.passage ?? "");
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [imageId, setImageId] = useState(initial?.imageId ?? "");
  const [audioId, setAudioId] = useState(initial?.audioId ?? "");
  const [correct, setCorrect] = useState(initial?.options?.find((option) => option.isCorrect)?.position ?? 1);
  const [options, setOptions] = useState<OptionDraft[]>(() => blankOptions(initial?.options));
  const [saveNote, setSaveNote] = useState("");
  const snapshot = snapshotOf({ categoryId, prompt, passage, explanation, imageId, audioId, status, correct, options });
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const allowAutosave = !trashed && (initial?.status ?? "draft") !== "published";
  const dirty = snapshot !== savedSnapshot;
  const section = categories.find((category) => category.id === categoryId)?.section ?? null;
  const mediaOk = [imageId, audioId, ...options.map((option) => option.imageId)].every((value) => !value.trim() || isMediaId(value));
  const ready = Boolean(categoryId) && prompt.trim().length > 0 && mediaOk;

  const flushRef = useRef(async () => {});

  useEffect(() => {
    flushRef.current = async () => {
      if (!allowAutosave || status !== "draft" || !ready || pending) return;
      if (savingRef.current) {
        queuedRef.current = true;
        return;
      }
      const form = formRef.current;
      if (!form) return;
      const sent = snapshot;
      savingRef.current = true;
      setSaveNote("Menyimpan draf…");
      try {
        const data = new FormData(form);
        data.set("status", "draft");
        if (questionId) data.set("questionId", questionId);
        const result = await autosaveQuestionDraftAction(questionId, data);
        if (!result.ok) {
          setSaveNote(result.message);
          return;
        }
        setSavedSnapshot(sent);
        setSaveNote("Draf tersimpan otomatis");
        if (!questionId) {
          setQuestionId(result.id);
          window.history.replaceState(null, "", `/admin/questions/${result.id}`);
        }
      } catch {
        setSaveNote("Gagal menyimpan draf.");
      } finally {
        savingRef.current = false;
        if (queuedRef.current) {
          queuedRef.current = false;
          void flushRef.current();
        }
      }
    };
  }, [allowAutosave, pending, questionId, ready, snapshot, status]);

  useEffect(() => {
    if (!allowAutosave || status !== "draft" || !dirty || !ready || pending) return;
    const timer = window.setTimeout(() => {
      void flushRef.current();
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [allowAutosave, dirty, pending, ready, snapshot, status]);

  function updateOption(index: number, patch: Partial<OptionDraft>) {
    setOptions((current) => current.map((option, optionIndex) => (optionIndex === index ? { ...option, ...patch } : option)));
  }

  const autosaveHint = trashed
    ? "Pulihkan soal dari sampah sebelum mengubah."
    : !allowAutosave || status !== "draft"
    ? "Simpan otomatis nonaktif. Soal terbit hanya diubah lewat tombol Simpan."
    : !mediaOk
      ? "ID media harus UUID yang valid sebelum disimpan otomatis."
      : !ready
        ? "Isi kategori dan pertanyaan agar draf tersimpan otomatis."
        : dirty
          ? "Perubahan akan disimpan otomatis."
          : saveNote;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <form ref={formRef} action={action} className="space-y-6" autoComplete="off">
        <UnsavedGuard dirty={dirty && !pending} />
        {questionId ? <input type="hidden" name="questionId" value={questionId} /> : null}
        {state.message ? <p role="alert" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">{state.message}</p> : null}

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="categoryId">Kategori</Label>
            <Select id="categoryId" name="categoryId" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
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
            <Select id="status" name="status" value={status} onChange={(event) => setStatus(event.target.value === "published" ? "published" : "draft")}>
              <option value="draft">Draf</option>
              <option value="published">Terbit</option>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="prompt">Pertanyaan (한국어)</Label>
          <TextArea id="prompt" name="prompt" required value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={4000} lang="ko" className="exam-prompt" />
          {state.errors?.prompt ? <p className="text-sm text-destructive">{state.errors.prompt.join(" ")}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="passage">Wacana / bacaan (opsional)</Label>
          <TextArea id="passage" name="passage" value={passage} onChange={(event) => setPassage(event.target.value)} maxLength={8000} lang="ko" className="exam-prompt" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="explanation">Penjelasan (opsional)</Label>
          <TextArea id="explanation" name="explanation" value={explanation} onChange={(event) => setExplanation(event.target.value)} maxLength={4000} lang="ko" />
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
            {options.map((option, index) => {
              const position = index + 1;
              return (
                <div key={position} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[auto_1fr]">
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
                    <input
                      type="radio"
                      name="correct"
                      value={position}
                      checked={correct === position}
                      onChange={() => setCorrect(position)}
                      required
                      className="size-4"
                    />
                    Benar
                  </label>
                  <div className="space-y-2">
                    <Label htmlFor={`option${position}`}>Pilihan {position}</Label>
                    <Input
                      id={`option${position}`}
                      name={`option${position}`}
                      value={option.text}
                      onChange={(event) => updateOption(index, { text: event.target.value })}
                      maxLength={1000}
                      lang="ko"
                      className="exam-option-text"
                    />
                    <Input
                      name={`option${position}ImageId`}
                      value={option.imageId}
                      onChange={(event) => updateOption(index, { imageId: event.target.value })}
                      placeholder="ID gambar pilihan (opsional)"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || trashed}>{pending ? "Menyimpan…" : "Simpan soal"}</Button>
          <Link href="/admin/questions" className={buttonClassName({ variant: "outline" })}>Kembali</Link>
          <p className="text-sm text-muted-foreground" role="status">{autosaveHint}</p>
        </div>
        {!initialQuestionId && questionId ? (
          <p className="text-sm text-muted-foreground">
            Draf dibuat.{" "}
            <Link href={`/admin/questions/${questionId}`} className="font-medium text-primary hover:underline">
              Buka halaman soal
            </Link>{" "}
            untuk salin dan riwayat.
          </p>
        ) : null}
      </form>

      <QuestionPreview
        section={section}
        prompt={prompt}
        passage={passage}
        explanation={explanation}
        imageId={imageId}
        audioId={audioId}
        options={options}
        correct={correct}
      />
    </div>
  );
}
