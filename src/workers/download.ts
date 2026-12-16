import { openJob } from "../infrastructure/files/storage";
import { processMedia } from "../infrastructure/media/libav";
import { type Sink, sink } from "../infrastructure/media/sink";
import { stream } from "../infrastructure/media/streams";
import { TransportError } from "../infrastructure/youtube/network";
import { downloadSabr } from "../infrastructure/youtube/sabr/download";
import { SessionError } from "../infrastructure/youtube/sabr/response";
import { type Work, type WorkerEvent, work } from "../messaging/worker";

function publish(event: WorkerEvent) {
  postMessage(event, event.type === "ready" && event.buffer ? [event.buffer] : []);
}
async function run({ plan, jobId, duration, session }: Work) {
  if (plan.kind === "direct") throw Error("Nieprawidłowa ścieżka workera");
  const formats = plan.video ? [plan.audio, plan.video] : [plan.audio];
  const total = formats.reduce((sum, item) => sum + item.size, 0);
  let directory: FileSystemDirectoryHandle | undefined;
  try {
    directory = await openJob(jobId, true);
    const probe = await sink(directory, "probe");
    probe.close();
  } catch (error) {
    if (error instanceof DOMException && error.name === "QuotaExceededError") throw error;
    console.warn("OPFS niedostępny", error);
    directory = undefined;
  }
  if (directory) {
    const { quota, usage } = await navigator.storage.estimate();
    if (quota && total && quota - (usage ?? 0) < 2 * total + 256 * 1024 ** 2)
      throw new DOMException("Za mało miejsca w OPFS", "QuotaExceededError");
  }
  const inputs = new Map<number, Sink>();
  let output: Sink | undefined;
  let last = -1;
  function report(phase: "downloading" | "processing", bytes: number) {
    const percent =
      phase === "downloading"
        ? Math.min(89, Math.floor((bytes * 90) / (total || Infinity)))
        : Math.min(99, 90 + Math.floor((bytes * 10) / (total || Infinity)));
    if (percent !== last) {
      last = percent;
      publish({ type: "progress", jobId, phase, percent });
    }
  }
  const update = () =>
    report(
      "downloading",
      [...inputs.values()].reduce((sum, item) => sum + item.size, 0),
    );
  try {
    for (const format of formats)
      inputs.set(format.itag, await sink(directory, String(format.itag)));
    const target = (tag: number) => {
      const item = inputs.get(tag);
      if (!item) throw Error("Nieznana ścieżka");
      return item;
    };
    async function sabr() {
      if (!session) throw new SessionError("Włącz odtwarzanie filmu i ponów pobieranie");
      for (const item of inputs.values()) item.reset();
      await downloadSabr(session, formats, duration, (tag, data) => {
        target(tag).write(data);
        update();
      });
    }
    async function streams(hls: boolean) {
      for (const item of inputs.values()) item.reset();
      update();
      const results = await Promise.allSettled(
        formats.map((format) => stream(format, hls, target(format.itag), update)),
      );
      const failed = results.find((result) => result.status === "rejected");
      if (failed) throw failed.reason;
    }
    update();
    if (plan.kind === "sabr") {
      try {
        await sabr();
      } catch (error) {
        if (
          !(error instanceof SessionError || error instanceof TransportError) ||
          !formats.every((format) => format.url && format.size)
        )
          throw error;
        await streams(false);
      }
    } else {
      try {
        await streams(plan.kind === "hls");
      } catch (error) {
        if (!session || (error instanceof DOMException && error.name === "QuotaExceededError"))
          throw error;
        await sabr();
      }
    }
    const blobs = await Promise.all([...inputs.values()].reverse().map((input) => input.finish()));
    report("processing", 0);
    output = await sink(directory, "result");
    await processMedia({
      inputs: blobs,
      output,
      operation:
        plan.output === "mp3"
          ? { kind: "encode-mp3", bitrate: plan.bitrate }
          : { kind: "mux", container: plan.output },
      progress: () => report("processing", output?.size ?? 0),
    });
    const result = await output.finish();
    publish({ type: "ready", jobId, buffer: directory ? undefined : await result.arrayBuffer() });
  } finally {
    for (const input of inputs.values()) input.close();
    output?.close();
  }
}
self.addEventListener("message", (event: MessageEvent<unknown>) => {
  const input = work.parse(event.data);
  run(input).catch((error) =>
    publish({ type: "error", jobId: input.jobId, message: String(error) }),
  );
});
