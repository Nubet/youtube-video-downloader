import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { zipSync } from "fflate";
import { release } from "./release.mjs";
import { prepareSources } from "./sources.mjs";

export async function packageSources(root, options = {}) {
  await prepareSources(root, { archivePath: options.archivePath });
  const entries = {};
  entries["BUILD.txt"] = new TextEncoder().encode(
    `bash tools/libav/build.sh "$PWD" "" ${release.version} ${release.variant} ${release.emsdk} ${release.emsdkCommit} ${release.sdkNode}\n`,
  );

  for (const name of await readdir(resolve(root, ".cache/libav/sources")))
    entries[`.cache/libav/sources/${name}`] = new Uint8Array(
      await readFile(resolve(root, ".cache/libav/sources", name)),
    );
  for (const name of ["build.sh", "config.json"])
    entries[`tools/libav/${name}`] = new Uint8Array(
      await readFile(resolve(root, "tools/libav", name)),
    );
  for (const name of ["LICENSE.txt", "provenance.json"])
    entries[name] = new Uint8Array(await readFile(resolve(root, "vendor/libav", name)));
  entries["README.txt"] = new TextEncoder().encode(
    "Corresponding sources for the downloader variant of libav.js. Extract this ZIP into a directory, including its hidden .cache directory. On Linux with Git, curl, Python 3, make, C/C++, pkg-config, m4, autoconf, automake, libtool and tar/xz/gzip installed, run the command in BUILD.txt. The script downloads the pinned Emscripten SDK, compiles the bundled sources, and writes the runtime to vendor/libav/. See provenance.json for the upstream release digest and compiler version.\n",
  );
  await mkdir(resolve(root, "dist"), { recursive: true });
  const destination = resolve(root, `dist/libav-${release.version}-${release.variant}-sources.zip`);
  await writeFile(destination, zipSync(entries, { level: 0 }));
  console.log(`Corresponding sources packaged at ${destination}`);
  return destination;
}
