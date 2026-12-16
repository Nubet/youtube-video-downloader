import { useState, useSyncExternalStore } from "react";
import { terminal } from "../domain/downloads";
import { send } from "../messaging/runtime";
import { getSnapshot, subscribe } from "./store";

const phases = {
  preparing: "Przygotowanie",
  downloading: "Pobieranie",
  processing: "Przetwarzanie",
  saving: "Zapisywanie",
  completed: "Zapisano",
  cancelled: "Anulowano",
  failed: "Błąd",
};
export function ProgressApp({ showEmpty = false } = {}) {
  const [hidden, hide] = useState<string[]>([]);
  const jobs = useSyncExternalStore(subscribe, getSnapshot).filter(
    (job) => !hidden.includes(job.jobId),
  );
  if (!jobs.length)
    return showEmpty ? (
      <p className="empty-state" role="status">
        Brak pobrań
      </p>
    ) : null;
  return (
    <div className="downloads">
      {jobs.map((job) => (
        <article key={job.jobId}>
          <strong>{job.filename}</strong>
          <div className="status-message">
            {phases[job.phase]} · {job.percent}%
          </div>
          <progress aria-label={job.filename} max={100} value={job.percent} />
          {job.error && (
            <p className="error-message" role="alert">
              {job.error.message}
            </p>
          )}
          {!terminal(job) && (
            <button className="text-button" type="button" onClick={() => send("cancel", job.jobId)}>
              Anuluj
            </button>
          )}
          {job.phase === "completed" && job.downloadId !== undefined && (
            <button className="text-button" type="button" onClick={() => send("show", job.jobId)}>
              Pokaż plik
            </button>
          )}
          {terminal(job) && (
            <button
              className="text-button"
              type="button"
              onClick={() => hide((items) => [...items, job.jobId])}
            >
              Zamknij
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
