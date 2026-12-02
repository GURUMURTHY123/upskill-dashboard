import { z } from 'zod';

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const centerSchema = z.object({
  id: z.string(),
  name: z.string(),
  timezone: z.string(),
});

export const coachSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  center: centerSchema,
});

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  coach: coachSchema,
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type Center = z.infer<typeof centerSchema>;
export type Coach = z.infer<typeof coachSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
