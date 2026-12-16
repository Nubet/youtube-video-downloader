import type { DownloadProgress } from "../../domain/downloads";
import { event, type Work } from "../../messaging/worker";
import { openJob } from "../files/storage";
export async function execute(
  input: Work,
  signal: AbortSignal,
  update: (value: DownloadProgress) => void,
) {
  signal.throwIfAborted();
  const worker = new Worker(browser.runtime.getURL("scripts/download.js"), { type: "module" });
  let abort: (() => void) | undefined;
  try {
    const buffer = await new Promise<ArrayBuffer | undefined>((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      worker.onerror = (error) => reject(Error(error.message || "Nie można uruchomić workera"));
      worker.onmessageerror = () => reject(Error("Błędna wiadomość workera"));
      worker.onmessage = ({ data }) => {
        const result = event.safeParse(data);
        if (!result.success) return reject(Error("Nieznany komunikat workera"));
        const message = result.data;
        if (message.jobId !== input.jobId) return;
        if (message.type === "ready") resolve(message.buffer);
        else if (message.type === "error") reject(Error(message.message));
        else update({ phase: message.phase, percent: message.percent });
      };
      worker.postMessage(input);
    });
    if (buffer) return new Blob([buffer]);
    const dir = await openJob(input.jobId);
    return await (await dir.getFileHandle("result")).getFile();
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
    worker.terminate();
  }
}
