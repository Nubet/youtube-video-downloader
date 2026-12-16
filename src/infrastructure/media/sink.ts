import { checkWrite } from "../files/storage";

interface SinkDirectory {
  getFileHandle(
    name: string,
    options: { create: true },
  ): Promise<{
    getFile(): Promise<Blob>;
    createSyncAccessHandle(): Promise<{
      write(data: Uint8Array, options: { at: number }): number;
      truncate(size: number): void;
      flush(): void;
      close(): void;
    }>;
  }>;
}
export async function sink(directory: SinkDirectory | undefined, name: string) {
  const file = await directory?.getFileHandle(name, { create: true });
  let handle = await file?.createSyncAccessHandle();
  let memory = new Uint8Array(0),
    size = 0;
  function reset() {
    handle?.truncate(0);
    size = 0;
  }
  try {
    reset();
  } catch (error) {
    handle?.close();
    throw error;
  }
  function write(data: Uint8Array, at = size) {
    const end = at + data.length;
    if (handle) checkWrite(handle.write(data, { at }), data.length);
    else {
      if (end > 1800 * 1024 ** 2) throw Error("Brak OPFS: za duży plik");
      if (memory.length < end) {
        const next = new Uint8Array(
          Math.min(1800 * 1024 ** 2, Math.max(end, memory.length * 2, 65536)),
        );
        next.set(memory);
        memory = next;
      }
      memory.set(data, at);
    }
    size = Math.max(size, end);
  }
  function close() {
    handle?.close();
    handle = undefined;
  }
  async function finish() {
    if (!size) throw Error(`Pusty plik ${name}`);
    handle?.flush();
    close();
    const blob = file ? await file.getFile() : new Blob([memory.subarray(0, size)]);
    checkWrite(blob.size, size);
    return blob;
  }
  return {
    reset,
    write,
    finish,
    close,
    get size() {
      return size;
    },
  };
}
export type Sink = Awaited<ReturnType<typeof sink>>;
