"use client";

import Link from "next/link";
import { DataTable, type TableColumn } from "@/components/admin/data-table";
import { buttonClassName } from "@/components/ui/button";

export type MemberRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  attemptCount: number;
  createdLabel: string;
};

export function MembersTable({
  rows,
  page,
  pageSize,
  total,
  query,
  sort,
  dir,
}: {
  rows: MemberRow[];
  page: number;
  pageSize: number;
  total: number;
  query: Record<string, string | undefined>;
  sort?: string;
  dir?: "asc" | "desc";
}) {
  const columns: Array<TableColumn<MemberRow>> = [
    {
      id: "name",
      header: "Nama",
      sort: "name",
      cell: (row) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{row.email}</div>
        </div>
      ),
    },
    { id: "email", header: "Email", sort: "email", cell: (row) => row.email },
    { id: "role", header: "Peran", cell: (row) => (row.role === "admin" ? "Admin" : "Anggota") },
    { id: "active", header: "Status", cell: (row) => (row.active ? "Aktif" : "Nonaktif") },
    { id: "attempts", header: "Percobaan", cell: (row) => row.attemptCount },
    { id: "created", header: "Daftar", sort: "created", cell: (row) => row.createdLabel },
    {
      id: "actions",
      header: "Aksi",
      cell: (row) => (
        <Link href={`/admin/members/${row.id}`} className={buttonClassName({ variant: "ghost", size: "sm" })}>
          Detail
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      tableId="members"
      pathname="/admin/members"
      query={query}
      columns={columns}
      rows={rows}
      page={page}
      pageSize={pageSize}
      total={total}
      sort={sort}
      dir={dir}
      empty="Tidak ada akun untuk filter ini."
    />
  );
}
