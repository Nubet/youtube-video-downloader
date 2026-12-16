import type { MediaFormat } from "../../domain/video";
import { segments } from "../youtube/hls";
import { receive, TransportError } from "../youtube/network";
import type { Sink } from "./sink";
export async function stream(
  format: MediaFormat,
  hls: boolean,
  target: Sink,
  progress: () => void,
) {
  const { url, size } = format;
  if (!url) throw Error("Brak URL ścieżki");
  async function append(path: string, options: RequestInit, expected?: number) {
    const start = target.size;
    await receive(path, options, async (response) => {
      if (!response.body) throw Error("Brak danych");
      const reader = response.body.getReader();
      let count = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (expected && count + value.length > expected)
            throw new TransportError("Nieprawidłowy zakres");
          target.write(value, start + count);
          count += value.length;
          progress();
        }
        if (!count || (expected && count !== expected)) throw Error("Niepełny zakres");
      } finally {
        await reader.cancel();
      }
    });
  }
  if (hls) {
    const list = segments(await receive(url, {}, (response) => response.text()), url);
    for (const segment of list) await append(segment, {});
    return;
  }
  if (!size) throw Error("Brak długości strumienia");
  for (let start = 0; start < size; start += 10 * 1024 ** 2) {
    const end = Math.min(size, start + 10 * 1024 ** 2) - 1;
    const range = `${start}-${end}`;
    try {
      await append(`${url + (url.includes("?") ? "&" : "?")}range=${range}`, {}, end - start + 1);
    } catch (error) {
      if (
        error instanceof TransportError ||
        (error instanceof DOMException && error.name === "QuotaExceededError")
      )
        throw error;
      await append(url, { headers: { Range: `bytes=${range}` } }, end - start + 1);
    }
  }
  if (target.size !== size) throw Error("Niepełny plik");
}
