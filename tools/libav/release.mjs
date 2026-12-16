import configuration from "../../src/infrastructure/media/libav-release.json" with { type: "json" };

export const release = Object.freeze({
  ...configuration,
  archive: `libav.js-${configuration.version}.zip`,
  url: `https://github.com/Yahweasel/libav.js/releases/download/v${configuration.version}/libav.js-${configuration.version}.zip`,
});
export const basename = `libav-${release.version}-${release.variant}`;
export const runtimeFiles = [`${basename}.mjs`, `${basename}.wasm.mjs`, `${basename}.wasm.wasm`];
