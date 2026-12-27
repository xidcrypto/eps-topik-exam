import { CategoryForm } from "@/components/admin/category-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { deleteCategoryAction } from "@/server/actions/content";
import { listCategories } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Kategori",
  path: "/admin/categories",
  index: false,
});

export default async function CategoriesPage() {
  const rows = await listCategories();
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Kategori</h1>
        <p className="mt-2 text-muted-foreground">Kelompokkan soal membaca dan mendengar. Nama unik per bagian.</p>
      </div>
      <CategoryForm />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Bagian</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={3} className="px-4 py-8 text-muted-foreground">Belum ada kategori.</td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3">
                  <Badge tone={row.section === "reading" ? "primary" : "warning"}>
                    {row.section === "reading" ? "Membaca" : "Mendengar"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <ConfirmSubmit
                    action={deleteCategoryAction}
                    fields={{ id: row.id }}
                    label="Hapus"
                    message={`Hapus kategori “${row.name}”?`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
