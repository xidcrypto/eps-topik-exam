"use client";

import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { DataTable, type TableColumn } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { BULK_DELETE_PHRASE } from "@/lib/admin-security";
import { bulkPackagesAction, deletePackageAction } from "@/server/actions/content";

export type PackageRow = {
  id: string;
  title: string;
  status: "draft" | "published";
  questionCount: number;
  passingScore: number;
  sectionOrder: string;
};

export function PackagesTable({
  rows,
  query,
  trash,
}: {
  rows: PackageRow[];
  query: Record<string, string | undefined>;
  trash: boolean;
}) {
  const columns: Array<TableColumn<PackageRow>> = [
    {
      id: "title",
      header: "Judul",
      cell: (row) => <span className="font-medium">{row.title}</span>,
    },
    {
      id: "status",
      header: "Status",
      cell: (row) => (
        <Badge tone={row.status === "published" ? "success" : "default"}>
          {row.status === "published" ? "Terbit" : "Draf"}
        </Badge>
      ),
    },
    {
      id: "questions",
      header: "Soal",
      cell: (row) => String(row.questionCount),
    },
    {
      id: "pass",
      header: "Nilai lulus",
      cell: (row) => String(row.passingScore),
    },
    {
      id: "order",
      header: "Urutan",
      cell: (row) => row.sectionOrder,
    },
    {
      id: "actions",
      header: "Aksi",
      cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/packages/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>
            Edit
          </Link>
          <ConfirmSubmit
            action={deletePackageAction}
            fields={{ id: row.id, restore: trash ? "1" : "" }}
            label={trash ? "Pulihkan" : "Hapus"}
            variant={trash ? "outline" : "danger"}
            message={trash ? "Pulihkan paket ini dari sampah?" : "Pindahkan paket ini ke sampah?"}
          />
        </div>
      ),
    },
  ];

  return (
    <DataTable
      tableId="packages"
      pathname="/admin/packages"
      query={query}
      columns={columns}
      rows={rows}
      page={1}
      pageSize={Math.max(rows.length, 1)}
      total={rows.length}
      empty={trash ? "Sampah paket kosong." : "Belum ada paket."}
      bulkAction={bulkPackagesAction}
      bulkActions={
        trash
          ? [{ value: "restore", label: "Pulihkan", variant: "outline", confirm: "Pulihkan paket yang dipilih?" }]
          : [{
            value: "delete",
            label: "Hapus",
            variant: "danger",
            confirm: "Pindahkan paket yang dipilih ke sampah?",
            typed: BULK_DELETE_PHRASE,
          }]
      }
    />
  );
}
