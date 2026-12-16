import { useState, useSyncExternalStore } from "react";
import type { ExtensionSettings } from "../domain/downloads";
import { folder } from "../domain/files";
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
        Wczytywanie ustawień…
      </p>
    );
  if (!settings)
    return (
      <p role="alert" className="error-message">
        Nie udało się odczytać ustawień.{" "}
        <button type="button" className="text-button" onClick={load}>
          Ponów
        </button>
      </p>
    );
  return (
    <section className="preferences">
      <div className="settings-group">
        <label className="setting-row preferred-language">
          Podfolder w Pobranych
          <input
            key={settings.dlFolder}
            type="text"
            defaultValue={settings.dlFolder}
            placeholder="Pobrane"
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
            ["askSave", "Pytaj o miejsce zapisu"],
            ["autop", "Odświeżaj sesję odtwarzacza"],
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
      <p className="status-message">
        Odświeżanie sesji może na chwilę uruchomić lub przewinąć film.
      </p>
      {error ? (
        <p role="alert" className="error-message preference-error">
          Nie zapisano zmiany. Spróbuj ponownie.
        </p>
      ) : (
        <p role="status" className="status-message">
          {busy ? "Zapisywanie…" : "Zmiany zapisują się automatycznie."}
        </p>
      )}
    </section>
  );
}
