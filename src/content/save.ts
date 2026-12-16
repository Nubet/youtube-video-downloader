import { planDestination } from "../domain/destination";
import { choices, terminal } from "../domain/downloads";
import type { ExtensionSettings } from "../domain/settings";
import type { VideoMetadata } from "../domain/video";
import { send } from "../messaging/runtime";

interface PickerWindow extends Window {
  showSaveFilePicker?: (options: { suggestedName: string }) => Promise<FileSystemFileHandle>;
}
async function copy(jobId: string, handle: FileSystemFileHandle) {
  let writer: FileSystemWritableFileStream | undefined;
  try {
    for (;;) {
      const job = (await send("status", null)).find((item) => item.jobId === jobId);
      if (!job || terminal(job)) return;
      if (job.phase === "saving") break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    writer = await handle.createWritable();
    let offset = 0;
    for (;;) {
      const { data, size } = await send("chunk", { jobId, offset });
      if (!data.byteLength || offset + data.byteLength > size) throw Error("Niepełny zapis");
      await writer.write(data);
      offset += data.byteLength;
      if (offset === size) break;
    }
    await writer.close();
    writer = undefined;
    if ((await handle.getFile()).size !== offset) throw Error("Błąd rozmiaru pliku");
    await send("written", { jobId });
  } catch (error) {
    await writer?.abort().catch(console.warn);
    await send("written", { jobId, error: String(error) });
  }
}
export async function begin(
  movie: VideoMetadata,
  choice: string,
  settings: ExtensionSettings,
  ask = settings.askSave,
  origin: "page" | "popup" = "page",
) {
  const page: PickerWindow = window;
  const selected = choices(movie).get(choice);
  if (!selected) throw Error("Brak formatu");
  const handle =
    ask && selected.plan.kind !== "direct" && page.showSaveFilePicker
      ? await page.showSaveFilePicker({
          suggestedName: planDestination(movie, selected.plan, settings).name,
        })
      : undefined;
  const job = await send("start", { id: movie.id, movie, choice, origin, picker: Boolean(handle) });
  if (handle) void copy(job.jobId, handle).catch(console.warn);
  return job;
}
