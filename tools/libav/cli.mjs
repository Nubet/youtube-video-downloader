import { resolve } from "node:path";
import { prepareRuntime } from "./artifacts.mjs";
import { buildRuntime } from "./build.mjs";
import { packageSources } from "./package-sources.mjs";

const root = resolve(import.meta.dirname, "../..");
const options = {
  archivePath: process.env.LIBAV_ARCHIVE,
  distro: process.env.LIBAV_WSL_DISTRO,
  buildDirectory: process.env.LIBAV_BUILD_DIR,
};
const commands = {
  prepare: () => prepareRuntime(root),
  build: () => buildRuntime(root, options),
  sources: () => packageSources(root, options),
};
const command = process.argv[2];
if (process.argv.length !== 3 || !Object.hasOwn(commands, command)) {
  console.error("Usage: node tools/libav/cli.mjs <prepare|build|sources>");
  process.exitCode = 1;
} else {
  try {
    await commands[command]();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
