#!/bin/bash
# Prueba en Node del modelo Yjs de las planillas (src/hoja-y.js, Etapa 2c-1, v0.0.14), sin npm install:
# baja Yjs y lib0 con git clone (código fuente, no traen dist) y arma la prueba con esbuild.
# Uso (desde la raíz del repo): bash pruebas/y/correr.sh [prueba.mjs]   (sin nada: pruebas/y/hoja-y.mjs; v0.0.27: pruebas/y/hojas-y.mjs)
set -e
REPO=$(cd "$(dirname "$0")/../.." && pwd)
ESB=$(ls /opt/npm-tools/node_modules/@esbuild/linux-x64/bin/esbuild 2>/dev/null || command -v esbuild)
if [ ! -f /tmp/ynm/node_modules/yjs/src/index.js ]; then
  mkdir -p /tmp/ynm/node_modules
  git clone -q --depth 1 --branch v13.6.27 https://github.com/yjs/yjs /tmp/ynm/node_modules/yjs
  git clone -q --depth 1 --branch v0.2.114 https://github.com/dmonad/lib0 /tmp/ynm/node_modules/lib0
fi
T=${1:-pruebas/y/hoja-y.mjs}
NODE_PATH=/tmp/ynm/node_modules "$ESB" "$REPO/$T" --bundle --platform=node --format=esm \
  --alias:yjs=/tmp/ynm/node_modules/yjs/src/index.js --outfile=/tmp/hoja-y-prueba.mjs --log-level=error
node /tmp/hoja-y-prueba.mjs
