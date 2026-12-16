import { z } from "zod";
import { folder } from "./files";
export const formats = ["mp4", "mkv", "mp3"] as const;
export const resolutions = ["best", "2160", "1440", "1080", "720", "480", "360"] as const;
const selection = z.object({
  format: z.enum(formats),
  quality: z.string().regex(/^(best|[1-9]\d{1,4})$/),
  bitrate: z.enum(["128", "256"]),
});
export const settings = z.object({
  dlFolder: z.string().transform(folder).catch(""),
  askSave: z.boolean().catch(false),
  autop: z.boolean().catch(false),
  format: z.enum(formats).catch("mp4"),
  quality: z.enum(resolutions).catch("1080"),
  bitrate: z.enum(["128", "256"]).catch("256"),
  remember: z.boolean().catch(false),
  last: selection.nullable().catch(null),
  quick: z.boolean().catch(false),
  naming: z.enum(["title", "quality", "channel", "id"]).catch("title"),
  grouping: z.enum(["none", "format", "channel", "type"]).catch("none"),
  language: z.enum(["auto", "pl", "en"]).catch("auto"),
  theme: z.enum(["auto", "light", "dark"]).catch("auto"),
  placement: z.enum(["subscribe", "actions", "hidden"]).catch("subscribe"),
  shorts: z.boolean().catch(true),
  compact: z.boolean().catch(false),
  showProgress: z.boolean().catch(true),
  autoHide: z.boolean().catch(true),
});
export type ExtensionSettings = z.infer<typeof settings>;
export const defaults = settings.parse({});
