import { context } from "../../messaging/page";
export async function readPage(tabId: number) {
  const [entry] = await browser.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    func: () => {
      const page: Window & {
        ytcfg?: { get: (key: string) => unknown };
        ytInitialPlayerResponse?: {
          videoDetails?: { videoId?: string };
          streamingData?: { adaptiveFormats?: unknown[] };
        };
      } = window;
      const player = page.ytInitialPlayerResponse;
      return {
        visitor: page.ytcfg?.get("VISITOR_DATA") ?? "",
        sts: page.ytcfg?.get("STS") ?? 20563,
        video: player?.videoDetails?.videoId,
        formats: player?.streamingData?.adaptiveFormats
          ?.filter(
            (item) =>
              typeof item === "object" &&
              item !== null &&
              !("isDrc" in item && item.isDrc) &&
              !(
                "audioTrack" in item &&
                typeof item.audioTrack === "object" &&
                item.audioTrack &&
                (!("audioIsDefault" in item.audioTrack) || !item.audioTrack.audioIsDefault)
              ),
          )
          .slice(0, 500),
      };
    },
  });
  return context.parse(entry?.result);
}
