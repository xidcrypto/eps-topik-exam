"use client";

import { useState } from "react";
import { IMPORT_FIELDS, type ImportMapping } from "@/lib/import-sheet";
import type { CsvImportState } from "@/lib/validation/content";
import { importMappedAction, inspectImportAction, previewMappedImportAction, type ImportInspect } from "@/server/actions/content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";

const steps = ["Unggah", "Petakan", "Pratinjau", "Impor"];

function fileKey(file: File, mapping: ImportMapping | null) {
  return `${file.name}:${file.size}:${file.lastModified}:${JSON.stringify(mapping ?? {})}`;
}

export function ImportWizard() {
  const [file, setFile] = useState<File | null>(null);
  const [inspect, setInspect] = useState<ImportInspect | null>(null);
  const [mapping, setMapping] = useState<ImportMapping | null>(null);
  const [step, setStep] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"read" | "preview" | "import" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [preview, setPreview] = useState<CsvImportState>({});
  const [previewKey, setPreviewKey] = useState("");
  const [imported, setImported] = useState<CsvImportState>({});
  const currentKey = file && mapping ? fileKey(file, mapping) : "";
  const shown = imported.imported != null ? imported : preview;
  const previewMatches = Boolean(currentKey) && previewKey === currentKey;
  const validCount = previewMatches ? (shown.preview?.filter((row) => row.ok).length ?? 0) : 0;

  function payload() {
    const body = new FormData();
    if (file) body.set("file", file);
    body.set("mapping", JSON.stringify(mapping ?? {}));
    return body;
  }

  async function inspectFile(next: File) {
    setBusy("read");
    setNote("");
    setPreview({});
    setPreviewKey("");
    setImported({});
    try {
      const body = new FormData();
      body.set("file", next);
      const result = await inspectImportAction(body);
      if (!result.ok) {
        setInspect(null);
        setNote(result.message);
        setStep(0);
        return;
      }
      setInspect(result.inspect);
      setMapping(result.inspect.suggested);
      setStep(1);
    } catch {
      setNote("Gagal membaca berkas.");
    } finally {
      setBusy(null);
    }
  }

  async function runPreview() {
    if (!file || !mapping) return;
    setBusy("preview");
    setNote("");
    setImported({});
    const key = fileKey(file, mapping);
    try {
      const result = await previewMappedImportAction({}, payload());
      setPreview(result);
      setPreviewKey(result.preview ? key : "");
      setStep(2);
      if (!result.preview && result.message) setNote(result.message);
    } catch {
      setNote("Gagal memeriksa berkas.");
    } finally {
      setBusy(null);
    }
  }

  async function runImport() {
    if (!file || !mapping || !previewMatches) return;
    setConfirmOpen(false);
    setBusy("import");
    setNote("");
    try {
      const result = await importMappedAction({}, payload());
      setImported(result);
      setStep(3);
      if (result.message && result.imported == null) setNote(result.message);
    } catch {
      setNote("Gagal mengimpor soal.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, index) => (
          <li key={label} className={index === step ? "rounded-xl bg-primary-soft px-3 py-2 text-sm font-semibold text-primary" : "rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground"}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">Impor CSV atau Excel</p>
        <p className="mt-2">Unggah berkas, petakan kolom, periksa error per baris, lalu impor yang valid sebagai draf.</p>
        <p className="mt-1">Kolom yang dikenali: section, category, prompt, option1–4, correct. Nama Indonesia seperti Bagian dan Pertanyaan juga dikenali.</p>
      </div>

      <form
        className="space-y-4 rounded-2xl border border-border bg-card p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (file) void inspectFile(file);
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="import-file">Berkas</Label>
          <Input
            id="import-file"
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required={!file}
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              setFile(next);
              setInspect(null);
              setMapping(null);
              setPreview({});
              setPreviewKey("");
              setImported({});
              setStep(0);
            }}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={!file || busy !== null}>
          {busy === "read" ? "Membaca…" : "Baca kolom"}
        </Button>
      </form>

      {note ? <p role="alert" className="text-sm text-destructive">{note}</p> : null}

      {inspect && mapping ? (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div>
            <h2 className="text-lg font-semibold">Petakan kolom</h2>
            <p className="text-sm text-muted-foreground">{inspect.rowCount} baris data{inspect.truncated ? " · hanya 500 baris pertama" : ""}.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {IMPORT_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1">
                <Label htmlFor={`map-${field.key}`}>{field.label}{field.required ? " *" : ""}</Label>
                <Select
                  id={`map-${field.key}`}
                  value={mapping[field.key] == null ? "" : String(mapping[field.key])}
                  onChange={(event) => {
                    const value = event.target.value;
                    setMapping((current) => current ? { ...current, [field.key]: value === "" ? null : Number(value) } : current);
                    setImported({});
                    setStep(1);
                  }}
                >
                  <option value="">{field.required ? "Pilih kolom" : "Tidak dipakai"}</option>
                  {inspect.headers.map((header, index) => (
                    <option key={`${header}-${index}`} value={index}>{header}</option>
                  ))}
                </Select>
                {mapping[field.key] != null && inspect.samples[0] ? (
                  <p className="truncate text-xs text-muted-foreground" lang="ko">Contoh: {inspect.samples[0][mapping[field.key]!] || "—"}</p>
                ) : null}
              </div>
            ))}
          </div>
          <Button type="button" variant="secondary" disabled={busy !== null} onClick={() => void runPreview()}>
            {busy === "preview" ? "Memeriksa…" : "Pratinjau"}
          </Button>
        </div>
      ) : null}

      {previewMatches && shown.message ? <p role="status" className="text-sm">{shown.message}</p> : null}

      {previewMatches && shown.preview?.length ? (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-muted/60">
                <tr>
                  <th className="px-3 py-3">Baris</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Detail</th>
                </tr>
              </thead>
              <tbody>
                {shown.preview.map((row) => (
                  <tr key={row.row} className="border-t border-border align-top">
                    <td className="px-3 py-3 font-medium">{row.row}</td>
                    <td className="px-3 py-3">
                      <Badge tone={row.ok ? "success" : "warning"}>{row.ok ? "Valid" : "Error"}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      {row.ok ? (
                        <span className="text-muted-foreground" lang="ko">
                          [{row.data?.section}] {row.data?.category}: {row.data?.prompt.slice(0, 80)}
                        </span>
                      ) : (
                        <span className="text-destructive">{row.errors.join(" · ")}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button type="button" disabled={busy !== null || validCount === 0} onClick={() => setConfirmOpen(true)}>
            {busy === "import" ? "Mengimpor…" : `Impor ${validCount} soal sebagai draf`}
          </Button>
          <Dialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            title="Impor soal"
            description={`${validCount} baris valid akan menjadi draf. Baris error dilewati.`}
            footer={(
              <>
                <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>Batal</Button>
                <Button type="button" disabled={busy !== null} onClick={() => void runImport()}>Impor</Button>
              </>
            )}
          >
            <p className="text-sm text-muted-foreground">Soal impor tidak langsung terbit.</p>
          </Dialog>
        </div>
      ) : null}
    </div>
  );
}
