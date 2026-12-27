import Link from "next/link";

export function SiteFooter({
  footerText = "Platform latihan mandiri untuk persiapan EPS-TOPIK. Bukan situs resmi HRD Korea.",
  disclaimer = "Bukan situs resmi HRD Korea. Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.",
  contactEmail = "",
  contactPhone = "",
}: {
  footerText?: string;
  disclaimer?: string;
  contactEmail?: string;
  contactPhone?: string;
}) {
  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:px-6">
        <p className="whitespace-pre-wrap">{footerText}</p>
        <p className="whitespace-pre-wrap">
          <strong className="font-semibold text-foreground">{disclaimer}</strong>
        </p>
        {(contactEmail || contactPhone) && (
          <p>
            {contactEmail ? <span>Email: {contactEmail}</span> : null}
            {contactEmail && contactPhone ? " · " : null}
            {contactPhone ? <span>Telepon: {contactPhone}</span> : null}
          </p>
        )}
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Kebijakan privasi
          </Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Syarat penggunaan
          </Link>
          <Link href="/faq" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            FAQ
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            Masuk
          </Link>
        </div>
      </div>
    </footer>
  );
}
