import { z } from "zod";

const plainText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !/<script|<\/script|javascript:/i.test(value), {
      message: "Teks tidak boleh berisi skrip.",
    });

const hexColor = z
  .string()
  .regex(/^#([0-9a-fA-F]{6})$/, "Warna harus format #RRGGBB.");

const mediaId = z.union([z.string().uuid(), z.null()]);

export const settingsGroups = [
  "general",
  "appearance",
  "seo",
  "exam",
  "accounts",
  "content",
  "maintenance",
  "visitors",
] as const;

export type SettingsGroup = (typeof settingsGroups)[number];

export const generalSettingsSchema = z.object({
  siteName: plainText(120).default("Latihan EPS-TOPIK"),
  tagline: plainText(200).default("Platform latihan mandiri EPS-TOPIK untuk calon pekerja Indonesia."),
  logoMediaId: mediaId.default(null),
  faviconMediaId: mediaId.default(null),
  contactEmail: z.union([z.string().email(), z.literal("")]).default(""),
  contactPhone: plainText(40).default(""),
  footerText: plainText(500).default(
    "Platform latihan mandiri untuk persiapan EPS-TOPIK. Bukan situs resmi HRD Korea.",
  ),
  disclaimer: plainText(500).default(
    "Bukan situs resmi HRD Korea. Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.",
  ),
  timezone: z.string().min(1).max(64).default("Asia/Jakarta"),
});

export const appearanceSettingsSchema = z.object({
  primaryColor: hexColor.default("#0f766e"),
  // "system" is accepted from older rows and coerced to light. Visitors do not follow the OS theme.
  defaultTheme: z
    .enum(["system", "light", "dark"])
    .catch("light")
    .transform((value): "light" | "dark" => (value === "dark" ? "dark" : "light"))
    .default("light"),
  landingEyebrow: plainText(80).default("Persiapan bahasa Korea"),
  landingTitle: plainText(200).default("Langkah awal menuju kesiapan EPS-TOPIK."),
  landingSubtitle: plainText(500).default(
    "Ruang belajar mandiri untuk calon pekerja Indonesia. Latih kemampuan membaca (읽기) dan mendengarkan (듣기) bahasa Korea dengan terarah.",
  ),
  landingBannerMediaId: mediaId.default(null),
  showFeatures: z.boolean().default(true),
  showExamFormat: z.boolean().default(true),
});

export const seoSettingsSchema = z.object({
  title: plainText(120).default("Latihan EPS-TOPIK"),
  description: plainText(300).default(
    "Platform latihan mandiri EPS-TOPIK untuk calon pekerja Indonesia. Latih membaca dan mendengarkan bahasa Korea sebelum ujian resmi.",
  ),
  ogImageMediaId: mediaId.default(null),
  indexingEnabled: z.boolean().default(true),
});

export const examSettingsSchema = z.object({
  defaultReadingMinutes: z.number().int().min(1).max(180).default(25),
  defaultListeningMinutes: z.number().int().min(1).max(180).default(25),
  defaultReadingQuestions: z.number().int().min(1).max(100).default(20),
  defaultListeningQuestions: z.number().int().min(1).max(100).default(20),
  sectionOrder: z.array(z.enum(["reading", "listening"])).min(1).max(2).default(["reading", "listening"]),
  pointsPerQuestion: z.number().min(0.5).max(50).default(2.5),
  passingScoreDefault: z.number().min(0).max(1000).default(80),
  passingScoreBySector: z
    .object({
      default: z.number().min(0).max(1000).default(80),
      manufacturing: z.number().min(0).max(1000).optional(),
      agriculture: z.number().min(0).max(1000).optional(),
      fishery: z.number().min(0).max(1000).optional(),
      construction: z.number().min(0).max(1000).optional(),
      service: z.number().min(0).max(1000).optional(),
    })
    .default({ default: 80 }),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
  maxAudioPlays: z.number().int().min(1).max(20).default(3),
  maxAttemptsPerPackage: z.number().int().min(0).max(100).default(0),
  explanationMode: z.enum(["practice_locked", "after_submit", "never"]).default("practice_locked"),
  /** Hard lockdown while a simulation attempt is active. */
  lockSimulation: z.boolean().default(true),
  /** Hard lockdown while a practice attempt is active (warn-only on violations). */
  lockPractice: z.boolean().default(true),
  /**
   * Max tab/fullscreen violations before simulation auto-submit.
   * 0 = log only, never auto-submit from violations.
   */
  violationLimit: z.number().int().min(0).max(50).default(3),
});

export const accountsSettingsSchema = z.object({
  loginTitle: plainText(120).default("Masuk"),
  loginSubtitle: plainText(300).default("Gunakan email dan kata sandi akun Anda."),
  loginImageMediaId: mediaId.default(null),
  registrationOpen: z.boolean().default(false),
  requireAdminApproval: z.boolean().default(false),
  sessionLifetimeDays: z.number().int().min(1).max(90).default(7),
  loginRateLimitPerEmail: z.number().int().min(3).max(100).default(10),
  loginRateLimitWindowMinutes: z.number().int().min(1).max(120).default(15),
  registerRateLimitPerEmail: z.number().int().min(1).max(50).default(3),
  globalAuthRateLimitPerMinute: z.number().int().min(10).max(1000).default(100),
});

export const contentSettingsSchema = z.object({
  privacyTitle: plainText(120).default("Kebijakan privasi"),
  privacyBody: plainText(20_000).default(
    "Kami menyimpan data akun yang Anda daftarkan dan riwayat latihan untuk menampilkan skor serta kelemahan kategori. Data kunjungan (jika pelacakan aktif) tidak menyimpan alamat IP mentah. Hubungi administrator situs untuk permintaan penghapusan akun.",
  ),
  termsTitle: plainText(120).default("Syarat penggunaan"),
  termsBody: plainText(20_000).default(
    "Situs ini adalah platform latihan mandiri dan bukan layanan resmi HRD Korea. Jangan menyalin atau menyebarkan konten soal tanpa izin. Penyalahgunaan dapat menyebabkan penonaktifan akun.",
  ),
  faqTitle: plainText(120).default("Pertanyaan umum"),
  faqBody: plainText(20_000).default(
    "Q: Apakah ini ujian resmi?\nA: Tidak. Ini hanya latihan.\n\nQ: Bagaimana cara mendaftar?\nA: Gunakan halaman Daftar jika pendaftaran dibuka oleh administrator.\n\nQ: Di mana hasil ujian?\nA: Setelah mengirim, buka menu Riwayat atau halaman hasil percobaan.",
  ),
  announcementsMarkdown: plainText(10_000).default(""),
});

export const maintenanceSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  message: plainText(500).default(
    "Situs sedang dalam pemeliharaan. Silakan kembali beberapa saat lagi.",
  ),
});

