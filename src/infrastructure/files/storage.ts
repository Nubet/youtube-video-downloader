export function checkWrite(actual: number, expected: number) {
  if (actual !== expected) throw Error("OPFS: niepełny zapis");
}
export async function cleanJob(jobId: string) {
  if (!/^[a-f0-9-]{36}$/.test(jobId)) throw Error("Nieznane zadanie");
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(`job-${jobId}`, { recursive: true });
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "NotFoundError")) throw error;
  }
}
export async function openJob(jobId: string, create = false) {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(`job-${jobId}`, { create });
}
