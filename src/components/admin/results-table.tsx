"use client";

import Link from "next/link";
import { DataTable, type TableColumn } from "@/components/admin/data-table";
import { buttonClassName } from "@/components/ui/button";

export type AttemptRow = {
  id: string;
  userName: string;
  userEmail: string;
  packageTitle: string;
  mode: string;
  status: string;
  total: number | null;
  maxTotal: number | null;
  passed: boolean | null;
  startedLabel: string;
  submittedLabel: string;
};

export function ResultsTable({
  rows,
  page,
  pageSize,
  total,
  query,
  sort,
  dir,
}: {
  rows: AttemptRow[];
  page: number;
  pageSize: number;
  total: number;
  query: Record<string, string | undefined>;
  sort?: string;
  dir?: "asc" | "desc";
}) {
  const columns: Array<TableColumn<AttemptRow>> = [
    {
      id: "member",
      header: "Anggota",
      cell: (row) => (
        <div>
          <div className="font-medium">{row.userName}</div>
          <div className="text-xs text-muted-foreground">{row.userEmail}</div>
        </div>
      ),
    },
    {
      id: "package",
      header: "Paket",
      cell: (row) => (
        <div>
          <div>{row.packageTitle}</div>
          <div className="text-xs text-muted-foreground">{row.mode === "simulation" ? "Simulasi" : "Latihan"}</div>
        </div>
      ),
    },
    {
      id: "score",
      header: "Skor",
      sort: "score",
      cell: (row) =>
        row.total == null ? (
          "—"
        ) : (
          <div>
            <div className="font-semibold tabular-nums">
              {row.total}
              {row.maxTotal != null ? ` / ${row.maxTotal}` : ""}
            </div>
            <div className="text-xs">{row.passed ? "Lulus" : "Tidak lulus"}</div>
          </div>
        ),
    },
    {
      id: "status",
      header: "Status",
      sort: "started",
      cell: (row) => (
        <div>
          <div>{row.status}</div>
          <div className="text-xs text-muted-foreground">{row.startedLabel}</div>
        </div>
      ),
    },
    {
      id: "submitted",
      header: "Selesai",
      sort: "submitted",
      cell: (row) => row.submittedLabel,
    },
    {
      id: "actions",
      header: "Aksi",
      cell: (row) => (
        <Link href={`/admin/results/${row.id}`} className={buttonClassName({ variant: "ghost", size: "sm" })}>
          Detail
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      tableId="results"
      pathname="/admin/results"
      query={query}
      columns={columns}
      rows={rows}
      page={page}
      pageSize={pageSize}
      total={total}
      sort={sort}
      dir={dir}
      empty="Tidak ada hasil untuk filter ini."
    />
  );
}
