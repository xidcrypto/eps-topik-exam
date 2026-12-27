"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import { savePackageAction } from "@/server/actions/content";
import type { PackageFormState } from "@/lib/validation/content";
import { DEFAULT_PACKAGE_CONFIG, type PackageConfig } from "@/lib/package-config";
import { Button, buttonClassName } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";

type QuestionOption = {
  id: string;
  prompt: string;
  section: "reading" | "listening";
  status: "draft" | "published";
  categoryName: string;
};

export function PackageForm({
  packageId,
  initial,
  questions,
}: {
  packageId?: string;
  initial?: {
    title?: string;
    description?: string | null;
    status?: "draft" | "published";
    config?: PackageConfig;
    questionIds?: string[];
  };
  questions: QuestionOption[];
}) {
  const bound = savePackageAction.bind(null, packageId);
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<PackageFormState, FormData>(bound, {});
  const config = initial?.config ?? DEFAULT_PACKAGE_CONFIG;
  const selected = new Set(initial?.questionIds ?? []);

  return (
    <form action={action} className="space-y-6" onInput={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <UnsavedGuard dirty={dirty} />
      {state.message ? <p role="alert" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">{state.message}</p> : null}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Judul paket</Label>
          <Input id="title" name="title" required defaultValue={initial?.title ?? ""} maxLength={200} />
          {state.errors?.title ? <p className="text-sm text-destructive">{state.errors.title.join(" ")}</p> : null}
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Deskripsi</Label>
          <TextArea id="description" name="description" defaultValue={initial?.description ?? ""} maxLength={2000} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={initial?.status ?? "draft"}>
            <option value="draft">Draf</option>
            <option value="published">Terbit</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sectionOrder">Urutan bagian</Label>
          <Select id="sectionOrder" name="sectionOrder" defaultValue={config.sectionOrder.join(",")}>
            <option value="reading,listening">Membaca → Mendengar</option>
            <option value="listening,reading">Mendengar → Membaca</option>
            <option value="reading">Hanya membaca</option>
            <option value="listening">Hanya mendengar</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="readingDuration">Durasi membaca (menit)</Label>
          <Input id="readingDuration" name="readingDuration" type="number" min={1} max={180} defaultValue={config.sectionDurationsMinutes.reading} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="listeningDuration">Durasi mendengar (menit)</Label>
          <Input id="listeningDuration" name="listeningDuration" type="number" min={1} max={180} defaultValue={config.sectionDurationsMinutes.listening} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pointsPerQuestion">Poin per soal</Label>
          <Input id="pointsPerQuestion" name="pointsPerQuestion" type="number" step="0.5" min={0.5} max={10} defaultValue={config.pointsPerQuestion} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="passingScore">Nilai lulus</Label>
          <Input id="passingScore" name="passingScore" type="number" min={0} max={200} defaultValue={config.passingScore} />
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Soal dalam paket</legend>
        <p className="text-sm text-muted-foreground">Urutan mengikuti centang dari atas ke bawah pada daftar ini.</p>
        {state.errors?.questionIds ? <p className="text-sm text-destructive">{state.errors.questionIds.join(" ")}</p> : null}
        <div className="max-h-[28rem] space-y-2 overflow-y-auto rounded-xl border border-border p-3">
          {questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada soal. Buat soal terlebih dulu.</p>
          ) : questions.map((question) => (
            <label key={question.id} className="flex min-h-12 items-start gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
              <input
                type="checkbox"
                name="questionIds"
                value={question.id}
                defaultChecked={selected.has(question.id)}
                className="mt-1 size-4"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  [{question.section === "reading" ? "Baca" : "Dengar"} · {question.status}] {question.categoryName}
                </span>
                <span className="block truncate text-sm text-muted-foreground">{question.prompt}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan paket"}</Button>
        <Link href="/admin/packages" className={buttonClassName({ variant: "outline" })}>Kembali</Link>
      </div>
    </form>
  );
}
