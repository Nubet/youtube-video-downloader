import english from "../../public/_locales/en/messages.json";
import polish from "../../public/_locales/pl/messages.json";
import type { ExtensionSettings } from "../domain/settings";

export type MessageKey = keyof typeof english;

let language: ExtensionSettings["language"] = "auto";
export function setLanguage(value: ExtensionSettings["language"]) {
  language = value;
}
export function t(key: MessageKey, substitutions?: string | string[]): string {
  if (language === "auto") return browser.i18n.getMessage(key, substitutions);
  const catalog = language === "pl" ? polish : english;
  return catalog[key].message.replace(/\$FORMAT\$|\$1/, () =>
    typeof substitutions === "string" ? substitutions : (substitutions?.[0] ?? ""),
  );
}

export function resolveLanguage(language: string): "pl" | "en" {
  return /^pl(?:-|$)/i.test(language) ? "pl" : "en";
}

export function uiLanguage() {
  return language === "auto" ? resolveLanguage(browser.i18n.getUILanguage()) : language;
}

export function localizeDocument() {
  document.documentElement.lang = uiLanguage();
}
