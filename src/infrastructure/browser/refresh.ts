import { z } from "zod";
import type { VideoId } from "../../domain/video";
import type { Session } from "../../messaging/worker";
import { delay } from "../youtube/network";
export async function freshSession(
  tabId: number,
  id: VideoId,
  read: () => Session | undefined,
  signal: AbortSignal,
) {
  const target = { tabId };
  const previous = read();
  const [initial] = await browser.scripting.executeScript({
    target,
    world: "MAIN",
    args: [id],
    func: async (videoId: string) => {
      const video = document.querySelector("video");
      const current = new URL(location.href);
      if (
        !video ||
        !(current.searchParams.get("v") === videoId || current.pathname.endsWith(`/${videoId}`))
      )
        return;
      const before = { time: video.currentTime, paused: video.paused, muted: video.muted };
      video.muted = true;
      try {
        await video.play();
      } catch (error) {
        video.muted = before.muted;
        throw error;
      }
      return before;
    },
  });
  const restore = z
    .object({ time: z.number().nonnegative(), muted: z.boolean(), paused: z.boolean() })
    .optional()
    .parse(await initial?.result);
  if (!restore) return;
  try {
    for (let index = 0; index < 40; index++) {
      signal.throwIfAborted();
      const session = read();
      if (session && session !== previous) return session;
      if (index === 10)
        await browser.scripting.executeScript({
          target,
          world: "MAIN",
          args: [id],
          func: (videoId: string) => {
            const video = document.querySelector("video");
            if (!video || !location.href.includes(videoId) || !Number.isFinite(video.duration))
              return;
            const end = video.buffered.length ? video.buffered.end(video.buffered.length - 1) : 0;
            video.currentTime = end + 30 < video.duration ? end + 30 : video.duration * 0.3;
          },
        });
      await delay(300);
    }
  } finally {
    await browser.scripting
      .executeScript({
        target,
        world: "MAIN",
        args: [id, restore],
        func: (videoId: string, before: { time: number; paused: boolean; muted: boolean }) => {
          const video = document.querySelector("video");
          if (!video || !location.href.includes(videoId)) return;
          if (before.paused) video.pause();
          video.muted = before.muted;
          video.currentTime = before.time;
        },
      })
      .catch(console.warn);
  }
}
