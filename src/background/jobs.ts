import { runDownload } from "../application/run-download";
import { prepare, transition } from "../application/start-download";
import type { DownloadJob, DownloadRequest } from "../domain/downloads";
import { remembered } from "../domain/selection";
import type { VideoId, VideoMetadata } from "../domain/video";
import { reserveDestination } from "../infrastructure/browser/early-save";
import { freshSession } from "../infrastructure/browser/refresh";
import { saveDownload } from "../infrastructure/browser/save";
import { preferences, save } from "../infrastructure/browser/settings";
import { execute } from "../infrastructure/browser/worker";
import { cleanJob } from "../infrastructure/files/storage";
import type { Session } from "../messaging/worker";

type Entry = {
  job: DownloadJob;
  controller: AbortController;
  file?: Blob;
  finish?: (error?: string) => void;
};
export function registry(session: (tab: number, id: VideoId) => Session | undefined) {
  const entries = new Map<string, Entry>();
  function find(key: string, tab?: number) {
    const entry = entries.get(key);
    if (!entry || (tab !== undefined && entry.job.tabId !== tab)) throw Error("Nieznane zadanie");
    return entry;
  }
  function cancel(key: string, tab?: number) {
    const entry = find(key, tab);
    if (transition(entry.job, key, { phase: "cancelled" })) {
      entry.controller.abort();
      entry.finish?.("Anulowano");
    }
  }
  browser.tabs.onRemoved.addListener((tab) => {
    for (const [key, entry] of entries) if (entry.job.tabId === tab && entry.finish) cancel(key);
  });
  async function start(request: DownloadRequest, movie: VideoMetadata, tab: number) {
    const key = crypto.randomUUID();
    const initial = await preferences();
    const { job, plan, directory } = prepare(request, movie, tab, key, initial);
    const entry: Entry = { job, controller: new AbortController() };
    entries.set(key, entry);
    const { signal } = entry.controller;
    const keepAlive = setInterval(
      () => browser.runtime.getPlatformInfo().catch(console.warn),
      20000,
    );
    async function run() {
      const settings = { ...initial, dlFolder: directory };

      const reservation =
        settings.askSave && !request.picker && plan.kind !== "direct"
          ? await reserveDestination(
              movie.id,
              [settings.dlFolder, job.filename].filter(Boolean).join("/"),
              signal,
            )
          : undefined;
      if (reservation) transition(job, key, { downloadId: reservation.id });
      try {
        await runDownload(job, plan, signal, {
          process: async (report) => {
            const read = () => session(tab, movie.id);
            const start = (captured?: Session) =>
              execute(
                { jobId: key, plan, duration: movie.duration, session: captured },
                signal,
                report,
              );
            const captured = read();
            try {
              return await start(captured);
            } catch (error) {
              if (
                !settings.autop ||
                signal.aborted ||
                !/SABR|HTTP 403|odtwarzanie filmu|NetworkError|Brak URL/.test(String(error))
              )
                throw error;
              const next = read();
              const fresh =
                next && next !== captured ? next : await freshSession(tab, movie.id, read, signal);
              if (!fresh) throw error;
              return start(fresh);
            }
          },
          save: async (file) => {
            if (reservation && typeof file !== "string") return reservation.write(file);
            if (request.picker && typeof file !== "string") {
              entry.file = file;
              await new Promise<void>((resolve, reject) => {
                const timeout = setTimeout(() => reject(Error("Upłynął czas zapisu")), 600000);
                entry.finish = (error) => {
                  clearTimeout(timeout);
                  if (error) reject(Error(error));
                  else resolve();
                };
              });
            } else
              await saveDownload(
                file,
                job.filename,
                settings,
                signal,
                (id) => transition(job, key, { downloadId: id }),
                (percent) => transition(job, key, { percent }),
              );
          },
        });
        if (settings.remember && job.phase === "completed" && (await preferences()).remember)
          await save({ last: remembered(plan, settings) }).catch(console.warn);
      } finally {
        await reservation?.cancel();
      }
    }
    run()
      .catch((error) => {
        const message = String(error);
        transition(
          job,
          key,
          /cancel|user_canceled/i.test(message)
            ? { phase: "cancelled" }
            : {
                phase: "failed",
                error: {
                  stage: job.phase,
                  code: message.includes("QuotaExceeded")
                    ? "QUOTA"
                    : /SABR|odtwarzanie filmu/.test(message)
                      ? "SESSION"
                      : job.phase.toUpperCase(),
                  message,
                },
              },
        );
      })
      .finally(async () => {
        clearInterval(keepAlive);
        delete entry.file;
        delete entry.finish;
        if (plan.kind !== "direct") await cleanJob(key).catch(console.warn);
        setTimeout(() => entries.delete(key), 300000);
      });
    return job;
  }
  return {
    start,
    cancel,
    find,
    list: (tab?: number) =>
      [...entries.values()]
        .map((entry) => entry.job)
        .filter((job) => tab === undefined || job.tabId === tab),
  };
}
