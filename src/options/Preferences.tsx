import { useState, useSyncExternalStore } from "react";
import type { ExtensionSettings } from "../domain/downloads";
import { folder } from "../domain/files";
import { t } from "../i18n/messages";
import { getSnapshot, load, savePatch, subscribe } from "./store";

export function Preferences() {
  const settings = useSyncExternalStore(subscribe, getSnapshot);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function update(patch: Partial<ExtensionSettings>) {
    setBusy(true);
    setError(false);
    try {
      await savePatch(patch);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  if (settings === undefined)
    return (
      <p role="status" className="empty-state">
        {t("loadingSettings")}
      </p>
    );
  if (!settings)
    return (
      <p role="alert" className="error-message">
        {t("settingsFailed")}{" "}
        <button type="button" className="text-button" onClick={load}>
          {t("retry")}
        </button>
      </p>
    );
  return (
    <section className="preferences">
      <div className="settings-group">
        <label className="setting-row preferred-language">
          {t("folder")}
          <input
            key={settings.dlFolder}
            type="text"
            defaultValue={settings.dlFolder}
            placeholder={t("downloadsFolder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const value = folder(e.currentTarget.value);
              e.currentTarget.value = value;
              if (value !== settings.dlFolder) void update({ dlFolder: value });
            }}
          />
        </label>
      </div>
      <div className="settings-group">
        {(
          [
            ["askSave", t("askSave")],
            ["autop", t("refreshSession")],
          ] as const
        ).map(([key, title]) => (
          <label key={key} className="setting-row">
            {title}
            <span className="toggle">
              <input
                type="checkbox"
                checked={settings[key]}
                disabled={busy}
                onChange={(e) => void update({ [key]: e.target.checked })}
              />
              <span className="toggle-track" aria-hidden="true" />
            </span>
          </label>
        ))}
      </div>
      <p className="status-message">{t("refreshHint")}</p>
      {error ? (
        <p role="alert" className="error-message preference-error">
          {t("saveFailed")}
        </p>
      ) : (
        <p role="status" className="status-message">
          {busy ? t("savingSettings") : t("autosave")}
        </p>
      )}
    </section>
  );
}
