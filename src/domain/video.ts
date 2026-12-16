import { z } from "zod";
export const id = z
  .string()
  .regex(/^[\w-]{11}$/)
  .brand<"VideoId">();
export type VideoId = z.infer<typeof id>;
export function videoId(url: string) {
  const match =
    /^https:\/\/(?:www\.|m\.)?youtube\.com\/(watch|shorts|live)(?:\/([\w-]+))?(?:\?([^#]*))?(?:#.*)?$/.exec(
      url,
    );
  if (!match) return;
  const value = match[1] === "watch" ? match[3]?.match(/(?:^|&)v=([^&]+)/)?.[1] : match[2];
  return id.safeParse(value).data;
}
export const mediaUrl = z
  .string()
  .max(65536)
  .regex(/^https:\/\/(?:[\w-]+\.)+googlevideo\.com\//);
export const identity = z.object({
  itag: z.int().positive(),
  lastModified: z.string().regex(/^\d+$/).default("0"),
  xtags: z.string().default(""),
});
export const format = identity.extend({
  url: mediaUrl.optional(),
  size: z.int().nonnegative(),
  label: z.string(),
  codec: z.enum(["aac", "opus", "avc", "vp9", "muxed"]),
});
export type MediaFormat = z.infer<typeof format>;
export const metadata = z.object({
  id,
  title: z.string(),
  channel: z.string().optional(),
  duration: z.number().nonnegative(),
  formats: z.array(format),
  transport: z.enum(["url", "hls", "sabr"]),
});
export type VideoMetadata = z.infer<typeof metadata>;
