"use client";

import { useActionState } from "react";
import { importCsvAction, previewCsvAction } from "@/server/actions/content";
import type { CsvImportState } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function CsvImportForm() {
  const [preview, previewAction, previewPending] = useActionState(previewCsvAction, {} as CsvImportState);
  const [imported, importAction, importPending] = useActionState(importCsvAction, {} as CsvImportState);
  const state = imported.imported ? imported : preview;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">Format CSV</p>
        <p className="mt-2">Kolom wajib: <code>section,category,prompt,option1,option2,option3,option4,correct</code></p>
        <p className="mt-1">Opsional: <code>passage,explanation</code>. <code>section</code> = reading|listening. <code>correct</code> = 1–4.</p>
        <p className="mt-1">Semua baris diimpor sebagai <strong>draf</strong>. Pratinjau dulu sebelum impor.</p>
      </div>

      <form action={previewAction} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="preview-file">Berkas CSV</Label>
          <Input id="preview-file" name="file" type="file" accept=".csv,text/csv" required />
        </div>
        <Button type="submit" variant="secondary" disabled={previewPending}>
          {previewPending ? "Memeriksa…" : "Pratinjau"}
        </Button>
      </form>

      <form action={importAction} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="import-file">Impor CSV yang sama</Label>
          <Input id="import-file" name="file" type="file" accept=".csv,text/csv" required />
        </div>
        <Button type="submit" disabled={importPending}>
          {importPending ? "Mengimpor…" : "Impor sebagai draf"}
        </Button>
      </form>

      {state.message ? <p role="status" className="text-sm">{state.message}</p> : null}

      {state.preview?.length ? (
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
              {state.preview.map((row) => (
                <tr key={row.row} className="border-t border-border align-top">
                  <td className="px-3 py-3 font-medium">{row.row}</td>
                  <td className="px-3 py-3">
                    <Badge tone={row.ok ? "success" : "warning"}>{row.ok ? "Valid" : "Error"}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    {row.ok ? (
                      <span className="text-muted-foreground">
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
      ) : null}
    </div>
  );
}
