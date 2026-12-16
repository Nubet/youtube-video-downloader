import { z } from "zod";
import { format, id, type MediaFormat, type VideoMetadata } from "./video";

const transport = z.enum(["separate-streams", "sabr", "hls"]);
const audio = format.refine((item) => item.codec === "aac" || item.codec === "opus");
export const plan = z.union([
  z.object({
    kind: z.literal("direct"),
    video: format.refine((item) => item.codec === "muxed" && item.url),
    output: z.literal("mp4"),
  }),
  z.object({
    kind: transport,
    audio,
    video: z.never().optional(),
    output: z.literal("mp3"),
    bitrate: z.union([z.literal(128), z.literal(256)]),
  }),
  z
    .object({
      kind: transport,
      audio,
      video: format,
      bitrate: z.never().optional(),
      output: z.enum(["mp4", "mkv"]),
    })
    .refine((value) =>
      value.output === "mkv"
        ? value.video.codec === "vp9" && value.audio.codec === "opus"
        : value.video.codec === "avc" && value.audio.codec === "aac",
    ),
]);
export type DownloadPlan = z.infer<typeof plan>;
export const request = z.object({ id, choice: z.string(), picker: z.boolean() });
export type DownloadRequest = z.infer<typeof request>;
export function choices(movie: VideoMetadata) {
  const result = new Map<string, { label: string; plan: DownloadPlan }>();
  const audio = (opus: boolean) =>
    [...(opus ? [251, 250, 249] : [140, 139])]
      .map((tag) => movie.formats.find((f) => f.itag === tag))
      .find(Boolean);
  function kind(audio: MediaFormat, video?: MediaFormat) {
    if (!audio.url || (video && !video.url)) return "sabr";
    return movie.transport === "url" ? "separate-streams" : movie.transport;
  }
  function size(bytes: number) {
    return bytes ? ` · ${(bytes / 1048576).toFixed(1)} MiB` : "";
  }
  for (const [index, video] of movie.formats.entries()) {
    const key = String(index);
    if (video.codec === "muxed" && video.url)
      result.set(key, {
        label: `${video.label} MP4${size(video.size)}`,
        plan: { kind: "direct", video, output: "mp4" },
      });
    if (video.codec !== "avc" && video.codec !== "vp9") continue;
    const track = audio(video.codec === "vp9");
    if (!track) continue;
    const output = video.codec === "vp9" ? "mkv" : "mp4";
    result.set(key, {
      label: `${video.label} ${output.toUpperCase()}${size(track.size && video.size ? track.size + video.size : 0)}`,
      plan: { kind: kind(track, video), video, audio: track, output },
    });
  }
  const track = audio(false) ?? audio(true);
  if (track)
    for (const bitrate of [128, 256] as const)
      result.set(`mp3${bitrate}`, {
        label: `MP3 ${bitrate} kb/s${size(bitrate * 125 * movie.duration)}`,
        plan: { kind: kind(track), audio: track, output: "mp3", bitrate },
      });
  return result;
}
export const settings = z.object({
  dlFolder: z.string().default(""),
  askSave: z.boolean().default(false),
  autop: z.boolean().default(false),
});
export type ExtensionSettings = z.infer<typeof settings>;
export const progress = z.object({
  phase: z.enum([
    "preparing",
    "downloading",
    "processing",
    "saving",
    "completed",
    "cancelled",
    "failed",
  ]),
  percent: z.number().min(0).max(100),
});
export type DownloadProgress = z.infer<typeof progress>;
export const failure = z.object({
  code: z.string(),
  message: z.string(),
  stage: progress.shape.phase,
});
export type DownloadError = z.infer<typeof failure>;
export const job = progress.extend({
  jobId: z.uuid(),
  tabId: z.int(),
  filename: z.string(),
  error: failure.optional(),
  downloadId: z.int().optional(),
});
export type DownloadJob = z.infer<typeof job>;
export function terminal(value: DownloadJob) {
  return ["failed", "completed", "cancelled"].includes(value.phase);
}
