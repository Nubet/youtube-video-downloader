import { z } from "zod";
import { plan } from "../domain/downloads";
import { identity, mediaUrl } from "../domain/video";
export const session = z.object({
  url: mediaUrl,
  token: z.instanceof(Uint8Array),
  config: z.instanceof(Uint8Array),
  formats: z.array(identity),
  cookie: z.instanceof(Uint8Array).optional(),
  client: z.instanceof(Uint8Array).optional(),
  contexts: z
    .array(z.object({ key: z.int().positive(), value: z.instanceof(Uint8Array) }))
    .optional(),
});
export type Session = z.infer<typeof session>;
export const work = z.object({
  jobId: z.uuid(),
  plan,
  duration: z.number(),
  session: session.optional(),
});
export type Work = z.infer<typeof work>;
export const event = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("progress"),
    jobId: z.uuid(),
    phase: z.enum(["downloading", "processing"]),
    percent: z.number().min(0).max(99),
  }),
  z.object({
    type: z.literal("ready"),
    jobId: z.uuid(),
    buffer: z.instanceof(ArrayBuffer).optional(),
  }),
  z.object({ type: z.literal("error"), jobId: z.uuid(), message: z.string() }),
]);
export type WorkerEvent = z.infer<typeof event>;
