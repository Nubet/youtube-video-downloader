import type * as LibAV from "@libav.js/types";
import { z } from "zod";
import type { MediaProcessor } from "../../application/ports/media-processor";
import release from "./libav-release.json";

export type MediaEngine = Pick<
  LibAV.LibAV,
  | "mkreadaheadfile"
  | "unlinkreadaheadfile"
  | "mkwriterdev"
  | "unlink"
  | "ffmpeg"
  | "onwrite"
  | "terminate"
>;

const basename = `libav-${release.version}-${release.variant}`;
const wrapper = z.object({
  default: z.custom<LibAV.LibAVWrapper>(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "LibAV" in value &&
      typeof value.LibAV === "function",
  ),
});

async function loadEngine(): Promise<MediaEngine> {
  const base = new URL("/vendor/libav/", location.href).href;
  const module: unknown = await import(/* webpackIgnore: true */ `${base}${basename}.mjs`);
  const { default: runtime } = wrapper.parse(module);
  return runtime.LibAV({
    noworker: true,
    nothreads: true,
    base,
    toImport: `${base}${basename}.wasm.mjs`,
    wasmurl: `${base}${basename}.wasm.wasm`,
  });
}

export function createMediaProcessor(load: () => Promise<MediaEngine>): MediaProcessor {
  return async ({ inputs, output, operation, progress }) => {
    const lib = await load();
    const inputNames: string[] = [];
    const name = operation.kind === "mux" ? `result.${operation.container}` : "result.mp3";
    let failure: unknown;
    let writerCreated = false;
    try {
      lib.onwrite = (path, offset, data) => {
        if (path !== name) throw Error(`Unexpected media output ${path}`);
        try {
          output.write(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), offset);
          progress();
        } catch (error) {
          failure = error;
          throw error;
        }
      };
      for (const [index, blob] of inputs.entries()) {
        const path = `input-${index}`;
        await lib.mkreadaheadfile(path, blob);
        inputNames.push(path);
      }
      await lib.mkwriterdev(name);
      writerCreated = true;
      const args = ["-analyzeduration", "10M", ...inputNames.flatMap((path) => ["-i", path])];
      if (operation.kind === "encode-mp3")
        args.push("-c:a", "libmp3lame", "-b:a", `${operation.bitrate}k`, "-map", "0:a:0");
      else args.push("-c", "copy", "-map", "0:v:0", "-map", "1:a:0");
      const code = await lib.ffmpeg([...args, "-y", name]);
      if (failure) throw failure;
      if (code !== 0) throw Error(`FFmpeg failed with exit code ${code}`);
    } finally {
      const cleanup = await Promise.allSettled([
        ...inputNames.map((path) => lib.unlinkreadaheadfile(path)),
        ...(writerCreated ? [lib.unlink(name)] : []),
      ]);
      lib.terminate();
      for (const result of cleanup)
        if (result.status === "rejected") console.warn("LibAV cleanup failed", result.reason);
    }
  };
}

export const processMedia = createMediaProcessor(loadEngine);
