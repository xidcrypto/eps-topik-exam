"use client";

import { useActionState } from "react";
import { createCategoryAction } from "@/server/actions/content";
import type { CategoryFormState } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

export function CategoryForm() {
  const [state, action, pending] = useActionState(createCategoryAction, {} as CategoryFormState);
  return (
    <form action={action} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[1fr_10rem_auto]">
      <div className="space-y-2">
        <Label htmlFor="name">Nama kategori</Label>
        <Input id="name" name="name" required minLength={2} maxLength={120} placeholder="Contoh: Kosakata dasar" />
        {state.errors?.name ? <p className="text-sm text-destructive">{state.errors.name.join(" ")}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="section">Bagian</Label>
        <Select id="section" name="section" defaultValue="reading" required>
          <option value="reading">Membaca</option>
          <option value="listening">Mendengar</option>
        </Select>
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">{pending ? "Menyimpan…" : "Tambah"}</Button>
      </div>
      {state.message ? <p className="sm:col-span-3 text-sm" role="status">{state.message}</p> : null}
    </form>
  );
}
