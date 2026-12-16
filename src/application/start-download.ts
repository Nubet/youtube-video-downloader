import { choices, type DownloadJob, type DownloadRequest, terminal } from "../domain/downloads";
import { filename } from "../domain/files";
import type { VideoMetadata } from "../domain/video";
export function prepare(
  request: DownloadRequest,
  movie: VideoMetadata,
  tabId: number,
  jobId: string,
) {
  const plan = choices(movie).get(request.choice)?.plan;
  if (!plan || movie.id !== request.id) throw Error("Film lub format uległ zmianie");
  const job: DownloadJob = {
    jobId,
    tabId,
    filename: `${filename(movie.title, movie.id)}.${plan.output}`,
    phase: "preparing",
    percent: 0,
  };
  return { job, plan };
}
export function transition(
  job: DownloadJob,
  jobId: string,
  patch: Partial<Pick<DownloadJob, "phase" | "percent" | "downloadId" | "error">>,
) {
  if (job.jobId !== jobId || terminal(job)) return false;
  if (patch.phase === "completed" && job.phase !== "saving") return false;
  Object.assign(job, patch);
  return true;
}
