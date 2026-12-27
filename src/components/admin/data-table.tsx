"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { Columns3, SlidersHorizontal } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type FilterField =
  | { kind: "text"; name: string; label: string; placeholder?: string; defaultValue?: string }
  | { kind: "select"; name: string; label: string; defaultValue?: string; options: Array<{ value: string; label: string }> }
  | { kind: "date"; name: string; label: string; defaultValue?: string };

export type TableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  sort?: string;
  className?: string;
};

export type BulkAction = {
  value: string;
  label: string;
  variant?: "danger" | "outline" | "secondary";
  confirm?: string;
  /** User must type this phrase. Checked again on the server. */
  typed?: string;
};

const hiddenColumnCache = new Map<string, { raw: string | null; value: string[] }>();

function readHiddenColumns(storageKey: string) {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    raw = null;
  }
  const cached = hiddenColumnCache.get(storageKey);
  if (cached && cached.raw === raw) return cached.value;
  let value: string[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      value = Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
    } catch {
      value = [];
    }
  }
  hiddenColumnCache.set(storageKey, { raw, value });
  return value;
}

function queryHref(pathname: string, query: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  const merged = { ...query, ...patch };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function FilterFields({
  fields,
  idPrefix,
}: {
  fields: FilterField[];
  idPrefix: string;
}) {
  return (
    <>
      {fields.map((field) => {
        const id = `${idPrefix}-${field.name}`;
        if (field.kind === "select") {
          return (
            <div key={field.name} className="space-y-1">
              <Label htmlFor={id}>{field.label}</Label>
              <Select id={id} name={field.name} defaultValue={field.defaultValue ?? ""}>
                {field.options.map((option) => (
                  <option key={option.value || "empty"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          );
        }
        return (
          <div key={field.name} className="space-y-1">
            <Label htmlFor={id}>{field.label}</Label>
            <Input
              id={id}
              name={field.name}
              type={field.kind === "date" ? "date" : "text"}
              placeholder={field.kind === "text" ? field.placeholder : undefined}
              defaultValue={field.defaultValue ?? ""}
            />
          </div>
        );
      })}
    </>
  );
}

export function FilterBar({
  action,
  fields,
  extras,
}: {
  action: string;
  fields: FilterField[];
  extras?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const form = (prefix: string) => (
    <form method="get" action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <FilterFields fields={fields} idPrefix={prefix} />
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button type="submit" className={buttonClassName({ size: "sm" })}>
          Terapkan
        </button>
        {extras}
      </div>
    </form>
  );

  return (
    <div className="space-y-3">
      <div className="hidden rounded-2xl border border-border bg-card p-4 md:block">{form("filter")}</div>
      <div className="md:hidden">
        <button type="button" className={buttonClassName({ variant: "outline", size: "sm" })} onClick={() => setOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filter
        </button>
        <Sheet open={open} onOpenChange={setOpen} title="Filter">
          {form("sheet")}
        </Sheet>
      </div>
    </div>
  );
}

export function DataTable<T extends { id: string }>({
  tableId,
  pathname,
  query,
  columns,
  rows,
  page,
  pageSize,
  total,
  sort,
  dir,
  empty,
  bulkAction,
  bulkActions,
}: {
  tableId: string;
  pathname: string;
  query: Record<string, string | undefined>;
  columns: Array<TableColumn<T>>;
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
  sort?: string;
  dir?: "asc" | "desc";
  empty: string;
  bulkAction?: (formData: FormData) => void | Promise<void>;
  bulkActions?: BulkAction[];
}) {
  const storageKey = `admin-cols:${tableId}`;
  const hidden = useSyncExternalStore(
    (listener) => {
      const onStorage = () => listener();
      window.addEventListener("storage", onStorage);
      window.addEventListener("admin-cols", onStorage);
      return () => {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("admin-cols", onStorage);
      };
    },
    () => readHiddenColumns(storageKey),
    () => [] as string[],
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingBulk, setPendingBulk] = useState<BulkAction | null>(null);
  const [phrase, setPhrase] = useState("");
  const phraseId = useId();
  const visible = columns.filter((column) => !hidden.includes(column.id));
  const shown = visible.length ? visible : columns.slice(0, 1);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const allChecked = rows.length > 0 && rows.every((row) => selected.includes(row.id));

  function toggleColumn(id: string) {
    const next = hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id];
    const stillVisible = columns.filter((column) => !next.includes(column.id));
    if (!stillVisible.length) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* ignore private mode */
    }
    window.dispatchEvent(new Event("admin-cols"));
  }

  function sortHref(key: string) {
    const nextDir = sort === key && dir !== "asc" ? "asc" : "desc";
    return queryHref(pathname, query, { sort: key, dir: nextDir, page: undefined });
  }

  function toggleAll() {
    setSelected(allChecked ? [] : rows.map((row) => row.id));
  }

  function toggleOne(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  const pager = (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>
        Halaman {page} / {totalPages} · {total} baris
      </span>
      {page > 1 ? (
        <Link className={buttonClassName({ variant: "outline", size: "sm" })} href={queryHref(pathname, query, { page: String(page - 1) })}>
          Sebelumnya
        </Link>
      ) : null}
      {page < totalPages ? (
        <Link className={buttonClassName({ variant: "outline", size: "sm" })} href={queryHref(pathname, query, { page: String(page + 1) })}>
          Berikutnya
        </Link>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {bulkAction && bulkActions?.length ? (
          <form action={bulkAction} className="flex flex-wrap items-center gap-2">
            {selected.map((id) => (
              <input key={id} type="hidden" name="ids" value={id} />
            ))}
            {pendingBulk?.typed ? <input type="hidden" name="confirmPhrase" value={phrase} /> : null}
            <span className="text-sm text-muted-foreground">{selected.length} dipilih</span>
            {bulkActions.map((item) => (
              <button
                key={item.value}
                type="submit"
                name="intent"
                value={item.value}
                disabled={selected.length === 0}
                className={buttonClassName({ variant: item.variant ?? "outline", size: "sm" })}
                onClick={(event) => {
                  if (!item.confirm && !item.typed) return;
                  if (pendingBulk?.value === item.value && (!item.typed || phrase === item.typed)) return;
                  event.preventDefault();
                  setPhrase("");
                  setPendingBulk(item);
                }}
              >
                {item.label}
              </button>
            ))}
          </form>
        ) : (
          <span />
        )}
        <div className="relative">
          <button
            type="button"
            className={buttonClassName({ variant: "outline", size: "sm" })}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Columns3 className="h-4 w-4" aria-hidden />
            Kolom
          </button>
          {menuOpen ? (
            <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-lift)]">
              {columns.map((column) => (
                <label key={column.id} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={!hidden.includes(column.id)}
                    onChange={() => toggleColumn(column.id)}
                  />
                  {column.header}
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="sticky top-16 z-20 bg-card shadow-[0_1px_0_var(--border)]">
            <tr className="text-muted-foreground">
              {bulkAction ? (
                <th className="w-12 px-3 py-3">
                  <input type="checkbox" className="size-4" checked={allChecked} onChange={toggleAll} aria-label="Pilih semua di halaman ini" />
                </th>
              ) : null}
              {shown.map((column) => (
                <th key={column.id} className={cn("px-3 py-3 font-medium", column.className)}>
                  {column.sort ? (
                    <Link href={sortHref(column.sort)} className="inline-flex min-h-11 items-center gap-1 hover:text-foreground">
                      {column.header}
                      {sort === column.sort ? (dir === "asc" ? " ↑" : " ↓") : ""}
                    </Link>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={shown.length + (bulkAction ? 1 : 0)} className="px-4 py-10 text-muted-foreground">
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-border align-top">
                  {bulkAction ? (
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        className="size-4"
                        checked={selected.includes(row.id)}
                        onChange={() => toggleOne(row.id)}
                        aria-label={`Pilih ${row.id}`}
                      />
                    </td>
                  ) : null}
                  {shown.map((column) => (
                    <td key={column.id} className={cn("px-3 py-3", column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-sm text-muted-foreground">{empty}</p>
        ) : (
          rows.map((row) => (
            <article key={row.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
              {bulkAction ? (
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={selected.includes(row.id)} onChange={() => toggleOne(row.id)} />
                  Pilih
                </label>
              ) : null}
              {shown.map((column) => (
                <div key={column.id} className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{column.header}</p>
                  <div className="text-sm">{column.cell(row)}</div>
                </div>
              ))}
            </article>
          ))
        )}
      </div>

      {pager}

      <Dialog
        open={Boolean(pendingBulk)}
        onOpenChange={(open) => {
          if (!open) setPendingBulk(null);
        }}
        title={pendingBulk?.label ?? "Konfirmasi"}
        description={pendingBulk?.confirm}
        footer={
          pendingBulk ? (
            <form action={bulkAction} className="flex flex-wrap justify-end gap-2">
              {selected.map((id) => (
                <input key={id} type="hidden" name="ids" value={id} />
              ))}
              <input type="hidden" name="intent" value={pendingBulk.value} />
              {pendingBulk.typed ? <input type="hidden" name="confirmPhrase" value={phrase} /> : null}
              <button type="button" className={buttonClassName({ variant: "outline", size: "sm" })} onClick={() => setPendingBulk(null)}>
                Batal
              </button>
              <button
                type="submit"
                className={buttonClassName({ variant: pendingBulk.variant ?? "danger", size: "sm" })}
                disabled={Boolean(pendingBulk.typed) && phrase !== pendingBulk.typed}
              >
                Lanjutkan
              </button>
            </form>
          ) : null
        }
      >
        {pendingBulk?.typed ? (
          <div className="space-y-2">
            <Label htmlFor={phraseId}>Ketik {pendingBulk.typed} untuk melanjutkan</Label>
            <Input id={phraseId} value={phrase} onChange={(event) => setPhrase(event.target.value)} autoComplete="off" />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{pendingBulk?.confirm}</p>
        )}
      </Dialog>
    </div>
  );
}
