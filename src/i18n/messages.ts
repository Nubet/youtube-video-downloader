import type english from "../../public/_locales/en/messages.json";

export type MessageKey = keyof typeof english;

export function t(key: MessageKey, substitutions?: string | string[]): string {
  return browser.i18n.getMessage(key, substitutions);
}

export function localizeDocument() {
  document.documentElement.lang = browser.i18n.getUILanguage();
}
