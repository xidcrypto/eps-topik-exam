import { z } from "zod";

export const attemptModeSchema = z.enum(["simulation", "practice"]);

export const startAttemptSchema = z.object({
  packageId: z.string().uuid("Paket tidak valid."),
  mode: attemptModeSchema.default("simulation"),
});

export const saveAnswerSchema = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
  optionId: z.string().uuid().nullable().optional(),
  flagged: z.boolean().optional(),
});

export const attemptIdSchema = z.object({
  attemptId: z.string().uuid(),
});

export const audioPlaySchema = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
});

export type StartAttemptState = {
  message?: string;
  attemptId?: string;
};

export type SaveAnswerState = {
  ok?: boolean;
  message?: string;
  updatedAt?: string;
  audioPlays?: number;
};
