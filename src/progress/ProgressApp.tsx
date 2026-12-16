import { useState, useSyncExternalStore } from "react";
import { type DownloadJob, terminal } from "../domain/downloads";
import { send } from "../messaging/runtime";

const phases = {
  preparing: "Przygotowanie",
  downloading: "Pobieranie",
  processing: "Przetwarzanie",
  saving: "Zapisywanie",
  completed: "Zapisano",
  cancelled: "Anulowano",
  failed: "Błąd",
};
let snapshot: DownloadJob[] = [];
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
async function refresh() {
  try {
    snapshot = await send("status", null);
    for (const notify of listeners) notify();
  } catch (error) {
    console.warn(error);
  } finally {
    if (listeners.size)
      timer = setTimeout(refresh, snapshot.some((item) => !terminal(item)) ? 500 : 2000);
  }
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) void refresh();
  return () => {
    listeners.delete(notify);
    if (!listeners.size) clearTimeout(timer);
  };
}
export function ProgressApp() {
  const [hidden, hide] = useState<string[]>([]);
  const jobs = useSyncExternalStore(subscribe, () => snapshot).filter(
    (job) => !hidden.includes(job.jobId),
  );
  return (
    <>
      {jobs.map((job) => (
        <article key={job.jobId}>
          <strong>{job.filename}</strong>
          <div>
            {phases[job.phase]} · {job.percent}%
          </div>
          <progress max={100} value={job.percent} />
          {job.error && <p role="alert">{job.error.message}</p>}
          {!terminal(job) && (
            <button type="button" onClick={() => send("cancel", job.jobId)}>
              Anuluj
            </button>
          )}
          {job.phase === "completed" && job.downloadId !== undefined && (
            <button type="button" onClick={() => send("show", job.jobId)}>
              Pokaż plik
            </button>
          )}
          {terminal(job) && (
            <button type="button" onClick={() => hide((items) => [...items, job.jobId])}>
              Zamknij
            </button>
          )}
        </article>
      ))}
    </>
  );
}
