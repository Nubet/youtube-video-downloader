import type { MediaFormat } from "../../../domain/video";
import type { Session } from "../../../messaging/worker";
import { type Bytes, encode, varint } from "./wire";
export function track(format: MediaFormat, session: Session) {
  const candidates = session.formats.filter((item) => item.itag === format.itag);
  const negotiated =
    candidates.find((item) => item.xtags === format.xtags) ??
    candidates.find((item) => !item.xtags) ??
    (!format.xtags && candidates.length === 1 ? candidates[0] : undefined);
  const { itag, lastModified, xtags } = negotiated ?? format;
  return {
    itag,
    id: encode([1, itag], [2, Number(lastModified)], [3, xtags]),
    start: 0,
    duration: 0,
    total: 0,
    first: -1,
    last: -1,
    init: false,
    gaps: 0,
    bytes: 0,
  };
}
export type Track = ReturnType<typeof track>;
export type State = {
  contexts: Map<number, { value: Bytes; active: boolean }>;
  cues: Map<string, number>;
  cookie?: Bytes;
  url: string;
};
export function request(session: Session, tracks: Track[], state: State) {
  const position = Math.min(...tracks.map((track) => track.duration));
  const version = new URL(session.url).searchParams.get("cver") || "2.20260529.01.00";
  const client = session.client ?? encode([16, 1], [17, version], [18, "Windows"], [19, "10.0"]);
  const active: [number, Bytes][] = [],
    inactive: number[] = [];
  for (const [key, context] of state.contexts) {
    if (context.active) active.push([5, encode([1, key], [2, context.value])]);
    else inactive.push(...varint(key));
  }
  const streamer = encode([1, client], [2, session.token], [3, state.cookie], ...active, [
    6,
    Uint8Array.from(inactive),
  ]);
  const selected: [number, Bytes][] = [],
    ranges: [number, Bytes][] = [],
    preferred: [number, Bytes][] = [],
    cues: [number, Bytes][] = [];
  for (const [index, item] of tracks.entries()) {
    if (item.init || item.last >= 0) selected.push([2, item.id]);
    if (item.last >= 0)
      ranges.push([
        3,
        encode(
          [1, item.id],
          [2, item.start],
          [3, item.duration],
          [4, item.first],
          [5, item.last],
          [6, encode([1, item.start], [2, item.duration], [3, 1000])],
        ),
      ]);
    preferred.push([index === 0 ? 16 : 17, item.id]);
  }
  for (const key of state.cues.keys()) cues.push([24, encode([7, key], [8, 11])]);
  return encode(
    [1, encode([28, position], [40, tracks.length === 1 ? 1 : 0])],
    ...selected.reverse(),
    ...ranges,
    [5, session.config],
    ...preferred,
    [19, streamer],
    ...cues,
  );
}
