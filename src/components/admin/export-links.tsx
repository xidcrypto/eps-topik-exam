import { buttonClassName } from "@/components/ui/button";

export function ExportLinks({
  kind,
  params,
}: {
  kind: "recap" | "attempts" | "members" | "analysis" | "questions";
  params?: Record<string, string | undefined | null>;
}) {
  const qs = new URLSearchParams();
  qs.set("kind", kind);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) qs.set(key, value);
    }
  }
  const base = qs.toString();
  return (
    <div className="flex flex-wrap gap-2">
      <a
        className={buttonClassName({ variant: "outline", size: "sm" })}
        href={`/api/export?${base}&format=csv`}
      >
        Unduh CSV
      </a>
      <a
        className={buttonClassName({ variant: "outline", size: "sm" })}
        href={`/api/export?${base}&format=xlsx`}
      >
        Unduh Excel
      </a>
      <a
        className={buttonClassName({ variant: "outline", size: "sm" })}
        href={`/api/export?${base}&format=pdf`}
      >
        Unduh PDF
      </a>
    </div>
  );
}
