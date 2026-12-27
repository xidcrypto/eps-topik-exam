import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().max(254).email("Masukkan alamat email yang valid.");
export const passwordSchema = z.string().min(12, "Kata sandi minimal 12 karakter.").max(128, "Kata sandi maksimal 128 karakter.");
export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(150, "Nama maksimal 150 karakter."),
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Masukkan kata sandi.").max(128, "Kata sandi maksimal 128 karakter."),
});

export type AuthFormState = {
  message?: string;
  errors?: Partial<Record<"name" | "email" | "password", string[]>>;
};
