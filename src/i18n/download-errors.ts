import type { DownloadError } from "../domain/downloads";
import { t } from "./messages";

// Diagnostics stay in the job; the UI presents actionable, localized messages.
export function downloadErrorMessage(error: DownloadError): string {
  if (error.code === "QUOTA") return t("errorQuota");
  if (error.code === "SESSION") return t("errorSession");
  if (error.stage === "saving") return t("errorSaving");
  if (error.stage === "processing") return t("errorProcessing");
  return t("errorDownload");
}
