import { z } from "zod";

export const errorStatus = {
  INVALID_INPUT: 400,
  INPUT_TOO_LONG: 413,
  RATE_LIMITED: 429,
  INVALID_RESPONSE: 502,
  PROVIDER_UNAVAILABLE: 503,
  TIMEOUT: 504,
  INTERNAL_ERROR: 500,
} as const;

export const apiErrorSchema = z.strictObject({
  code: z.enum(Object.keys(errorStatus) as (keyof typeof errorStatus)[]),
  message: z.string().trim().min(1),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
