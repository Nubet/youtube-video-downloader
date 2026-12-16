import { mediaUrl } from "../../domain/video";
export function variants(master: string, base: string) {
  const urls = new Map<number, string>();
  let stream = false;
  for (const line of master.split(/\r?\n/)) {
    const path =
      line.startsWith("#EXT-X-MEDIA:") && line.includes("TYPE=AUDIO")
        ? line.match(/URI="([^"]+)"/)?.[1]
        : stream
          ? line.trim()
          : undefined;
    stream = line.startsWith("#EXT-X-STREAM-INF:");
    if (!path) continue;
    const tag = Number(
      decodeURIComponent(path.match(/sgo(?:vp|ap)\/([^/]+)/)?.[1] ?? path).match(
        /itag[=/](\d+)/,
      )?.[1],
    );
    if (tag && (!urls.has(tag) || line.includes("DEFAULT=YES")))
      urls.set(tag, mediaUrl.parse(new URL(path, base).href));
  }
  return urls;
}
export function segments(text: string, base: string) {
  if (!text.startsWith("#EXTM3U") || /#EXT-X-(KEY:(?!METHOD=NONE)|BYTERANGE)/.test(text))
    throw Error("Nieobsługiwany manifest HLS");
  const paths = text
    .split(/\r?\n/)
    .flatMap((line) =>
      line.startsWith("#EXT-X-MAP:")
        ? [line.match(/URI="([^"]+)"/)?.[1]]
        : line.startsWith("#")
          ? []
          : [line.trim()],
    )
    .filter(Boolean);
  if (!paths.length) throw Error("Pusta lista HLS");
  return paths.map((path) => mediaUrl.parse(new URL(String(path), base).href));
}