export const visitorsSettingsSchema = z.object({
  trackingEnabled: z.boolean().default(true),
  retentionDays: z.number().int().min(7).max(730).default(90),
});

export const groupSchemas = {
  general: generalSettingsSchema,
  appearance: appearanceSettingsSchema,
  seo: seoSettingsSchema,
  exam: examSettingsSchema,
  accounts: accountsSettingsSchema,
  content: contentSettingsSchema,
  maintenance: maintenanceSettingsSchema,
  visitors: visitorsSettingsSchema,
} as const;

export const appSettingsSchema = z.object({
  general: generalSettingsSchema,
  appearance: appearanceSettingsSchema,
  seo: seoSettingsSchema,
  exam: examSettingsSchema,
  accounts: accountsSettingsSchema,
  content: contentSettingsSchema,
  maintenance: maintenanceSettingsSchema,
  visitors: visitorsSettingsSchema,
});

export type AppSettings = z.infer<typeof appSettingsSchema>;
export type GeneralSettings = AppSettings["general"];
export type AppearanceSettings = AppSettings["appearance"];
export type SeoSettings = AppSettings["seo"];
export type ExamSettings = AppSettings["exam"];
export type AccountsSettings = AppSettings["accounts"];
export type ContentSettings = AppSettings["content"];
export type MaintenanceSettings = AppSettings["maintenance"];
export type VisitorsSettings = AppSettings["visitors"];

export const SETTINGS_DEFAULTS: AppSettings = {
  general: generalSettingsSchema.parse({}),
  appearance: appearanceSettingsSchema.parse({}),
  seo: seoSettingsSchema.parse({}),
  exam: examSettingsSchema.parse({}),
  accounts: accountsSettingsSchema.parse({}),
  content: contentSettingsSchema.parse({}),
  maintenance: maintenanceSettingsSchema.parse({}),
  visitors: visitorsSettingsSchema.parse({}),
};

export function parseSettingsGroup<G extends SettingsGroup>(group: G, value: unknown) {
  return groupSchemas[group].parse(value ?? {}) as AppSettings[G];
}

export function safeParseSettingsGroup<G extends SettingsGroup>(group: G, value: unknown) {
  return groupSchemas[group].safeParse(value ?? {}) as
    | { success: true; data: AppSettings[G] }
    | { success: false; error: z.ZodError };
}
