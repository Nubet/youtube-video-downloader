import { videoId } from "../domain/video";
import { readPage } from "../infrastructure/browser/page";
import { capture } from "../infrastructure/browser/session";
import { receive } from "../infrastructure/youtube/network";
import { decode } from "../messaging/runtime";
import { registry } from "./jobs";

const jobs = registry(capture());
browser.runtime.onMessage.addListener((raw: unknown, sender) => {
  if (sender.id !== browser.runtime.id) return;
  const tab = sender.tab?.id;
  if (tab === undefined && !sender.url?.startsWith(browser.runtime.getURL(""))) return;
  return route(raw, tab, sender.url);
});
async function route(raw: unknown, tab: number | undefined, url: string | undefined) {
  if (decode(raw, "status") === null) return jobs.list(tab);
  const cancel = decode(raw, "cancel");
  if (cancel) {
    jobs.cancel(cancel, tab);
    return null;
  }
  const show = decode(raw, "show");
  if (show) {
    const id = jobs.find(show, tab).job.downloadId;
    if (id !== undefined) await browser.downloads.show(id);
    return null;
  }
  if (tab === undefined) throw Error("Brak karty");
  if (decode(raw, "page") === null) return readPage(tab);
  const playlist = decode(raw, "playlist");
  if (playlist) return receive(playlist, {}, (result) => result.text());
  const start = decode(raw, "start");
  if (start && videoId((await browser.tabs.get(tab)).url ?? url ?? "") === start.id)
    return jobs.start(start, start.movie, tab);
  const chunk = decode(raw, "chunk");
  if (chunk) {
    const file = jobs.find(chunk.jobId, tab).file;
    if (!file) throw Error("Plik niedostępny");
    return {
      size: file.size,
      data: await file.slice(chunk.offset, chunk.offset + 2 ** 20).arrayBuffer(),
    };
  }
  const written = decode(raw, "written");
  if (written) {
    jobs.find(written.jobId, tab).finish?.(written.error);
    return null;
  }
  throw Error("Nieaktualne żądanie");
}
