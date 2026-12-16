import { type DownloadJob, terminal } from "../domain/downloads";
import { send } from "../messaging/runtime";

let snapshot: DownloadJob[] = [];
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
async function refresh(token: number) {
  try {
    const jobs = await send("status", null);
    if (token !== generation) return;
    snapshot = jobs;
    for (const notify of listeners) notify();
  } catch (error) {
    console.warn(error);
  } finally {
    if (token === generation && listeners.size)
      timer = setTimeout(
        () => refresh(token),
        snapshot.some((item) => !terminal(item)) ? 500 : 2000,
      );
  }
}
export function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) void refresh(++generation);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      generation++;
      clearTimeout(timer);
    }
  };
}
export const getSnapshot = () => snapshot;
