import { type VideoMetadata, videoId } from "../domain/video";
import { send } from "../messaging/runtime";

type State =
  | { status: "loading" | "unsupported" | "error" }
  | { status: "ready"; movie: VideoMetadata; tab: number };
let state: State = { status: "loading" };
let version = 0;
const listeners = new Set<() => void>();
function publish(next: State) {
  state = next;
  for (const listener of listeners) listener();
}
export async function reload(force = true) {
  const token = ++version;
  publish({ status: "loading" });
  try {
    const [tab] = await browser.tabs.query({ currentWindow: true, active: true });
    if (token !== version) return;
    if (tab?.id === undefined || !videoId(tab.url ?? "")) return publish({ status: "unsupported" });
    const movie = await send("inspect", force ? true : null, tab.id);
    if (token === version) publish({ status: "ready", movie, tab: tab.id });
  } catch {
    if (token === version) publish({ status: "error" });
  }
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getSnapshot = () => state;
