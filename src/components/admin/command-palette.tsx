"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type CommandItem = {
  href: string;
  label: string;
  group: string;
};

export function AdminCommandPalette({ items }: { items: CommandItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        setQuery("");
        setActive(0);
      }
    };
    const onOpen = () => {
      setOpen(true);
      setQuery("");
      setActive(0);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("eps-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("eps-command-palette", onOpen);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(q));
  }, [items, query]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Perintah"
      description="Ctrl+K atau Cmd+K. Pilih menu admin."
      className="sm:max-w-md"
    >
      <label className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-background px-3">
        <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
        <span className="sr-only">Cari menu</span>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0)));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter" && filtered[active]) {
              event.preventDefault();
              go(filtered[active]!.href);
            }
          }}
          placeholder="Cari menu…"
          className="h-11 w-full bg-transparent text-sm outline-none"
          autoFocus
        />
      </label>
      <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto" role="listbox" aria-label="Hasil perintah">
        {filtered.length === 0 ? (
          <li className="px-2 py-3 text-sm text-muted-foreground">Tidak ada menu yang cocok.</li>
        ) : (
          filtered.map((item, index) => (
            <li key={item.href}>
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                className={cn(
                  "flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left text-sm",
                  index === active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
                onMouseEnter={() => setActive(index)}
                onClick={() => go(item.href)}
              >
                <span className="font-medium">{item.label}</span>
                <span className={cn("text-xs", index === active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {item.group}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </Dialog>
  );
}
