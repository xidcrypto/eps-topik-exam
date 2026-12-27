"use client";

import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { DataTable, type TableColumn } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { BULK_DELETE_PHRASE } from "@/lib/admin-security";
import { bulkQuestionsAction, deleteQuestionAction, setQuestionStatusAction } from "@/server/actions/content";

export type QuestionRow = {
  id: string;
  prompt: string;
  categoryName: string;
  section: "reading" | "listening";
  status: "draft" | "published";
  hasImage: boolean;
  hasAudio: boolean;
};

export function QuestionsTable({
  rows,
  page,
  pageSize,
  total,
  query,
  sort,
  dir,
  trash,
}: {
  rows: QuestionRow[];
  page: number;
  pageSize: number;
  total: number;
  query: Record<string, string | undefined>;
  sort?: string;
  dir?: "asc" | "desc";
  trash: boolean;
}) {
  const columns: Array<TableColumn<QuestionRow>> = [
    {
      id: "prompt",
      header: "Soal",
      sort: "prompt",
      cell: (row) => (
        <div className="max-w-md">
          <Link href={`/admin/questions/${row.id}`} className="font-medium hover:underline">
            {row.prompt.slice(0, 140)}
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">{row.categoryName}</p>
        </div>
      ),
    },
    {
      id: "section",
      header: "Bagian",
      cell: (row) => (
        <Badge tone={row.section === "reading" ? "primary" : "warning"}>
          {row.section === "reading" ? "Baca" : "Dengar"}
        </Badge>
      ),
    },
    {
      id: "status",
      header: "Status",
      sort: "status",
      cell: (row) => (
        <Badge tone={row.status === "published" ? "success" : "default"}>
          {row.status === "published" ? "Terbit" : "Draf"}
        </Badge>
      ),
    },
    {
      id: "media",
      header: "Media",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.hasImage ? "Gambar " : ""}
          {row.hasAudio ? "Audio" : ""}
          {!row.hasImage && !row.hasAudio ? "—" : ""}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: (row) => (
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/questions/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>
            Edit
          </Link>
          {trash ? null : (
            <ConfirmSubmit
              action={setQuestionStatusAction}
              fields={{ id: row.id, status: row.status === "published" ? "draft" : "published" }}
              label={row.status === "published" ? "Jadikan draf" : "Terbitkan"}
              variant="secondary"
              message={row.status === "published" ? "Ubah soal ini menjadi draf?" : "Terbitkan soal ini?"}
            />
          )}
          <ConfirmSubmit
            action={deleteQuestionAction}
            fields={{ id: row.id, restore: trash ? "1" : "" }}
            label={trash ? "Pulihkan" : "Hapus"}
            variant={trash ? "outline" : "danger"}
            message={trash ? "Pulihkan soal ini dari sampah?" : "Pindahkan soal ini ke sampah?"}
          />
        </div>
      ),
    },
  ];

  return (
    <DataTable
      tableId="questions"
      pathname="/admin/questions"
      query={query}
      columns={columns}
      rows={rows}
      page={page}
      pageSize={pageSize}
      total={total}
      sort={sort}
      dir={dir}
      empty={trash ? "Sampah soal kosong." : "Belum ada soal untuk filter ini."}
      bulkAction={bulkQuestionsAction}
      bulkActions={
        trash
          ? [{ value: "restore", label: "Pulihkan", variant: "outline", confirm: "Pulihkan soal yang dipilih?" }]
          : [{ value: "delete", label: "Hapus", variant: "danger", confirm: "Pindahkan soal yang dipilih ke sampah?", typed: BULK_DELETE_PHRASE }]
      }
    />
  );
}
