import { z } from "zod";
import { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";

export const sectionSchema = z.enum(["reading", "listening"]);
export const contentStatusSchema = z.enum(["draft", "published"]);

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(120, "Nama kategori maksimal 120 karakter."),
  section: sectionSchema,
});

export const packageConfigSchema = z.object({
  sectionOrder: z.array(sectionSchema).min(1).max(2).refine(
    (order) => new Set(order).size === order.length,
    "Urutan bagian tidak boleh berulang.",
  ),
  sectionDurationsMinutes: z.object({
    reading: z.number().int().min(1).max(180),
    listening: z.number().int().min(1).max(180),
  }),
  pointsPerQuestion: z.number().min(0.5).max(10),
  passingScore: z.number().min(0).max(200),
  maxAudioPlays: z.number().int().min(1).max(20).optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  explainWhen: z.enum(["practice_locked", "after_submit", "never"]).optional(),
  lockEnabled: z.boolean().optional(),
  violationLimit: z.number().int().min(0).max(50).optional(),
}).default(DEFAULT_PACKAGE_CONFIG);

export const packageSchema = z.object({
  title: z.string().trim().min(3, "Judul paket minimal 3 karakter.").max(200),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  config: packageConfigSchema,
  status: contentStatusSchema.default("draft"),
  questionIds: z.array(z.string().uuid()).max(80).default([]),
});

export const optionInputSchema = z.object({
  position: z.number().int().min(1).max(4),
  text: z.string().trim().max(1000).optional().or(z.literal("")),
  imageId: z.string().uuid().optional().nullable(),
  isCorrect: z.boolean(),
});

export const questionSchema = z.object({
  categoryId: z.string().uuid("Pilih kategori yang valid."),
  prompt: z.string().trim().min(1, "Pertanyaan wajib diisi.").max(4000),
  passage: z.string().trim().max(8000).optional().or(z.literal("")),
  explanation: z.string().trim().max(4000).optional().or(z.literal("")),
  imageId: z.string().uuid().optional().nullable(),
  audioId: z.string().uuid().optional().nullable(),
  status: contentStatusSchema.default("draft"),
  options: z.array(optionInputSchema).length(4, "Setiap soal harus punya 4 pilihan."),
}).superRefine((value, ctx) => {
  const correctCount = value.options.filter((option) => option.isCorrect).length;
  if (correctCount !== 1) {
    ctx.addIssue({ code: "custom", message: "Tepat satu pilihan harus benar.", path: ["options"] });
  }
  const positions = value.options.map((option) => option.position).sort((a, b) => a - b);
  if (positions.join(",") !== "1,2,3,4") {
    ctx.addIssue({ code: "custom", message: "Posisi pilihan harus 1 sampai 4.", path: ["options"] });
  }
  for (const [index, option] of value.options.entries()) {
    if (!option.text?.trim() && !option.imageId) {
      ctx.addIssue({
        code: "custom",
        message: "Setiap pilihan membutuhkan teks atau gambar.",
        path: ["options", index],
      });
    }
  }
});

export const csvImportRowSchema = z.object({
  section: sectionSchema,
  category: z.string().trim().min(2).max(120),
  prompt: z.string().trim().min(1).max(4000),
  passage: z.string().trim().max(8000).optional().default(""),
  explanation: z.string().trim().max(4000).optional().default(""),
  option1: z.string().trim().min(1).max(1000),
  option2: z.string().trim().min(1).max(1000),
  option3: z.string().trim().min(1).max(1000),
  option4: z.string().trim().min(1).max(1000),
  correct: z.coerce.number().int().min(1).max(4),
});

export type CategoryFormState = {
  message?: string;
  errors?: Partial<Record<"name" | "section", string[]>>;
};

export type QuestionFormState = {
  message?: string;
  errors?: Partial<Record<"categoryId" | "prompt" | "passage" | "explanation" | "status" | "options" | "imageId" | "audioId", string[]>>;
};

export type PackageFormState = {
  message?: string;
  errors?: Partial<Record<"title" | "description" | "status" | "config" | "questionIds", string[]>>;
};

export type CsvImportState = {
  message?: string;
  preview?: Array<{
    row: number;
    ok: boolean;
    errors: string[];
    data?: z.infer<typeof csvImportRowSchema>;
  }>;
  imported?: number;
};
