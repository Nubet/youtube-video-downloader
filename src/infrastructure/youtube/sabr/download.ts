import type { MediaFormat } from "../../../domain/video";
import type { Session } from "../../../messaging/worker";
import { delay, receive, TransportError } from "../network";
import { request, type State, track } from "./request";
import { receiver, SessionError } from "./response";
import type { Bytes } from "./wire";
export async function downloadSabr(
  session: Session,
  formats: MediaFormat[],
  duration: number,
  write: (itag: number, data: Bytes) => void,
) {
  const tracks = formats.map((format) => track(format, session));
  const state: State = { url: session.url, contexts: new Map(), cues: new Map() };
  if (session.cookie) state.cookie = session.cookie;
  for (const { key, value } of session.contexts ?? [])
    state.contexts.set(key, { value, active: true });
  const accept = receiver(tracks, state, write);
  let previous = -1,
    stalled = 0,
    rejected = false;
  for (let iteration = 1; iteration <= Math.max(5000, Math.ceil(duration * 2)); iteration++) {
    if (
      tracks.every((item) => item.total && item.duration >= item.total && item.bytes && !item.gaps)
    )
      return;
    const expires = Number(new URL(state.url).searchParams.get("expire"));
    if (expires && expires < Date.now() / 1000) throw new SessionError("Sesja SABR wygasła");
    const endpoint = new URL(state.url);
    const rn = Number(endpoint.searchParams.get("rn")) || 0;
    endpoint.searchParams.set("rn", String(rn + iteration));
    const url = endpoint.href;
    const payload = await receive(
      url,
      {
        method: "POST",
        body: request(session, tracks, state),
        headers: { "content-type": "application/x-protobuf", accept: "application/vnd.yt-ump" },
      },
      async (response) => {
        if (
          response.status !== 200 ||
          /html|json|text\/plain/i.test(response.headers.get("content-type") ?? "")
        )
          throw new TransportError("Serwer odrzucił sesję SABR");
        return new Uint8Array(await response.arrayBuffer());
      },
    );
    const { backoff, protection } = accept(payload);
    rejected ||= protection === 3;
    const bytes = tracks.reduce((sum, item) => sum + item.bytes, 0);
    if (bytes !== previous) {
      previous = bytes;
      stalled = 0;
      continue;
    }
    if (++stalled >= 3) {
      if (
        rejected ||
        tracks.some(
          (item) =>
            !item.bytes ||
            item.gaps ||
            !(item.total || duration) ||
            item.duration < (item.total || duration * 1000),
        )
      )
        throw new SessionError(
          `Niepełny strumień SABR: ${tracks.map((item) => `${item.itag} (${item.duration}/${item.total || duration * 1000} ms, seq ${item.last})`).join(", ")}. Włącz ponownie odtwarzanie filmu.`,
        );
      return;
    }
    const active = state.cues.size || [...state.contexts.values()].some((entry) => entry.active);
    if (backoff) await delay(Math.min(backoff, active ? 60000 : 8000));
  }
  throw Error("SABR: przekroczono limit żądań");
}
