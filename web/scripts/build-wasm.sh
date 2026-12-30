#!/usr/bin/env bash
# Builds the live demo's WebAssembly module from the owner's pathcore C++ library (decisions/0028).
# Run by hand from web/ (bash scripts/build-wasm.sh) with Docker running; the output is committed,
# so CI never needs Docker or Emscripten. Writes public/wasm/pathcore.mjs, pathcore.wasm, SOURCE.txt.
#
# The upstream core/src/*.cpp is compiled unmodified at the pinned commit. ENVIRONMENT=web,node (not
# just web) so the same module runs in node:test and in scripts/make-first-maze.ts.
set -euo pipefail

REPO_URL=https://github.com/Blackstorm-619/pathfinding-visualizer.git
PATHCORE_SHA=b899f1ba8fc5aec6666200b9ffb02ed0a92303d7
EMSDK_TAG=7.0.5

web_dir=$(cd "$(dirname "$0")/.." && pwd)
out_dir="$web_dir/public/wasm"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

git clone --quiet "$REPO_URL" "$tmp/pathfinding-visualizer"
git -C "$tmp/pathfinding-visualizer" -c advice.detachedHead=false checkout --quiet "$PATHCORE_SHA"
mkdir -p "$tmp/pathfinding-visualizer/portfolio-bindings"
cp "$web_dir/wasm/pathcore_bindings.cpp" "$tmp/pathfinding-visualizer/portfolio-bindings/"

exports='_pf_generate,_pf_set_wall,_pf_width,_pf_height,_pf_walls_ptr,_pf_start_x,_pf_start_y,_pf_end_x,_pf_end_y,_pf_solve,_pf_visited_ptr,_pf_path_ptr,_pf_visited_len,_pf_path_len,_pf_elapsed_ms'

# Docker on Windows (Git Bash) needs a Windows host path and no MSYS path rewriting.
host_src=$(cd "$tmp/pathfinding-visualizer" && (pwd -W 2>/dev/null || pwd))

# The upstream sources, relative to the mount (globbed here: docker runs em++ without a shell).
sources=$(cd "$tmp/pathfinding-visualizer" && echo core/src/*.cpp)

build() {
  MSYS_NO_PATHCONV=1 docker run --rm -v "$host_src:/src" -w /src "emscripten/emsdk:$EMSDK_TAG" \
    em++ -std=c++17 -O3 $sources portfolio-bindings/pathcore_bindings.cpp -Icore/include \
    -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,node -sALLOW_MEMORY_GROWTH "$@" \
    "-sEXPORTED_FUNCTIONS=$exports" -sEXPORTED_RUNTIME_METHODS=HEAPU8,HEAP32,HEAPF64 \
    -o pathcore.mjs
}

filesystem_flag='-sFILESYSTEM=0'
# If Grid.cpp's iostream code won't link without a filesystem, drop the flag; never patch upstream.
if ! build -sFILESYSTEM=0; then
  echo 'Link failed with -sFILESYSTEM=0; retrying without it.' >&2
  filesystem_flag='(default filesystem)'
  build
fi

mkdir -p "$out_dir"
cp "$tmp/pathfinding-visualizer/pathcore.mjs" "$tmp/pathfinding-visualizer/pathcore.wasm" "$out_dir/"

mjs_bytes=$(wc -c < "$out_dir/pathcore.mjs" | tr -d ' ')
wasm_bytes=$(wc -c < "$out_dir/pathcore.wasm" | tr -d ' ')
cat > "$out_dir/SOURCE.txt" <<EOF
pathcore.mjs and pathcore.wasm: the pathcore C++ library compiled to WebAssembly.
Built by web/scripts/build-wasm.sh (decisions/0028). Do not edit by hand.

Repository:  $REPO_URL
Commit:      $PATHCORE_SHA (core/src/*.cpp, unmodified)
Bindings:    web/wasm/pathcore_bindings.cpp
Toolchain:   emscripten/emsdk:$EMSDK_TAG (Docker)
Flags:       -std=c++17 -O3 -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,node -sALLOW_MEMORY_GROWTH $filesystem_flag
Built:       $(date -u +%F)

Sizes (bytes, uncompressed):
  pathcore.mjs   $mjs_bytes
  pathcore.wasm  $wasm_bytes
  total          $((mjs_bytes + wasm_bytes))
EOF

cat "$out_dir/SOURCE.txt"
