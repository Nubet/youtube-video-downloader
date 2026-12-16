import { createRoot } from "react-dom/client";
import { installTheme } from "../ui/theme";
import { Preferences } from "./Preferences";

installTheme();
document.body.className = "options";
createRoot(document.querySelector("main") ?? document.body).render(
  <div className="popup">
    <header className="popup-header">
      <h1>Ustawienia pobierania</h1>
    </header>
    <Preferences />
  </div>,
);
