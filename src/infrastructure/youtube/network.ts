import { mediaUrl } from "../../domain/video";
export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
export class TransportError extends Error {}
export async function receive<T>(
  url: string,
  options: RequestInit,
  read: (response: Response) => Promise<T>,
  timeout = 60000,
) {
  mediaUrl.parse(url);
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        credentials: "omit",
        redirect: "error",
      });
      if (response.status >= 500) throw Error(`HTTP ${response.status}`);
      if (!response.ok) throw new TransportError(`HTTP ${response.status}`);
      return await read(response);
    } catch (error) {
      if (
        attempt >= 3 ||
        error instanceof TransportError ||
        (error instanceof DOMException && error.name === "QuotaExceededError")
      )
        throw error;
      await delay(1000 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
}
