import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { localizeDocument, t } from "../i18n/messages";
import { installTheme } from "../ui/theme";
import { Preferences } from "./Preferences";
import { getSnapshot, subscribe } from "./store";

installTheme();
localizeDocument();
document.body.className = "options";
function Options() {
  useSyncExternalStore(subscribe, getSnapshot);
  return (
    <div className="popup">
      <header className="popup-header">
        <h1>{t("downloadSettings")}</h1>
      </header>
      <Preferences />
    </div>
  );
}
createRoot(document.querySelector("main") ?? document.body).render(<Options />);
