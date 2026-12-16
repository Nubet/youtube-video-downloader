import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { choices } from "../domain/downloads";
import { preference, preferredKey } from "../domain/selection";
import { defaults } from "../domain/settings";
import { type VideoMetadata, videoId } from "../domain/video";
import { setLanguage, t, uiLanguage } from "../i18n/messages";
import { preferences } from "../infrastructure/browser/settings";
import { inspect } from "../infrastructure/youtube/player";
import { decode, send } from "../messaging/runtime";
import { ProgressApp } from "../progress/ProgressApp";
import { downloadControls } from "../ui/download-controls";
import { theme } from "../ui/theme";
import { pageStyles } from "./page-styles";
import { begin } from "./save";

function mount() {
  const host = document.createElement("div");
  host.id = "youtube-video-downloader-menu";
  host.dataset.extensionRoot = "youtube-video-downloader-menu";
  host.style.marginInlineStart = "8px";
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = theme + pageStyles;
  const button = document.createElement("button"),
    menu = document.createElement("section"),
    panel = document.createElement("aside");
  button.type = "button";
  button.className = "trigger";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-expanded", "false");
  let title = t("download");
  button.title = t("downloadVideo");
  host.lang = uiLanguage();
  button.setAttribute("aria-label", title);
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(icon.namespaceURI, "path");
  path.setAttribute("d", "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4");
  icon.append(path);
  const label = document.createElement("span");
  label.textContent = title;
  button.append(icon, label);
  menu.popover = "auto";
  menu.setAttribute("role", "dialog");
  menu.setAttribute("aria-label", title);
  const arrow = document.createElement("button");
  arrow.hidden = true;
  arrow.type = "button";
  arrow.className = "more";
  arrow.textContent = "▾";
  arrow.setAttribute("aria-haspopup", "dialog");
  shadow.append(style, button, arrow, menu);
  const overlay = document.createElement("div");
  overlay.id = "youtube-video-downloader-progress";
  overlay.attachShadow({ mode: "closed" }).append(style.cloneNode(true), panel);
  panel.popover = "manual";
  // A manual popover stays above YouTube's stacking contexts without taking focus.
  function syncPanel() {
    const visible = panel.isConnected && panel.childElementCount > 0;
    if (visible && !panel.matches(":popover-open")) panel.showPopover();
    if (!visible && panel.matches(":popover-open")) panel.hidePopover();
  }
  const panelObserver = new MutationObserver(syncPanel);
  panelObserver.observe(panel, { childList: true });
  function expanded(value: boolean) {
    (arrow.hidden ? button : arrow).setAttribute("aria-expanded", String(value));
  }
  function configure() {
    const { format, quality, bitrate } = preference(settings);
    const detail =
      format === "mp3" ? `${bitrate} kb/s` : quality === "best" ? t("best") : `${quality}p`;
    const quick = settings.quick;
    arrow.hidden = !quick;
    arrow.title = t("chooseFormat");
    arrow.setAttribute("aria-label", arrow.title);
    button.title = quick
      ? t("quickTip", `${format.toUpperCase()} · ${detail}`)
      : t("downloadVideo");
    button.setAttribute("aria-label", quick ? button.title : title);
    button.setAttribute("aria-haspopup", quick ? "false" : "dialog");
    button.removeAttribute("aria-expanded");
    expanded(menu.matches(":popover-open"));
    host.toggleAttribute("compact", settings.compact);
    host.toggleAttribute("split", quick);
    overlay.lang = host.lang;
    panel.setAttribute("aria-label", t("downloads"));
    root.render(
      settings.showProgress
        ? createElement(ProgressApp, { pageOnly: true, autoHide: settings.autoHide })
        : null,
    );
  }
  function close() {
    if (menu.matches(":popover-open")) menu.hidePopover();
    expanded(false);
  }
  function position() {
    if (!menu.matches(":popover-open")) return;
    const rect = button.getBoundingClientRect();
    menu.style.left =
      Math.max(12, Math.min(rect.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 12)) +
      "px";
    const top =
      rect.bottom + 8 + menu.offsetHeight <= innerHeight - 12
        ? rect.bottom + 8
        : Math.max(12, rect.top - menu.offsetHeight - 8);
    menu.style.top = `${top}px`;
  }
  const root = createRoot(panel);

  let current = videoId(location.href),
    pending: Promise<VideoMetadata> | undefined,
    settings = defaults;
  let generation = 0,
    expires = 0;
  const events = new AbortController();
  function sync() {
    host.toggleAttribute(
      "dark",
      settings.theme === "auto"
        ? document.documentElement.hasAttribute("dark")
        : settings.theme === "dark",
    );
    overlay.toggleAttribute("dark", host.hasAttribute("dark"));
    if (document.body && overlay.parentElement !== document.body) {
      document.body.append(overlay);
      syncPanel();
    }
    host.toggleAttribute("short", location.pathname.startsWith("/shorts/"));
    const id = videoId(location.href);
    if (current !== id) {
      current = id;
      pending = undefined;
      generation++;
      close();
      menu.replaceChildren();
    }
    if (!id) {
      host.remove();
      return;
    }
    const shorts = location.pathname.startsWith("/shorts/");
    const visible = settings.placement !== "hidden" && (!shorts || settings.shorts);
    button.hidden = !visible;
    arrow.hidden = !visible || !settings.quick;
    if (!visible) {
      if (menu.matches(":popover-open")) close();
      host.setAttribute("detached", "");
      if (document.body && host.parentElement !== document.body) document.body.append(host);
      return;
    }
    host.removeAttribute("detached");
    const subscribe =
      shorts || settings.placement === "actions"
        ? null
        : document.querySelector(
            "ytd-watch-metadata #subscribe-button, ytd-watch-metadata ytd-subscribe-button-renderer, ytm-slim-owner-renderer ytm-subscribe-button-renderer",
          );
    if (subscribe?.parentElement) {
      if (subscribe.nextElementSibling !== host) subscribe.after(host);
      host.removeAttribute("floating");
    } else {
      const actions = shorts
        ? document.querySelector("ytd-reel-video-renderer[is-active] #actions")
        : document.querySelector("ytd-watch-metadata #top-level-buttons-computed");
      const parent = actions ?? document.body;
      if (parent && host.parentElement !== parent) parent.append(host);
      host.toggleAttribute("floating", !actions);
    }
  }
  async function analyze() {
    sync();
    const id = current;
    if (!id) throw Error("Otwórz film YouTube");
    if (!pending || Date.now() > expires) {
      expires = Date.now() + 300000;
      const token = generation;
      pending = send("page", null)
        .then((page) => {
          if (token !== generation) throw Error("Zmieniono film");

          return inspect(id, page, (url) => send("playlist", url));
        })
        .then((movie) => {
          if (token !== generation || videoId(location.href) !== id) throw Error("Zmieniono film");
          if (!choices(movie).size) throw Error("Brak kompatybilnych ścieżek");
          return movie;
        })
        .catch((error) => {
          if (token === generation) pending = undefined;
          throw error;
        });
    }
    return pending;
  }
  async function open(failed = false) {
    const heading = document.createElement("header"),
      name = document.createElement("strong"),
      dismiss = document.createElement("button"),
      body = document.createElement("div");
    name.textContent = title;
    dismiss.textContent = "×";
    dismiss.className = "icon-button";
    dismiss.setAttribute("aria-label", t("close"));
    dismiss.onclick = () => {
      close();
      (arrow.hidden ? button : arrow).focus();
    };
    heading.append(name, dismiss);
    menu.replaceChildren(heading, body);
    body.setAttribute("role", "status");
    body.textContent = t("loadingFormats");
    if (!menu.matches(":popover-open")) menu.showPopover();
    expanded(true);
    dismiss.focus({ preventScroll: true });
    position();
    try {
      const movie = await analyze();
      if (!body.isConnected) return;
      body.removeAttribute("role");
      body.replaceChildren(
        downloadControls(movie, settings, async (key) => {
          if (current !== movie.id) throw Error("Zmieniono film");
          await begin(movie, key, settings);
          close();
        }),
      );
      if (failed) {
        const warning = document.createElement("p");
        warning.className = "error-message";
        warning.setAttribute("role", "alert");
        warning.textContent = t("startFailed");
        body.prepend(warning);
      }
    } catch {
      const retry = document.createElement("button");
      retry.className = "text-button";
      retry.textContent = t("retry");
      retry.onclick = () => void open();
      body.setAttribute("role", "alert");
      body.replaceChildren(t("formatsFailed"), " ", retry);
    }
    position();
  }
  const toggle = () => (menu.matches(":popover-open") ? close() : void open());
  arrow.onclick = toggle;
  button.onclick = async () => {
    if (!settings.quick) return toggle();
    close();
    button.disabled = true;
    const token = generation;
    try {
      const movie = await analyze();
      if (token !== generation || movie.id !== current) return;
      const key = preferredKey(movie, settings);
      if (!key) return void open();
      await begin(movie, key, settings);
    } catch (error) {
      if (token === generation && !(error instanceof DOMException && error.name === "AbortError"))
        void open(true);
    } finally {
      button.disabled = false;
    }
  };
  menu.addEventListener("toggle", () => expanded(menu.matches(":popover-open")));
  window.addEventListener("resize", position, { signal: events.signal });
  window.addEventListener("scroll", position, { signal: events.signal, passive: true });
  const listener = (raw: unknown, sender: browser.runtime.MessageSender) => {
    if (sender.id !== browser.runtime.id) return;
    const inspectRequest = decode(raw, "inspect");
    if (inspectRequest !== undefined) {
      if (inspectRequest) {
        generation++;
        pending = undefined;
        close();
      }
      return analyze();
    }
    const pick = decode(raw, "pick");
    if (pick)
      return analyze().then((movie) => {
        if (movie.id !== pick.id) throw Error("Zmieniono film");
        return begin(movie, pick.choice, settings, false, "popup");
      });
  };
  browser.runtime.onMessage.addListener(listener);
  document.addEventListener("yt-navigate-finish", sync, { signal: events.signal });
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["dark", "is-active"],
  });
  window.addEventListener("popstate", sync, { signal: events.signal });
  sync();
  function cleanup() {
    generation++;
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    close();
    browser.runtime.onMessage.removeListener(listener);
    browser.storage.sync.onChanged.removeListener(changed);
    panelObserver.disconnect();
    root.unmount();
    overlay.remove();
    host.remove();
  }
  let revision = 0;
  function changed() {
    const token = ++revision;
    preferences()
      .then((value) => {
        if (token === revision && !events.signal.aborted) {
          const translated = settings.language !== value.language;
          settings = value;
          if (translated) {
            setLanguage(value.language);
            host.lang = uiLanguage();
            title = t("download");
            label.textContent = title;
            button.title = t("downloadVideo");
            button.setAttribute("aria-label", title);
            menu.setAttribute("aria-label", title);
            if (menu.matches(":popover-open")) void open();
          }
          configure();
          sync();
        }
      })
      .catch(console.warn);
  }
  configure();
  changed();
  browser.storage.sync.onChanged.addListener(changed);
  return cleanup;
}
export default function main() {
  const controller = new AbortController();
  const { signal } = controller;
  let cleanup: (() => void) | undefined;
  function start() {
    if (!cleanup) cleanup = mount();
  }
  function stop() {
    cleanup?.();
    cleanup = undefined;
  }
  if (document.documentElement) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true, signal });
  window.addEventListener("pagehide", stop, { signal });
  window.addEventListener("pageshow", start, { signal });
  return () => {
    controller.abort();
    stop();
  };
}
