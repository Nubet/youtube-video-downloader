#!/usr/bin/env bash
set -euo pipefail

project=$(cd "${1:-.}" && pwd)
version=${3:?LibAV version is required}
variant=${4:?LibAV variant is required}
sdk_version=${5:?Emscripten version is required}
sdk_commit=${6:?emsdk commit is required}
sdk_node=${7:?SDK Node directory is required}
basename="libav-$version-$variant"
build_dir=${2:-${XDG_CACHE_HOME:-$HOME/.cache}/youtube-video-downloader/$basename}
mkdir -p "$build_dir"
build_dir=$(cd "$build_dir" && pwd)
sdk="$build_dir/emsdk"
if [ ! -d "$sdk/.git" ]; then
  git clone --depth 1 --branch "$sdk_version" https://github.com/emscripten-core/emsdk.git "$sdk"
fi
test "$(git -C "$sdk" rev-parse HEAD)" = "$sdk_commit"
"$sdk/emsdk" install "$sdk_version"
"$sdk/emsdk" activate "$sdk_version"
source "$sdk/emsdk_env.sh"
export PATH="$sdk/node/$sdk_node/bin:$PATH"

source_dir="$build_dir/source"
mkdir -p "$source_dir"
if [ ! -f "$source_dir/Makefile" ]; then
  tar -xJf "$project/.cache/libav/sources/libav.js.tar.xz" -C "$source_dir"
fi
cd "$source_dir"
mkdir -p build
cp "$project"/.cache/libav/sources/* build/
npm ci --ignore-scripts
(cd configs && node mkconfig.js "$variant" "$(cat "$project/tools/libav/config.json")")
# Only build the unthreaded WebAssembly target used inside our own worker.
make -j"${LIBAV_BUILD_JOBS:-4}" \
  "dist/$basename.mjs" \
  "dist/$basename.wasm.mjs"
mkdir -p "$project/vendor/libav"
cp "dist/$basename.mjs" \
  "dist/$basename.wasm.mjs" \
  "dist/$basename.wasm.wasm" "$project/vendor/libav/"
cp "configs/configs/$variant/license.js" "$project/vendor/libav/LICENSE.txt"
