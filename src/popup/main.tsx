import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { send } from "../messaging/runtime";
import { Preferences } from "../options/Preferences";
import { ProgressApp } from "../progress/ProgressApp";
import { downloadControls } from "../ui/download-controls";
import { installTheme } from "../ui/theme";
import PopupHeader, { type PopupView } from "./PopupHeader";
import { getSnapshot, reload, subscribe } from "./store";

installTheme();

function PopupApp() {
  const [view, setView] = useState<PopupView>("video");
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
              key={current.movie.id}
              ref={(node) => {
                if (node && !node.childElementCount)
                  node.append(
                    downloadControls(current.movie, async (choice) => {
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
              Nie udało się pobrać formatów. Odśwież kartę YouTube i spróbuj ponownie.
            </p>
            <button className="text-button" type="button" onClick={() => void reload()}>
              Ponów
            </button>
          </div>
        ) : (
          <p className="empty-state" role="status">
            {current.status === "loading"
              ? "Wczytywanie filmu…"
              : "Otwórz film w YouTube, aby wybrać format."}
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
