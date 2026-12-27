import Link from "next/link";

export function SiteFooter({
  footerText = "Platform latihan mandiri untuk persiapan EPS-TOPIK. Bukan situs resmi HRD Korea.",
  disclaimer = "Bukan situs resmi HRD Korea. Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.",
  contactEmail = "",
  contactPhone = "",
}: {
  footerText?: string;
  contactEmail?: string;
  contactPhone?: string;
  disclaimer?: string;
}) {
  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3 text-sm text-muted-foreground">
          <p className="text-base font-semibold text-foreground">Latihan EPS-TOPIK</p>
          <p className="max-w-xl whitespace-pre-wrap leading-relaxed">{footerText}</p>
          <p className="max-w-xl whitespace-pre-wrap leading-relaxed">
            <strong className="font-semibold text-foreground">{disclaimer}</strong>
          </p>
          {(contactEmail || contactPhone) && (
            <p className="pt-1">
              {contactEmail ? <span>Email: {contactEmail}</span> : null}
              {contactEmail && contactPhone ? " · " : null}
              {contactPhone ? <span>Telepon: {contactPhone}</span> : null}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-6 text-sm sm:justify-items-start md:justify-items-end">
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Jelajahi</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>
                <Link href="/#fitur" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Fitur
                </Link>
              </li>
              <li>
                <Link href="/#paket" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Paket
                </Link>
              </li>
              <li>
                <Link href="/faq" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-foreground">Akun & hukum</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>
                <Link href="/login" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Masuk
                </Link>
              </li>
              <li>
                <Link href="/register" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Daftar
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Privasi
                </Link>
              </li>
              <li>
                <Link href="/terms" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-foreground hover:underline">
                  Syarat
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-border/80">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} Platform latihan mandiri · Bukan afiliasi HRD Korea
        </p>
      </div>
    </footer>
  );
}
