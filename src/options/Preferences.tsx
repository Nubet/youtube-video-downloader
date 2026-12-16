import { useState, useSyncExternalStore } from "react";
import { defaults, type ExtensionSettings, formats, resolutions } from "../domain/settings";
import { t } from "../i18n/messages";
import { FileSettings } from "./FileSettings";
import { Select, Toggle } from "./fields";
import { getSnapshot, load, savePatch, subscribe } from "./store";

const pages = ["files", "appearance", "integration", "advanced"] as const;
type Page = (typeof pages)[number];
export function Preferences() {
  const s = useSyncExternalStore(subscribe, getSnapshot);
  const [page, navigate] = useState<Page | null>(null);
  const [confirm, reset] = useState(false);
  const [status, setStatus] = useState<"autosave" | "savingSettings" | "saved" | "saveFailed">(
    "autosave",
  );
  async function update(patch: Partial<ExtensionSettings>) {
    setStatus("savingSettings");
    try {
      await savePatch(patch);
      setStatus("saved");
    } catch {
      setStatus("saveFailed");
    }
  }
  if (s === undefined)
    return (
      <p role="status" className="empty-state">
        {t("loadingSettings")}
      </p>
    );
  if (!s)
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
      {page && (
        <div className="subheading">
          <button type="button" className="text-button" onClick={() => navigate(null)}>
            ‹ {t("back")}
          </button>
          <h2>{t(page)}</h2>
        </div>
      )}
      {!page && (
        <>
          <div className="settings-group">
            <Select
              label={t("defaultFormat")}
              value={s.format}
              options={formats.map((f) => [f, f.toUpperCase()] as const)}
              change={(format) => update({ format })}
            />
            <Select
              label={t("videoQuality")}
              value={s.quality}
              options={resolutions.map((q) => [q, q === "best" ? t("best") : q + "p"] as const)}
              change={(quality) => update({ quality })}
            />
            <Select
              label={t("audioQuality")}
              value={s.bitrate}
              options={[
                ["128", "128 kb/s"],
                ["256", "256 kb/s"],
              ]}
              change={(bitrate) => update({ bitrate })}
            />
          </div>
          <p className="status-message">{t("qualityHelp")}</p>
          <div className="settings-group">
            <Toggle
              label={t("remember")}
              checked={s.remember}
              change={(remember) => update({ remember })}
              help={s.remember ? t("rememberHelp") : ""}
            />
            <Toggle
              label={t("quick")}
              checked={s.quick}
              change={(quick) => update({ quick })}
              help={s.quick ? t("quickHelp") : ""}
            />
          </div>
          <div className="settings-group">
            {pages.map((item) => (
              <button
                type="button"
                className="setting-row nav-row"
                key={item}
                onClick={() => {
                  navigate(item);
                  reset(false);
                }}
              >
                {t(item)}
                <span aria-hidden="true">›</span>
              </button>
            ))}
          </div>
          {confirm ? (
            <div className="reset">
              <p>{t("resetPrompt")}</p>
              <button type="button" className="text-button" onClick={() => reset(false)}>
                {t("cancel")}
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  reset(false);
                  void update(defaults);
                }}
              >
                {t("reset")}
              </button>
            </div>
          ) : (
            <button className="text-button" type="button" onClick={() => reset(true)}>
              {t("reset")}
            </button>
          )}
        </>
      )}
      {page === "files" && <FileSettings key={s.dlFolder} settings={s} update={update} />}
      {page === "appearance" && (
        <div className="settings-group">
          <Select
            label={t("language")}
            value={s.language}
            options={[
              ["auto", t("auto")],
              ["pl", "Polski"],
              ["en", "English"],
            ]}
            change={(language) => update({ language })}
          />
          <Select
            label={t("theme")}
            value={s.theme}
            options={[
              ["auto", t("auto")],
              ["light", t("light")],
              ["dark", t("dark")],
            ]}
            change={(theme) => update({ theme })}
          />
        </div>
      )}
      {page === "integration" && (
        <>
          <div className="settings-group">
            <Select
              label={t("placement")}
              value={s.placement}
              options={[
                ["subscribe", t("subscribe")],
                ["actions", t("actions")],
                ["hidden", t("hidden")],
              ]}
              change={(placement) => update({ placement })}
            />
            {s.placement !== "hidden" && (
              <>
                <Toggle
                  label={t("shorts")}
                  checked={s.shorts}
                  change={(shorts) => update({ shorts })}
                />
                <Toggle
                  label={t("compact")}
                  checked={s.compact}
                  change={(compact) => update({ compact })}
                />
              </>
            )}
          </div>
          <div className="settings-group">
            <Toggle
              label={t("showProgress")}
              checked={s.showProgress}
              change={(showProgress) => update({ showProgress })}
            />
            {s.showProgress && (
              <Toggle
                label={t("autoHide")}
                checked={s.autoHide}
                change={(autoHide) => update({ autoHide })}
                help={t("progressHelp")}
              />
            )}
          </div>
        </>
      )}
      {page === "advanced" && (
        <div className="settings-group">
          <Toggle
            label={t("refreshSession")}
            checked={s.autop}
            change={(autop) => update({ autop })}
            help={t("refreshHint")}
          />
        </div>
      )}
      <p
        role={status === "saveFailed" ? "alert" : "status"}
        className={status === "saveFailed" ? "error-message" : "status-message"}
      >
        {t(status)}
      </p>
    </section>
  );
}
