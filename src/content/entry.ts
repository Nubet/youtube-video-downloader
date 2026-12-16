import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { choices } from "../domain/downloads";
import { type VideoMetadata, videoId } from "../domain/video";
import { preferences } from "../infrastructure/browser/settings";
import { inspect } from "../infrastructure/youtube/player";
import { decode, send } from "../messaging/runtime";
import { ProgressApp } from "../progress/ProgressApp";
import { labels, tips } from "./labels";
import { begin } from "./save";

function mount() {
  const host = document.createElement("div");
  host.id = "youtube-video-downloader-menu";
  host.dataset.extensionRoot = "youtube-video-downloader-menu";
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `:host{display:inline-block;flex:none;white-space:nowrap;position:relative;z-index:2020;margin:4px;font:14px system-ui;color:#162636}
 button{border:0;border-radius:20px;padding:10px 16px;font:600 14px system-ui;background:#116858;color:white;cursor:pointer}
 button:hover{background:#08483f}
 section,article{background:white;border:1px solid #ccd7db;border-radius:14px;padding:12px;box-shadow:0 6px 26px #0002;overflow-wrap:anywhere}
 section{position:fixed;width:210px;max-height:48vh;overflow:auto}
 section button{font-size:13px;white-space:normal;display:block;width:100%;margin:3px 0}
 aside{white-space:normal;position:fixed;right:18px;bottom:18px;width:min(320px,90vw);max-height:55vh;overflow:auto}
 article{margin-top:5px}progress{display:block;width:100%;accent-color:#116858}`;
  const button = document.createElement("button"),
    menu = document.createElement("section"),
    panel = document.createElement("aside");
  const lang = document.documentElement.lang.split("-")[0] || "en";
  button.textContent = `↓ ${labels[lang] ?? labels.en}`;
  button.title = tips[lang] ?? "Download this video";
  menu.hidden = true;
  shadow.append(style, button, menu, panel);
  const root = createRoot(panel);
  root.render(createElement(ProgressApp));
  let current = videoId(location.href),
    pending: Promise<VideoMetadata> | undefined,
    ask = false;
  let generation = 0,
    expires = 0;
  const events = new AbortController();
  function sync() {
    const id = videoId(location.href);
    if (current !== id) {
      current = id;
      pending = undefined;
      generation++;
      menu.hidden = true;
      menu.replaceChildren();
    }
    if (!id) {
      host.remove();
      return;
    }
    const anchor = document.querySelector(
      location.pathname.startsWith("/shorts/")
        ? "ytd-reel-video-renderer[is-active] #actions"
        : "ytd-watch-metadata #actions, #top-level-buttons-computed, ytm-slim-video-action-bar-renderer",
    );
    const parent = anchor ?? document.body;
    if (parent && host.parentElement !== parent) parent.append(host);
    host.style.cssText = anchor ? "" : "position:fixed;top:72px;right:24px";
  }
  async function analyze() {
    sync();
    const id = current;
    if (!id) throw Error("Otwórz film YouTube");
    if (!pending || Date.now() > expires) {
      expires = Date.now() + 300000;
      const token = generation;
      pending = Promise.all([send("page", null), preferences()])
        .then(([page, settings]) => {
          if (token !== generation) throw Error("Zmieniono film");
          ask = settings.askSave;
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
  button.addEventListener("click", async (event) => {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    if (menu.hidden) return;
    const bounds = button.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(innerWidth - 248, bounds.right - 236))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight * 0.49 - 30, bounds.bottom + 4))}px`;
    menu.textContent = "Odczyt formatów…";
    const token = generation;
    try {
      const movie = await analyze();
      if (token !== generation) return;
      menu.replaceChildren();
      for (const [key, option] of choices(movie)) {
        const item = document.createElement("button");
        item.textContent = option.label;
        item.addEventListener("click", async (event) => {
          event.stopPropagation();
          try {
            await begin(movie, key, ask);
            menu.hidden = true;
          } catch (error) {
            menu.textContent = String(error);
          }
        });
        menu.append(item);
      }
    } catch (error) {
      if (token === generation) menu.textContent = String(error);
    }
  });
  const listener = (raw: unknown, sender: browser.runtime.MessageSender) => {
    if (sender.id !== browser.runtime.id) return;
    if (decode(raw, "inspect") === null) return analyze();
    const pick = decode(raw, "pick");
    if (pick)
      return analyze().then((movie) => {
        if (movie.id !== pick.id) throw Error("Zmieniono film");
        return begin(movie, pick.choice, false);
      });
  };
  browser.runtime.onMessage.addListener(listener);
  document.addEventListener(
    "click",
    (event) => {
      if (!event.composedPath().includes(host)) menu.hidden = true;
    },
    { signal: events.signal },
  );
  document.addEventListener("yt-navigate-finish", sync, { signal: events.signal });
  const timer = setInterval(sync, 750);
  sync();
  function cleanup() {
    generation++;
    events.abort();
    clearInterval(timer);
    browser.runtime.onMessage.removeListener(listener);
    browser.storage.onChanged.removeListener(changed);
    root.unmount();
    host.remove();
  }
  function changed(_changes: unknown, area: string) {
    if (area === "sync") {
      pending = undefined;
      generation++;
      menu.hidden = true;
    }
  }
  browser.storage.onChanged.addListener(changed);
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
