import type english from "../../public/_locales/en/messages.json";

export type MessageKey = keyof typeof english;

export function t(key: MessageKey, substitutions?: string | string[]): string {
  return browser.i18n.getMessage(key, substitutions);
}

export function resolveLanguage(language: string): "pl" | "en" {
  return /^pl(?:-|$)/i.test(language) ? "pl" : "en";
}

export function uiLanguage() {
  return resolveLanguage(browser.i18n.getUILanguage());
}

export function localizeDocument() {
  document.documentElement.lang = uiLanguage();
}
