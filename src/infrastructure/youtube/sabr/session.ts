import { session } from "../../../messaging/worker";
import { fields } from "./wire";

export function readSession(url: string, bytes: Uint8Array) {
  const body = fields(bytes);
  const streamer = fields(body.bytes(19));
  const token = streamer.bytes(2),
    config = body.bytes(5);
  if (!token?.length || !config?.length) return;
  const formats = [2, 16, 17]
    .flatMap((key) => body.blocks(key))
    .map((block) => {
      const item = fields(block);
      return { itag: item.num(1), lastModified: String(item.num(2)), xtags: item.text(3) };
    });
  const contexts = streamer.blocks(5).map((block) => {
    const entry = fields(block);
    return { key: entry.num(1), value: entry.bytes(2) };
  });
  return session.parse({
    url,
    token,
    config,
    formats,
    client: streamer.bytes(1),
    cookie: streamer.bytes(3),
    contexts,
  });
}
