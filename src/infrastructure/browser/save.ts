import type { ExtensionSettings } from "../../domain/settings";
export async function saveDownload(
  source: string | Blob,
  name: string,
  settings: Pick<ExtensionSettings, "askSave" | "dlFolder" | "autop">,
  signal: AbortSignal,
  started: (id: number) => void,
  progress?: (value: number) => void,
) {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    signal.throwIfAborted();
    const id = await browser.downloads.download({
      url,
      filename: [settings.dlFolder, name].filter(Boolean).join("/"),
      saveAs: settings.askSave,
      conflictAction: "uniquify",
    });
    started(id);
    const cancel = () => browser.downloads.cancel(id).catch(console.warn);
    if (signal.aborted) await cancel();
    signal.addEventListener("abort", cancel, { once: true });
    try {
      await waitForSave(
        id,
        signal,
        typeof source === "string" ? undefined : source.size,
        typeof source === "string" ? progress : undefined,
      );
    } finally {
      signal.removeEventListener("abort", cancel);
    }
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

export async function waitForSave(
  id: number,
  signal: AbortSignal,
  size?: number,
  progress?: (value: number) => void,
) {
  for (;;) {
    signal.throwIfAborted();
    const [item] = await browser.downloads.search({ id });
    if (!item || item.state === "interrupted") throw Error(item?.error ?? "Zapis przerwany");
    if (item.totalBytes > 0)
      progress?.(
        Math.min(99, Math.max(0, Math.floor((item.bytesReceived * 100) / item.totalBytes))),
      );
    if (item.state === "complete") {
      // Firefox may report zero counters for a completed blob URL.
      // The worker has already verified the nonempty OPFS file before handing it off.
      const expected = size ?? item.totalBytes;
      if (expected > 0 && item.fileSize > 0 && item.fileSize !== expected)
        throw Error("Niepełny zapis");
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}
