import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { unzipSync } from "fflate";
import { release } from "./release.mjs";

async function hash(path) {
  const digest = createHash("sha256");
  for await (const chunk of createReadStream(path)) digest.update(chunk);
  return digest.digest("hex");
}

export async function prepareSources(root, { archivePath, fetchArchive = fetch } = {}) {
  const cache = join(root, ".cache/libav");
  const archive = resolve(archivePath ?? join(cache, release.archive));
  await mkdir(cache, { recursive: true });
  let available = false;
  try {
    available = (await hash(archive)) === release.sha256;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (!available) {
    assert(!archivePath, "LIBAV_ARCHIVE has an unexpected SHA-256");
    console.log(`Downloading official LibAV ${release.version} (cached for subsequent builds)`);
    const response = await fetchArchive(release.url, { signal: AbortSignal.timeout(600000) });
    assert(response.ok && response.body, `LibAV download failed: HTTP ${response.status}`);
    const partial = `${archive}.partial`;
    try {
      await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
      assert.equal(await hash(partial), release.sha256, "LibAV archive SHA-256 mismatch");
      await rename(partial, archive);
    } finally {
      await rm(partial, { force: true });
    }
  }

  // The published archive contains the corresponding source tarballs, including libav.js itself.
  const entries = unzipSync(new Uint8Array(await readFile(archive)), {
    filter: ({ name }) => /(?:^|\/)sources\//.test(name),
  });
  const sources = join(cache, "sources");
  await mkdir(sources, { recursive: true });
  let sourceCount = 0;
  for (const [name, data] of Object.entries(entries)) {
    const index = name.indexOf("sources/");
    if (index < 0 || name.endsWith("/")) continue;
    const relative = name.slice(index + "sources/".length);
    assert(!relative.split("/").includes(".."), "Unexpected LibAV source path");
    const path = join(sources, relative);
    await mkdir(resolve(path, ".."), { recursive: true });
    await writeFile(path, data);
    sourceCount++;
  }
  assert(sourceCount, "Official release must include corresponding sources");
  console.log(`LibAV ${release.version}: verified corresponding sources in .cache/libav/sources`);
  return sources;
}
