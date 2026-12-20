import { z } from "zod";

export const aiConfigSchema = z.object({
  AI_API_KEY: z.string().trim().min(1),
  AI_MODEL: z.string().trim().min(1),
  AI_BASE_URL: z.literal("https://openai.bothub.chat/v1"),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().max(120000),
});
