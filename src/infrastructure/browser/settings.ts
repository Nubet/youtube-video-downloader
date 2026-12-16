import { type ExtensionSettings, settings } from "../../domain/downloads";
import { folder } from "../../domain/files";
export async function preferences() {
  const value = settings.parse(await browser.storage.sync.get(settings.parse({})));
  return { ...value, dlFolder: folder(value.dlFolder) };
}
export async function save(value: ExtensionSettings) {
  const clean = { ...value, dlFolder: folder(value.dlFolder) };
  await browser.storage.sync.set(clean);
  return clean;
}
