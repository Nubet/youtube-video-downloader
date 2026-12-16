import type { DownloadJob, DownloadPlan, DownloadProgress } from "../domain/downloads";
import { transition } from "./start-download";

type Pipeline = {
  process: (report: (value: DownloadProgress) => void) => Promise<Blob>;
  save: (source: string | Blob) => Promise<void>;
};
export async function runDownload(
  job: DownloadJob,
  plan: DownloadPlan,
  signal: AbortSignal,
  ports: Pipeline,
) {
  const key = job.jobId;
  signal.throwIfAborted();
  const source =
    plan.kind === "direct"
      ? plan.video.url
      : await ports.process((value) => transition(job, key, value));
  signal.throwIfAborted();
  if (!source || (typeof source !== "string" && !source.size)) throw Error("Brak pliku");
  transition(job, key, { phase: "saving", percent: plan.kind === "direct" ? 0 : 99 });
  await ports.save(source);
  signal.throwIfAborted();
  transition(job, key, { phase: "completed", percent: 100 });
}
