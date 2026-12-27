export type AdminNotice = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export type AdminNavItem = {
  href: string;
  label: string;
  exact?: boolean;
};

export type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

/** Grouped admin menus. Media and categories stay under Konten so existing tools remain reachable. */
export const adminNav: AdminNavGroup[] = [
  {
    title: "Ringkasan",
    items: [{ href: "/admin", label: "Ringkasan", exact: true }],
  },
  {
    title: "Konten",
    items: [
      { href: "/admin/questions", label: "Soal" },
      { href: "/admin/packages", label: "Paket" },
      { href: "/admin/announcements", label: "Pengumuman" },
      { href: "/admin/media", label: "Media" },
      { href: "/admin/categories", label: "Kategori" },
    ],
  },
  {
    title: "Peserta",
    items: [{ href: "/admin/members", label: "Anggota" }],
  },
  {
    title: "Laporan",
    items: [
      { href: "/admin/results", label: "Hasil ujian" },
      { href: "/admin/recap", label: "Rekap" },
      { href: "/admin/visitors", label: "Pengunjung" },
      { href: "/admin/analysis", label: "Analisis soal" },
    ],
  },
  {
    title: "Sistem",
    items: [
      { href: "/admin/settings", label: "Pengaturan" },
      { href: "/admin/admins", label: "Admin" },
      { href: "/admin/activity", label: "Log aktivitas" },
    ],
  },
];

const segmentLabels: Record<string, string> = {
  questions: "Soal",
  packages: "Paket",
  announcements: "Pengumuman",
  media: "Media",
  categories: "Kategori",
  members: "Anggota",
  results: "Hasil ujian",
  recap: "Rekap",
  visitors: "Pengunjung",
  analysis: "Analisis soal",
  settings: "Pengaturan",
  admins: "Admin",
  activity: "Log aktivitas",
  import: "Impor",
  new: "Baru",
  print: "Cetak",
  certificate: "Sertifikat latihan",
};

export function adminBreadcrumbs(pathname: string) {
  if (pathname === "/admin") return [{ href: "/admin", label: "Ringkasan" }];
  const crumbs = [{ href: "/admin", label: "Ringkasan" }];
  const parts = pathname.split("/").filter(Boolean).slice(1);
  let href = "/admin";
  for (const part of parts) {
    href += `/${part}`;
    const known = segmentLabels[part];
    crumbs.push({
      href,
      label: known ?? (part.length > 12 ? "Detail" : part),
    });
  }
  return crumbs;
}
