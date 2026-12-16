import { createRoot } from "react-dom/client";
import { localizeDocument, t } from "../i18n/messages";
import { installTheme } from "../ui/theme";
import { Preferences } from "./Preferences";

installTheme();
localizeDocument();
document.body.className = "options";
createRoot(document.querySelector("main") ?? document.body).render(
  <div className="popup">
    <header className="popup-header">
      <h1>{t("downloadSettings")}</h1>
    </header>
    <Preferences />
  </div>,
);
