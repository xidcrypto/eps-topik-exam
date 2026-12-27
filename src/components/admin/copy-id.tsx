"use client";

import { useState } from "react";
import { buttonClassName } from "@/components/ui/button";

export function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={buttonClassName({ variant: "outline", size: "sm" })}
      onClick={() => {
        void navigator.clipboard.writeText(id).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? "Tersalin" : "Salin ID"}
    </button>
  );
}
