import { planDestination } from "../domain/destination";
import { choices, type DownloadJob, type DownloadRequest, terminal } from "../domain/downloads";
import { defaults } from "../domain/settings";
import type { VideoMetadata } from "../domain/video";
export function prepare(
  request: DownloadRequest,
  movie: VideoMetadata,
  tabId: number,
  jobId: string,
  settings = defaults,
) {
  const plan = choices(movie).get(request.choice)?.plan;
  if (!plan || movie.id !== request.id) throw Error("Film lub format uległ zmianie");
  const { name, directory } = planDestination(movie, plan, settings);
  const job: DownloadJob = {
    jobId,
    tabId,
    origin: request.origin ?? "page",
    filename: name,
    phase: "preparing",
    percent: 0,
  };
  return { job, plan, directory };
}
export function transition(
  job: DownloadJob,
  jobId: string,
  patch: Partial<Pick<DownloadJob, "phase" | "percent" | "downloadId" | "error">>,
) {
  if (job.jobId !== jobId || terminal(job)) return false;
  if (patch.phase === "completed" && job.phase !== "saving") return false;
  if (patch.phase === "completed") job.completedAt = Date.now();
  Object.assign(job, patch);
  return true;
}
