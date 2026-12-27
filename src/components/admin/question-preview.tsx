"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isMediaId(value: string) {
  return UUID_RE.test(value.trim());
}

export function QuestionPreview({
  section,
  prompt,
  passage,
  explanation,
  imageId,
  audioId,
  options,
  correct,
}: {
  section: "reading" | "listening" | null;
  prompt: string;
  passage: string;
  explanation: string;
  imageId: string;
  audioId: string;
  options: Array<{ text: string; imageId: string }>;
  correct: number;
}) {
  const [fontPx, setFontPx] = useState(18);
  const image = isMediaId(imageId) ? imageId.trim() : "";
  const audio = isMediaId(audioId) ? audioId.trim() : "";

  return (
    <aside className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-xs)] xl:sticky xl:top-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Pratinjau ujian</p>
          <p className="text-xs text-muted-foreground">Kunci terlihat di sini. Peserta tidak melihatnya.</p>
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="sm" onClick={() => setFontPx((size) => Math.max(16, size - 2))} aria-label="Perkecil teks">
            A−
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setFontPx((size) => Math.min(28, size + 2))} aria-label="Perbesar teks">
            A+
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone={section === "listening" ? "warning" : "primary"}>
          {section === "listening" ? "Mendengar" : section === "reading" ? "Membaca" : "Bagian"}
        </Badge>
        <Badge>Soal 1</Badge>
      </div>
      {passage.trim() ? (
        <p className="exam-prompt whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-sm leading-relaxed" lang="ko">
          {passage}
        </p>
      ) : null}
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/media/${image}`} alt="Pratinjau gambar soal" className="max-h-48 w-full rounded-xl border border-border object-contain" />
      ) : null}
      {audio ? (
        <audio controls preload="none" className="w-full" src={`/api/media/${audio}`}>
          Browser tidak mendukung audio.
        </audio>
      ) : null}
      <p className="exam-prompt font-medium leading-relaxed whitespace-pre-wrap" style={{ fontSize: fontPx }} lang="ko">
        {prompt.trim() || "Pertanyaan akan tampil di sini."}
      </p>
      <div className="space-y-2">
        {options.map((option, index) => {
          const position = index + 1;
          const selected = correct === position;
          const label = String.fromCharCode(65 + index);
          const optionImage = isMediaId(option.imageId) ? option.imageId.trim() : "";
          return (
            <div
              key={position}
              className={cn(
                "flex min-h-14 items-start gap-3 rounded-2xl border-2 p-3",
                selected ? "border-success/60 bg-success/10" : "border-border",
              )}
            >
              <span
                className={cn(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold",
                  selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
                aria-hidden
              >
                {label}
              </span>
              <span className="exam-option-text flex-1 pt-1 leading-relaxed whitespace-pre-wrap" style={{ fontSize: Math.max(16, fontPx - 2) }} lang="ko">
                {option.text.trim() || "—"}
                {selected ? " · kunci" : ""}
                {optionImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/media/${optionImage}`} alt={`Pilihan ${label}`} className="mt-2 max-h-32 rounded-lg border border-border object-contain" />
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
      {explanation.trim() ? (
        <p className="rounded-xl border border-border bg-muted/40 p-3 text-sm whitespace-pre-wrap text-muted-foreground" lang="ko">
          <span className="font-medium text-foreground">Pembahasan: </span>
          {explanation}
        </p>
      ) : null}
    </aside>
  );
}
