import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { basename, release, runtimeFiles } from "./release.mjs";

const digest = (data) => createHash("sha256").update(data).digest("hex");

export async function prepareRuntime(root) {
  const source = join(root, "vendor/libav");
  const destination = join(root, "public/vendor/libav");
  const provenance = JSON.parse(await readFile(join(source, "provenance.json"), "utf8"));
  assert.equal(provenance.sha256, release.sha256);
  assert.equal(provenance.version, release.version);
  assert.equal(provenance.variant, release.variant);
  assert.equal(provenance.basename, basename);
  assert.equal(provenance.emsdk, release.emsdk);
  assert.equal(provenance.emsdkCommit, release.emsdkCommit);
  const config = await readFile(join(root, "tools/libav/config.json"));
  assert.equal(createHash("sha256").update(config).digest("hex"), provenance.configSha256);
  await mkdir(destination, { recursive: true });
  for (const name of [...runtimeFiles, "LICENSE.txt"]) {
    const data = await readFile(join(source, name));
    assert.equal(createHash("sha256").update(data).digest("hex"), provenance.hashes[name], name);
    await copyFile(join(source, name), join(destination, name));
  }
  await copyFile(join(source, "provenance.json"), join(destination, "provenance.json"));
  console.log(`LibAV ${release.version}: verified and prepared local assets`);
}

export async function recordBuild(root) {
  const hashes = {};
  for (const file of [...runtimeFiles, "LICENSE.txt"])
    hashes[file] = digest(await readFile(resolve(root, "vendor/libav", file)));
  const configSha256 = digest(await readFile(resolve(root, "tools/libav/config.json")));
  await writeFile(
    resolve(root, "vendor/libav/provenance.json"),
    `${JSON.stringify({ ...release, basename, configSha256, hashes }, null, 2)}\n`,
  );
}
