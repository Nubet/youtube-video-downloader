import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { ExtensionSettings } from "../domain/downloads";
import { preferences, save } from "../infrastructure/browser/settings";
import "../ui/style.css";

function Options({ initial }: { initial: ExtensionSettings }) {
  const [settings, set] = useState(initial);
  const [status, notify] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(settings)
          .then((value) => {
            set(value);
            notify("Zapisano");
          })
          .catch((error) => notify(String(error)));
      }}
    >
      <h1>Ustawienia pobierania</h1>
      <label>
        Podfolder w Pobranych
        <input
          type="text"
          value={settings.dlFolder}
          onChange={(event) => set({ ...settings, dlFolder: event.target.value })}
        />
      </label>
      {(
        [
          ["askSave", "Pytaj o miejsce zapisu"],
          ["autop", "Zezwól na odtwarzanie i przewinięcie w celu odświeżenia sesji"],
        ] as const
      ).map(([key, text]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={settings[key]}
            onChange={(event) => set({ ...settings, [key]: event.target.checked })}
          />{" "}
          {text}
        </label>
      ))}
      <button type="submit">Zapisz</button> <output>{status}</output>
    </form>
  );
}
const root = createRoot(document.querySelector("main") ?? document.body);
preferences()
  .then((value) => root.render(<Options initial={value} />))
  .catch((error) => root.render(String(error)));
