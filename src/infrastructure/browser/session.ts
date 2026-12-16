import { type VideoId, videoId } from "../../domain/video";
import type { Session } from "../../messaging/worker";
import { clients } from "../youtube/clients";
import { readSession } from "../youtube/sabr/session";
export function capture() {
  const sessions = new Map<number, { id: VideoId; data: Session }>();
  const current = new Map<number, VideoId>();
  browser.tabs.onUpdated.addListener((tab, change) => {
    if (!change.url) return;
    const id = videoId(change.url);
    if (sessions.get(tab)?.id !== id) sessions.delete(tab);
    if (id) current.set(tab, id);
    else current.delete(tab);
  });
  browser.tabs.onRemoved.addListener((tab) => {
    sessions.delete(tab);
    current.delete(tab);
  });
  browser.webRequest.onBeforeRequest.addListener(
    (details) => {
      const id =
        current.get(details.tabId) ?? videoId(details.documentUrl ?? details.originUrl ?? "");
      const chunks = details.requestBody?.raw?.flatMap((part) =>
        part.bytes ? [new Uint8Array(part.bytes)] : [],
      );
      if (!id || !chunks?.length || details.method !== "POST") return;
      try {
        const bytes = new Uint8Array(chunks.reduce((sum, part) => sum + part.length, 0));
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.length;
        }
        const data = readSession(details.url, bytes);
        if (data) sessions.set(details.tabId, { id, data });
      } catch (error) {
        console.debug(
          "Pominięto niepoprawne dane sesji",
          error instanceof Error ? error.name : "protobuf",
        );
      }
    },
    { urls: ["https://*.googlevideo.com/*videoplayback*"] },
    ["requestBody"],
  );
  browser.webRequest.onBeforeSendHeaders.addListener(
    (details) => {
      const headers = details.requestHeaders ?? [];
      if (details.url.startsWith("https://www.youtube.com/")) {
        if (
          !headers.some(
            (h) => h.name.toLowerCase() === "x-youtube-client-name" && h.value === "5",
          ) ||
          !headers.some(
            (h) =>
              h.name.toLowerCase() === "x-youtube-client-version" &&
              h.value === clients.IOS.clientVersion,
          )
        )
          return;
        return {
          requestHeaders: [
            ...headers.filter(
              (h) => !["origin", "referer", "cookie", "user-agent"].includes(h.name.toLowerCase()),
            ),
            {
              name: "User-Agent",
              value: "com.google.ios.youtube/20.11.6 (iPhone10,4; U; CPU iOS 16_7_7 like Mac OS X)",
            },
          ],
        };
      }
      if (!details.originUrl?.startsWith(browser.runtime.getURL(""))) return;
      return {
        requestHeaders: [
          ...headers.filter((h) => !["cookie", "origin", "referer"].includes(h.name.toLowerCase())),
          { name: "Referer", value: "https://www.youtube.com/" },
        ],
      };
    },
    { urls: ["https://www.youtube.com/youtubei/v1/player*", "https://*.googlevideo.com/*"] },
    ["blocking", "requestHeaders"],
  );
  return (tab: number, id: VideoId) => {
    const entry = sessions.get(tab);
    return entry?.id === id ? entry.data : undefined;
  };
}
