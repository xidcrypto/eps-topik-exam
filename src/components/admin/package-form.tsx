"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { UnsavedGuard } from "@/components/ui/unsaved-guard";
import { savePackageAction } from "@/server/actions/content";
import type { PackageFormState } from "@/lib/validation/content";
import { packageCompleteness } from "@/lib/package-completeness";
import { DEFAULT_PACKAGE_CONFIG, type PackageConfig } from "@/lib/package-config";
import { Button, buttonClassName } from "@/components/ui/button";
import { Input, Label, Select, TextArea } from "@/components/ui/input";

type QuestionOption = {
  id: string;
  prompt: string;
  section: "reading" | "listening";
  status: "draft" | "published";
  categoryName: string;
  hasAudio: boolean;
};

function sectionName(section: QuestionOption["section"]) {
  return section === "reading" ? "Baca" : "Dengar";
}

export function PackageForm({
  packageId,
  initial,
  questions,
  expected,
  pickerTruncated = false,
  trashed = false,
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
  expected: { reading: number; listening: number };
  pickerTruncated?: boolean;
  trashed?: boolean;
}) {
  const bound = savePackageAction.bind(null, packageId);
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<PackageFormState, FormData>(bound, {});
  const config = initial?.config ?? DEFAULT_PACKAGE_CONFIG;
  const byId = useMemo(() => new Map(questions.map((question) => [question.id, question])), [questions]);
  const [ordered, setOrdered] = useState<string[]>(() => (initial?.questionIds ?? []).filter((id) => byId.has(id)));
  const [sectionOrder, setSectionOrder] = useState(config.sectionOrder.join(","));
  const [status, setStatus] = useState<"draft" | "published">(initial?.status ?? "draft");
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const selected = new Set(ordered);
  const order = sectionOrder.split(",").filter((part): part is "reading" | "listening" => part === "reading" || part === "listening");
  const check = packageCompleteness({
    questions: ordered.flatMap((id) => {
      const question = byId.get(id);
      return question ? [{ ...question, trashed: false }] : [];
    }),
    sectionOrder: order,
    expected,
  });
  const publishBlocked = status === "published" && !check.publishable;
  const needle = query.trim().toLowerCase();
  const available = questions.filter((question) => {
    if (selected.has(question.id)) return false;
    if (sectionFilter && question.section !== sectionFilter) return false;
    if (!needle) return true;
    return question.prompt.toLowerCase().includes(needle) || question.categoryName.toLowerCase().includes(needle);
  });

  function markDirty() {
    if (!trashed) setDirty(true);
  }

  function move(id: string, direction: -1 | 1) {
    setOrdered((current) => {
      const index = current.indexOf(id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      if (!item) return current;
      copy.splice(next, 0, item);
      return copy;
    });
    markDirty();
  }

  function dropOn(targetId: string) {
    if (!dragging || dragging === targetId) return;
    setOrdered((current) => {
      const from = current.indexOf(dragging);
      const to = current.indexOf(targetId);
      if (from < 0 || to < 0) return current;
      const copy = [...current];
      const [item] = copy.splice(from, 1);
      if (!item) return current;
      copy.splice(to, 0, item);
      return copy;
    });
    setDragging(null);
    markDirty();
  }

  return (
    <form action={action} className="space-y-6" onInput={markDirty} onSubmit={() => setDirty(false)}>
      <UnsavedGuard dirty={dirty} />
      {ordered.map((id) => <input key={id} type="hidden" name="questionIds" value={id} />)}
      {trashed ? (
        <p role="status" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          Paket ini ada di sampah. Pulihkan sebelum mengubah.
        </p>
      ) : null}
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
          <Select
            id="status"
            name="status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value === "published" ? "published" : "draft");
              markDirty();
            }}
          >
            <option value="draft">Draf</option>
            <option value="published">Terbit</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sectionOrder">Urutan bagian</Label>
          <Select
            id="sectionOrder"
            name="sectionOrder"
            value={sectionOrder}
            onChange={(event) => {
              setSectionOrder(event.target.value);
              markDirty();
            }}
          >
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

      <div className="rounded-2xl border border-border bg-muted/30 p-4" role="status">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Kelengkapan paket</h2>
          <p className={check.publishable ? "text-sm font-medium text-success" : "text-sm font-medium text-warning"}>
            {check.publishable ? "Siap terbit" : "Belum lengkap untuk terbit"}
          </p>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Membaca {check.counts.reading}/{order.includes("reading") ? expected.reading : 0}
          {" · "}
          Mendengar {check.counts.listening}/{order.includes("listening") ? expected.listening : 0}
          {" · "}
          target dari Pengaturan → Ujian
        </p>
        {check.issues.length ? (
          <ul className="mt-3 space-y-1 text-sm">
            {check.issues.map((issue) => (
              <li key={issue.text} className={issue.level === "warn" ? "text-warning" : "text-destructive"}>{issue.text}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Jumlah soal sesuai pengaturan ujian, dan semua soal sudah terbit.</p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Soal dalam paket</h2>
            <p className="text-sm text-muted-foreground">Seret untuk mengurutkan, atau pakai tombol naik/turun.</p>
          </div>
          {state.errors?.questionIds ? <p className="text-sm text-destructive">{state.errors.questionIds.join(" ")}</p> : null}
          {ordered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-3 py-8 text-sm text-muted-foreground">Belum ada soal di paket ini.</p>
          ) : (
            <ol className="max-h-[32rem] space-y-2 overflow-y-auto">
              {ordered.map((id, index) => {
                const question = byId.get(id);
                return (
                  <li
                    key={id}
                    draggable
                    onDragStart={() => setDragging(id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => dropOn(id)}
                    className="flex items-center gap-1 rounded-xl border border-border bg-card p-2"
                  >
                    <span className="px-1 text-muted-foreground" aria-hidden><GripVertical className="h-4 w-4" /></span>
                    <span className="w-6 text-sm font-semibold tabular-nums">{index + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">
                        [{question ? sectionName(question.section) : "?"}] {question?.categoryName ?? "Soal"}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground" lang="ko">{question?.prompt ?? id}</span>
                    </span>
                    <button type="button" className={buttonClassName({ variant: "ghost", size: "icon", className: "h-11 w-11" })} aria-label="Naikkan soal" onClick={() => move(id, -1)}>
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button type="button" className={buttonClassName({ variant: "ghost", size: "icon", className: "h-11 w-11" })} aria-label="Turunkan soal" onClick={() => move(id, 1)}>
                      <ChevronDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={buttonClassName({ variant: "outline", size: "sm" })}
                      onClick={() => {
                        setOrdered((current) => current.filter((item) => item !== id));
                        markDirty();
                      }}
                    >
                      Keluarkan
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold">Tambah soal</h2>
            <p className="text-sm text-muted-foreground">{pickerTruncated ? "Menampilkan 400 soal terbaru." : "Soal yang belum masuk paket."}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari soal" aria-label="Cari soal" />
            <Select value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)} aria-label="Filter bagian">
              <option value="">Semua bagian</option>
              <option value="reading">Membaca</option>
              <option value="listening">Mendengar</option>
            </Select>
          </div>
          {available.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-3 py-8 text-sm text-muted-foreground">Tidak ada soal yang cocok.</p>
          ) : (
            <ul className="max-h-[32rem] space-y-2 overflow-y-auto">
              {available.map((question) => (
                <li key={question.id} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      [{sectionName(question.section)} · {question.status === "published" ? "Terbit" : "Draf"}] {question.categoryName}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground" lang="ko">{question.prompt}</span>
                  </span>
                  <button
                    type="button"
                    className={buttonClassName({ variant: "secondary", size: "sm" })}
                    onClick={() => {
                      setOrdered((current) => current.includes(question.id) ? current : [...current, question.id]);
                      markDirty();
                    }}
                  >
                    Tambah
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending || publishBlocked || trashed}>{pending ? "Menyimpan…" : "Simpan paket"}</Button>
        <Link href="/admin/packages" className={buttonClassName({ variant: "outline" })}>Kembali</Link>
      </div>
      {publishBlocked ? <p className="text-sm text-destructive">Lengkapi paket, atau simpan sebagai draf.</p> : null}
    </form>
  );
}
