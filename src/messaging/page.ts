import { z } from "zod";
import { id, identity } from "../domain/video";
export const context = z.object({
  visitor: z.string().max(8192).default(""),
  sts: z.int().positive().default(20563),
  video: id.optional(),
  formats: z.array(identity).max(500).default([]),
});
export type Context = z.infer<typeof context>;
