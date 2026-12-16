import { z } from "zod";
import { type Client, type Inspection, inspectVideo } from "../../application/inspect-video";
import { identity, type MediaFormat, mediaUrl, type VideoId } from "../../domain/video";
import type { Context } from "../../messaging/page";
import { clients } from "./clients";
import { variants } from "./hls";

const numbers = {
  VISIONOS: "101",
  ANDROID_VR: "28",
  IOS: "5",
  IOS_PRODUCER: "92",
  WEB: "1",
  WEB_CREATOR: "62",
};
const raw = identity.extend({
  url: z.string().optional(),
  mimeType: z.string().default(""),
  qualityLabel: z.string().optional(),
  contentLength: z.coerce.number().optional(),
  isDrc: z.boolean().optional(),
  audioTrack: z.object({ audioIsDefault: z.boolean().optional() }).optional(),
});
const response = z.object({
  playabilityStatus: z.object({ status: z.string() }).optional(),
  videoDetails: z
    .object({
      videoId: z.string(),
      title: z.string(),
      author: z.string().optional(),
      lengthSeconds: z.coerce.number().default(0),
    })
    .optional(),
  streamingData: z
    .object({
      formats: z.array(raw).optional(),
      adaptiveFormats: z.array(raw).optional(),
      serverAbrStreamingUrl: z.string().optional(),
      hlsManifestUrl: mediaUrl.optional(),
    })
    .optional(),
});
async function authorization() {
  const cookie = document.cookie.match(/(?:^|;\s*)(?:SAPISID|__Secure-3PAPISID)=([^;]+)/)?.[1];
  if (!cookie) return;
  const seconds = Math.floor(Date.now() / 1000);
  const digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(`${seconds} ${cookie} https://www.youtube.com`),
  );
  return (
    "SAPISIDHASH " +
    seconds +
    "_" +
    Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
  );
}
export async function inspect(
  id: VideoId,
  page: Context,
  playlist: (url: string) => Promise<string>,
) {
  async function load(name: Client): Promise<Inspection> {
    const client = clients[name];
    const headers = new Headers({
      "Content-Type": "application/json",
      "X-Youtube-Client-Name": numbers[name],
      "X-Youtube-Client-Version": client.clientVersion,
      "X-Goog-Visitor-Id": page.visitor,
    });
    if (name === "WEB_CREATOR") {
      const hash = await authorization();
      if (hash) {
        headers.set("Authorization", hash);
        headers.set("X-Origin", "https://www.youtube.com");
        headers.set("X-Goog-AuthUser", "0");
      }
    }
    const result = await fetch(
      "https://www.youtube.com/youtubei/v1/player?prettyPrint=false&alt=json",
      {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(15000),
        credentials: name === "WEB_CREATOR" ? "include" : name === "WEB" ? "same-origin" : "omit",
        body: JSON.stringify({
          videoId: id,
          racyCheckOk: true,
          contentCheckOk: true,
          playbackContext: {
            contentPlaybackContext: {
              signatureTimestamp: page.sts,
              vis: 0,
              splay: false,
              lactMilliseconds: "-1",
            },
          },
          context: {
            client: { ...client, visitorData: page.visitor },
            user: { enableSafetyMode: false, lockedSafetyMode: false },
            request: { useSsl: true, internalExperimentFlags: [] },
          },
        }),
      },
    );
    if (!result.ok) throw Error(`Player HTTP ${result.status}`);
    const data = response.parse(await result.json());
    if (data.videoDetails && data.videoDetails.videoId !== id)
      throw Error("Nieaktualna odpowiedź odtwarzacza");
    const streams = data.streamingData;
    const all = [...(streams?.formats ?? []), ...(streams?.adaptiveFormats ?? [])];
    const hasUrl = all.some((item) => item.url);
    const hasAbr = Boolean(streams?.serverAbrStreamingUrl);
    const master = name === "IOS" && streams?.hlsManifestUrl;
    const urls = master ? variants(await playlist(master), master) : undefined;
    const transport = urls
      ? "hls"
      : name === "WEB_CREATOR" || (name === "IOS" && hasAbr) || !hasUrl
        ? "sabr"
        : "url";
    const formats: MediaFormat[] = [];
    for (const item of all) {
      if (item.isDrc || (item.audioTrack && !item.audioTrack.audioIsDefault)) continue;
      const { itag, mimeType } = item;
      const codec =
        itag === 18 && mimeType.includes("avc1")
          ? "muxed"
          : [139, 140].includes(itag)
            ? "aac"
            : [249, 250, 251].includes(itag)
              ? "opus"
              : [160, 133, 134, 135, 136, 137, 298, 299].includes(itag)
                ? "avc"
                : [278, 242, 243, 244, 247, 248, 271, 313, 302, 303, 308, 315].includes(itag)
                  ? "vp9"
                  : null;
      if (!codec) continue;
      if (
        item.xtags &&
        all.some(
          (other) =>
            other.itag === itag &&
            !other.xtags &&
            !other.isDrc &&
            (!other.audioTrack || other.audioTrack.audioIsDefault),
        )
      )
        continue;
      const url = mediaUrl.safeParse(codec === "muxed" || !urls ? item.url : urls.get(itag)).data;
      if (!url && (codec === "muxed" || transport === "hls" || (!hasAbr && name !== "WEB")))
        continue;
      formats.push({
        ...identity.parse(item),
        url,
        codec,
        size: item.contentLength ?? Number((url && new URL(url).searchParams.get("clen")) || 0),
        label: item.qualityLabel ?? String(itag),
      });
    }
    return {
      status: data.playabilityStatus?.status ?? "",
      hasUrl,
      hasAbr,
      movie: {
        id,
        title: data.videoDetails?.title ?? id,
        channel: data.videoDetails?.author,
        duration: data.videoDetails?.lengthSeconds ?? 0,
        formats,
        transport,
      },
    };
  }
  const movie = await inspectVideo(load);
  let ids = page.video === id ? page.formats : [];
  if (
    movie.formats.some(
      (f) => f.codec !== "muxed" && !ids.some((candidate) => candidate.itag === f.itag),
    )
  ) {
    try {
      ids = [...ids, ...(await load("WEB")).movie.formats];
    } catch (error) {
      console.warn("WEB", String(error));
    }
  }
  for (const item of movie.formats) {
    const matches = ids.filter((candidate) => candidate.itag === item.itag);
    const match =
      matches.find((candidate) => candidate.xtags === item.xtags) ??
      matches.find((candidate) => !candidate.xtags);
    if (match) Object.assign(item, identity.parse(match));
  }
  return movie;
}
