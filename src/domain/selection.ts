import { choices, type DownloadPlan } from "./downloads";
import type { ExtensionSettings } from "./settings";
import type { VideoMetadata } from "./video";
export function height(plan: DownloadPlan) {
  return Number(plan.video?.label.match(/^(\d+)p/)?.[1] ?? 0);
}
export function preference(settings: ExtensionSettings) {
  return settings.remember && settings.last ? settings.last : settings;
}
export function preferredKey(
  movie: VideoMetadata,
  settings: ExtensionSettings,
  format = preference(settings).format,
) {
  const { quality, bitrate } = preference(settings);
  const limit = quality === "best" ? Infinity : Number(quality);
  let best = 0,
    key: string | undefined;
  for (const [id, { plan }] of choices(movie)) {
    if (plan.output !== format) continue;
    if (plan.output === "mp3") {
      if (String(plan.bitrate) === bitrate) return id;
      continue;
    }
    const pixels = height(plan);
    if (pixels > best && pixels <= limit) {
      best = pixels;
      key = id;
    }
  }
  return key;
}
export function remembered(plan: DownloadPlan, settings: ExtensionSettings) {
  const previous = preference(settings);
  return {
    format: plan.output,
    quality: height(plan) ? String(height(plan)) : previous.quality,
    bitrate:
      plan.output === "mp3"
        ? String(plan.bitrate) === "128"
          ? ("128" as const)
          : ("256" as const)
        : previous.bitrate,
  };
}
