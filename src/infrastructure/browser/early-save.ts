import type { VideoId } from "../../domain/video";
import { waitForSave } from "./save";
// Firefox can prompt before encoding. The exact, single-use URL identifies our download.
export async function reserveDestination(video: VideoId, filename: string, signal: AbortSignal) {
  if (!browser.webRequest.filterResponseData) return;
  const url = `https://i.ytimg.com/vi/${video}/default.jpg?eytd_hold=${crypto.randomUUID()}`;
  let filter: browser.webRequest.StreamFilter | undefined;
  let ready: (ok: boolean) => void;
  const opened = new Promise<boolean>((resolve) => {
    ready = resolve;
  });
  function intercept(details: browser.webRequest._OnHeadersReceivedDetails) {
    if (details.url !== url) return;
    if (details.statusCode !== 200) return { cancel: true };
    filter = browser.webRequest.filterResponseData(details.requestId);
    filter.ondata = () => undefined;
    filter.onstop = () => ready(true);
    filter.onerror = () => ready(false);
    const responseHeaders = (details.responseHeaders ?? []).filter(
      (header) => !/^content-(length|type|encoding|disposition)$/i.test(header.name),
    );
    responseHeaders.push({ name: "Content-Type", value: "application/octet-stream" });
    return { responseHeaders };
  }
  const event = browser.webRequest.onHeadersReceived;
  event.addListener(intercept, { urls: ["https://i.ytimg.com/vi/*"] }, [
    "blocking",
    "responseHeaders",
  ]);
  let id: number | undefined;
  let closed = false;
  async function cancel() {
    if (closed) return;
    closed = true;
    if (id !== undefined) await browser.downloads.cancel(id).catch(console.warn);
    if (filter && ["finishedtransferringdata", "transferringdata"].includes(filter.status))
      filter.close();
  }
  try {
    id = await browser.downloads.download({
      url,
      filename,
      saveAs: true,
      conflictAction: "uniquify",
    });
    const active = id;
    if (
      !(await Promise.race([
        opened,
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 5000)),
      ])) ||
      !filter
    ) {
      await cancel();
      return;
    }
    const destination = filter;
    signal.addEventListener("abort", cancel, { once: true });
    signal.throwIfAborted();
    return {
      id: active,
      cancel,
      async write(blob: Blob) {
        const reader = blob.stream().getReader();
        try {
          for (;;) {
            signal.throwIfAborted();
            const { value, done } = await reader.read();
            if (done) break;
            destination.write(value);
          }
          destination.close();
          await waitForSave(active, signal, blob.size);
          closed = true;
        } finally {
          reader.releaseLock();
          signal.removeEventListener("abort", cancel);
        }
      },
    };
  } catch (error) {
    await cancel();
    if (signal.aborted || /cancel/i.test(String(error))) throw error;
    console.warn("Brak wczesnego zapisu", String(error));
    return;
  } finally {
    event.removeListener(intercept);
  }
}
