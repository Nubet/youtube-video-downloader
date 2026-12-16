import { mediaUrl } from "../../../domain/video";
import type { State, Track } from "./request";
import { type Bytes, fields, parts, Reader } from "./wire";

export class SessionError extends Error {}
const milliseconds = (units: number, scale: number) =>
  scale ? Math.ceil((units / scale) * 1000) : 0;
type Segment = {
  track: Track;
  init: boolean;
  seq: number;
  start: number;
  duration: number;
  size: number;
  chunks: Bytes[];
  received: number;
};
export function receiver(
  tracks: Track[],
  state: State,
  write: (itag: number, data: Bytes) => void,
) {
  const pending = new Map<number, Segment>();
  return (payload: Bytes) => {
    let backoff = 0,
      protection = 0,
      problem = "",
      media = false;
    for (const { type, data } of parts(payload)) {
      if (type === 21 || type === 22) {
        const reader = new Reader(data),
          key = reader.ump(),
          segment = pending.get(key);
        if (!segment) continue;
        if (type === 21) {
          const chunk = reader.take(reader.remaining);
          segment.chunks.push(chunk);
          segment.received += chunk.length;
          media = true;
          continue;
        }
        pending.delete(key);
        const { track, size, received, seq } = segment;
        if (size && size !== received) continue;
        for (const chunk of segment.chunks) write(track.itag, chunk);
        track.bytes += received;
        if (segment.init) track.init = true;
        else {
          if (track.first < 0) {
            track.first = seq;
            track.start = segment.start;
          }
          track.last = seq;
          track.duration += segment.duration;
        }
        continue;
      }
      if (![20, 35, 42, 43, 44, 46, 57, 58, 59, 69].includes(type)) continue;
      const message = fields(data);
      switch (type) {
        case 42: {
          const tag = fields(message.bytes(2)).num(1);
          const track = tracks.find((item) => item.itag === tag);
          if (track) track.total = milliseconds(message.num(9), message.num(10));
          break;
        }
        case 20: {
          const tag = message.num(3, fields(message.bytes(13)).num(1));
          const track = tracks.find((item) => item.itag === tag);
          if (!track) break;
          const init = Boolean(message.num(8)),
            seq = message.num(9),
            range = fields(message.bytes(15));
          const duration = message.num(12, milliseconds(range.num(2), range.num(3)));
          if (init ? track.init : seq <= track.last) break;
          if (!init && track.last >= 0 && seq > track.last + 1) {
            const gap = seq - track.last - 1;
            track.gaps += gap;
            if (gap > 20 || track.gaps > 50) throw Error("SABR: luka w segmentach");
            track.duration += gap * duration;
            track.last = seq - 1;
          }
          pending.set(message.num(1), {
            track,
            init,
            seq,
            start: message.num(11, milliseconds(range.num(1), range.num(3))),
            duration,
            size: message.num(14),
            received: 0,
            chunks: [],
          });
          break;
        }
        case 35: {
          const cookie = message.bytes(7);
          if (cookie?.length) state.cookie = cookie;
          backoff = message.num(4);
          break;
        }
        case 43:
          state.url = mediaUrl.parse(message.text(1));
          break;
        case 44:
        case 46:
          problem = type === 44 ? "Błąd serwera SABR" : "SABR: odśwież odtwarzacz";
          break;
        case 58:
          protection = message.num(1);
          break;
        case 57: {
          const key = message.num(1),
            value = message.bytes(3);
          if (value?.length && !(message.num(5) === 2 && state.contexts.has(key)))
            state.contexts.set(key, { value, active: Boolean(message.num(4, 1)) });
          break;
        }
        case 59:
          for (const action of [1, 2, 3])
            for (const key of message.packed(action)) {
              const entry = state.contexts.get(key);
              if (action === 3) state.contexts.delete(key);
              else if (entry) entry.active = action === 1;
            }
          break;
        case 69:
          for (const block of message.blocks(1)) {
            const cue = fields(block),
              event = fields(cue.bytes(1)),
              range = fields(cue.bytes(4)),
              id = event.text(6),
              seconds = event.bytes(3);
            if (event.num(2) === 3) state.cues.delete(id);
            else if (id && !state.cues.has(id))
              state.cues.set(
                id,
                seconds?.length === 8 && range.num(3)
                  ? milliseconds(range.num(1), range.num(3)) +
                      new DataView(seconds.buffer, seconds.byteOffset, 8).getFloat64(0, true) * 1000
                  : Infinity,
              );
          }
      }
    }
    const position = Math.min(...tracks.map((item) => item.start + item.duration));
    for (const [key, end] of state.cues) if (position > end) state.cues.delete(key);
    if (!media && (problem || protection === 3))
      throw new SessionError(
        problem ||
          "SABR: YouTube odrzucił sesję (status 3). Sprawdź odtwarzanie filmu i odśwież kartę.",
      );
    return { backoff, protection };
  };
}
