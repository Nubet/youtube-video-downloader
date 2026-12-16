export type MediaOperation =
  { kind: "mux"; container: "mp4" | "mkv" } | { kind: "encode-mp3"; bitrate: 128 | 256 };
