import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { defaults } from "../domain/settings";
import { localizeDocument, t } from "../i18n/messages";
import { send } from "../messaging/runtime";
import { Preferences } from "../options/Preferences";
import * as preferences from "../options/store";
import { ProgressApp } from "../progress/ProgressApp";
import { downloadControls } from "../ui/download-controls";
import { installTheme } from "../ui/theme";
import PopupHeader, { type PopupView } from "./PopupHeader";
import { getSnapshot, reload, subscribe } from "./store";

installTheme();
localizeDocument();

function PopupApp() {
  const [view, setView] = useState<PopupView>("video");
  const settings = useSyncExternalStore(preferences.subscribe, preferences.getSnapshot) ?? defaults;
  const current = useSyncExternalStore(subscribe, getSnapshot);
  return (
    <div className="popup">
      <PopupHeader
        view={view}
        onViewChange={setView}
        refreshing={current.status === "loading"}
        onRefresh={() => void reload()}
      />
      <div hidden={view !== "video"} aria-busy={current.status === "loading"}>
        {current.status === "ready" ? (
          <>
            <h2 className="video-title" title={current.movie.title}>
              {current.movie.title}
            </h2>
            <div
              key={JSON.stringify([
                current.movie.id,
                settings.format,
                settings.quality,
                settings.bitrate,
                settings.remember,
                settings.last,
                settings.language,
              ])}
              ref={(node) => {
                if (node && !node.childElementCount)
                  node.append(
                    downloadControls(current.movie, settings, async (choice) => {
                      await send(
                        "pick",
                        { id: current.movie.id, choice, picker: false },
                        current.tab,
                      );
                      setView("queue");
                    }),
                  );
              }}
            />
          </>
        ) : current.status === "error" ? (
          <div className="empty-state">
            <p role="alert" className="error-message">
              {t("formatsFailed")}
            </p>
            <button className="text-button" type="button" onClick={() => void reload()}>
              {t("retry")}
            </button>
          </div>
        ) : (
          <p className="empty-state" role="status">
            {current.status === "loading" ? t("loadingVideo") : t("openVideo")}
          </p>
        )}
      </div>
      <div id="download-queue" hidden={view !== "queue"}>
        {view === "queue" && <ProgressApp showEmpty />}
      </div>
      <div id="preferences" hidden={view !== "settings"}>
        {view === "settings" && <Preferences />}
      </div>
    </div>
  );
}
browser.tabs.onUpdated.addListener((_id, change, tab) => {
  if (tab.active && change.url) void reload(false);
});
createRoot(document.querySelector("main") ?? document.body).render(<PopupApp />);
void reload(false);
