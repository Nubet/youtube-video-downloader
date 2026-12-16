import { useState, useSyncExternalStore } from "react";
import { terminal } from "../domain/downloads";
import { downloadErrorMessage } from "../i18n/download-errors";
import { t } from "../i18n/messages";
import { send } from "../messaging/runtime";
import { getSnapshot, subscribe } from "./store";

export function ProgressApp({
  showEmpty = false,
  autoHide = false,
  pageOnly = false,
}: {
  showEmpty?: boolean;
  autoHide?: boolean;
  pageOnly?: boolean;
}) {
  const [hidden, hide] = useState<string[]>([]);
  const jobs = useSyncExternalStore(subscribe, getSnapshot).filter(
    (job) =>
      (!pageOnly || job.origin !== "popup") &&
      !hidden.includes(job.jobId) &&
      !(autoHide && job.completedAt && Date.now() - job.completedAt >= 5000),
  );
  if (!jobs.length)
    return showEmpty ? (
      <p className="empty-state" role="status">
        {t("noDownloads")}
      </p>
    ) : null;
  return (
    <div className="downloads">
      {jobs.map((job) => (
        <article key={job.jobId}>
          <strong>{job.filename}</strong>
          <div className="status-message">
            {t(job.phase)} · {job.percent}%
          </div>
          <progress aria-label={job.filename} max={100} value={job.percent} />
          {job.error && (
            <p className="error-message" role="alert">
              {downloadErrorMessage(job.error)}
            </p>
          )}
          {!terminal(job) && (
            <button className="text-button" type="button" onClick={() => send("cancel", job.jobId)}>
              {t("cancel")}
            </button>
          )}
          {job.phase === "completed" && job.downloadId !== undefined && (
            <button className="text-button" type="button" onClick={() => send("show", job.jobId)}>
              {t("showFile")}
            </button>
          )}
          {terminal(job) && (
            <button
              className="text-button"
              type="button"
              onClick={() => hide((items) => [...items, job.jobId])}
            >
              {t("close")}
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
