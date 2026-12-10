#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

node "$project_root/scripts/check-persona.mjs"

rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
cd "$project_root"
node --input-type=module -e 'import {build} from "esbuild"; await build({entryPoints:["worker/index.js"],bundle:true,format:"esm",platform:"browser",target:"es2022",outfile:"dist/server/index.js",legalComments:"none",minify:true});'
cp "$project_root/.openai/hosting.json" "$dist_root/.openai/hosting.json"

echo "Built $dist_root"
