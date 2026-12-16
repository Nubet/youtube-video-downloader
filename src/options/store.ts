import type { ExtensionSettings } from "../domain/settings";
import { localizeDocument, setLanguage } from "../i18n/messages";
import { preferences, save } from "../infrastructure/browser/settings";

let current: ExtensionSettings | null | undefined;
const listeners = new Set<() => void>();
function publish(value: typeof current) {
  if (value) {
    setLanguage(value.language);
    localizeDocument();
    document.documentElement.dataset.theme = value.theme;
  }
  current = value;
  for (const listener of listeners) listener();
}
let revision = 0;
export function load() {
  const token = ++revision;
  preferences().then(
    (value) => {
      if (token === revision) publish(value);
    },
    () => {
      if (token === revision) publish(null);
    },
  );
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    browser.storage.sync.onChanged.addListener(load);
    load();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) browser.storage.sync.onChanged.removeListener(load);
  };
}
export const getSnapshot = () => current;
type SaveStatus = "autosave" | "savingSettings" | "saved" | "saveFailed";
let status: SaveStatus = "autosave";
export const getSaveStatus = () => status;
function report(next: SaveStatus) {
  status = next;
  for (const listener of listeners) listener();
}
let writes = Promise.resolve();
let pending = 0;
let failed = false;
export function savePatch(patch: Partial<ExtensionSettings>) {
  if (!pending) failed = false;
  pending++;
  report("savingSettings");
  writes = writes.then(async () => {
    try {
      await save(patch);
    } catch (error) {
      failed = true;
      console.warn("Could not save preferences", error);
    } finally {
      if (!--pending) {
        load();
        report(failed ? "saveFailed" : "saved");
      }
    }
  });
  return writes;
}
