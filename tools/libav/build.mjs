import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { prepareRuntime, recordBuild } from "./artifacts.mjs";
import { release } from "./release.mjs";
import { prepareSources } from "./sources.mjs";

export async function buildRuntime(root, options = {}) {
  await prepareSources(root, { archivePath: options.archivePath });
  let command = "bash";
  let args = [resolve(root, "tools/libav/build.sh"), root];
  if (process.platform === "win32") {
    command = "wsl";
    const distro = options.distro ?? "Ubuntu-22.04";
    const path = execFileSync(
      "wsl",
      ["-d", distro, "--", "wslpath", "-u", root.replaceAll("\\", "/")],
      {
        encoding: "utf8",
      },
    ).trim();
    args = ["-d", distro, "--", "bash", `${path}/tools/libav/build.sh`, path];
  }
  args.push(
    options.buildDirectory ?? "",
    release.version,
    release.variant,
    release.emsdk,
    release.emsdkCommit,
    release.sdkNode,
  );

  const result = spawnSync(command, args, { stdio: "inherit" });
  assert(!result.error, result.error?.message);
  assert.equal(result.status, 0, "LibAV compilation failed");
  await recordBuild(root);
  await prepareRuntime(root);
}
