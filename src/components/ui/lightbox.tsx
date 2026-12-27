"use client";

import { useOverlay } from "@/components/ui/use-overlay";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function Lightbox({
  open,
  onOpenChange,
  src,
  alt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string;
  alt: string;
}) {
  const panelRef = useOverlay({ open, onClose: () => onOpenChange(false) });
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
      <button type="button" className="absolute inset-0 bg-[var(--overlay)]" aria-label="Tutup gambar" onClick={() => onOpenChange(false)} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={alt} tabIndex={-1} className="relative z-[1] outline-none">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute -top-12 right-0"
          aria-label="Tutup"
          onClick={() => onOpenChange(false)}
        >
          <X className="h-5 w-5" />
        </Button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="max-h-[85dvh] max-w-[92vw] rounded-xl object-contain shadow-[var(--shadow-lift)]" />
      </div>
    </div>
  );
}
