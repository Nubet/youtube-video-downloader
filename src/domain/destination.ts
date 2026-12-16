import type { DownloadPlan } from "./downloads";
import { filename, folder } from "./files";
import type { ExtensionSettings } from "./settings";
import type { VideoMetadata } from "./video";
export function destination(
  movie: Pick<VideoMetadata, "title" | "channel" | "id">,
  output: DownloadPlan["output"],
  quality: string,
  settings: ExtensionSettings,
) {
  const channel = movie.channel ? filename(movie.channel, movie.id) : "";
  const title = filename(movie.title, movie.id);
  const suffix = {
    quality: ` [${filename(quality, movie.id)}]`,
    id: ` [${movie.id}]`,
    title: "",
    channel: "",
  }[settings.naming];
  const prefix =
    settings.naming === "channel" && channel
      ? `${Array.from(channel).slice(0, 48).join("")} - `
      : "";
  const group = {
    none: "",
    format: output.toUpperCase(),
    channel,
    type: output === "mp3" ? "Audio" : "Video",
  }[settings.grouping];
  return {
    name: `${prefix + title + suffix}.${output}`,
    directory: folder([settings.dlFolder, group].filter(Boolean).join("/")),
  };
}
export function planDestination(
  movie: VideoMetadata,
  plan: DownloadPlan,
  settings: ExtensionSettings,
) {
  return destination(
    movie,
    plan.output,
    plan.output === "mp3" ? `${plan.bitrate} kbps` : plan.video.label,
    settings,
  );
}
