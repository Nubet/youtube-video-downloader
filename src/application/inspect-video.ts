import type { VideoMetadata } from "../domain/video";
export type Client = "VISIONOS" | "ANDROID_VR" | "IOS" | "IOS_PRODUCER" | "WEB_CREATOR" | "WEB";
export type Inspection = { status: string; hasUrl: boolean; hasAbr: boolean; movie: VideoMetadata };
export async function inspectVideo(load: (client: Client) => Promise<Inspection>) {
  let selected: Inspection | undefined;
  let problem: unknown;
  for (const client of ["VISIONOS", "ANDROID_VR", "IOS", "IOS_PRODUCER"] as const) {
    try {
      const candidate = await load(client);
      const usable =
        ["OK", "LIVE_STREAM_OFFLINE", ""].includes(candidate.status) && candidate.hasUrl;
      if (
        !selected ||
        usable ||
        (client === "IOS" &&
          (candidate.hasAbr || candidate.movie.transport === "hls") &&
          candidate.status === "OK")
      )
        selected = candidate;
      if (usable && (client !== "IOS" || candidate.movie.transport === "hls")) break;
    } catch (error) {
      problem = error;
    }
  }
  if (selected?.status === "LOGIN_REQUIRED") {
    const creator = await load("WEB_CREATOR");
    if (creator.status === "OK" && creator.hasAbr) selected = creator;
  }
  if (!selected) throw problem ?? new Error("Brak odpowiedzi YouTube");
  if (!selected.movie.formats.length)
    throw new Error(`YouTube: ${selected.status} — brak dostępnych formatów`);
  return selected.movie;
}
