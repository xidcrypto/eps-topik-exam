"use client";

import { RouteError } from "@/components/route-error";

export default function MemberError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Dasbor gagal dimuat"
      body="Data latihan tidak dapat diambil. Coba lagi. Jika sesi ujian masih berjalan, timer di server tetap jalan."
    />
  );
}
