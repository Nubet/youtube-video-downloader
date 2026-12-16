import { defaults, type ExtensionSettings, settings } from "../../domain/settings";
export async function preferences() {
  return settings.parse(await browser.storage.sync.get(defaults));
}
export function save(patch: Partial<ExtensionSettings>) {
  return browser.storage.sync.set(settings.partial().parse(patch));
}
