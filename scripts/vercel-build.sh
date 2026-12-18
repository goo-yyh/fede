#!/bin/sh
set -eu
export ASTRO_TELEMETRY_DISABLED=1
# Only the parser runs in the deployment job. No article code or test assets.
if ! command -v cargo >/dev/null 2>&1 || ! rustc --version | grep -Eq 'rustc 1\.(9[6-9]|[1-9][0-9]{2})\.'; then
  tool=$(mktemp -d)
  trap 'node -e "require(\"node:fs\").rmSync(process.argv[1],{recursive:true,force:true})" "$tool"' EXIT
  export RUSTUP_HOME="$tool/rustup" CARGO_HOME="$tool/cargo"
  curl --proto '=https' --tlsv1.2 --retry 3 -fsS https://sh.rustup.rs -o "$tool/rustup-init.sh"
  sh "$tool/rustup-init.sh" -y --profile minimal --no-modify-path --default-toolchain 1.96.0
  export PATH="$CARGO_HOME/bin:$PATH"
fi
if [ "${VERCEL:-}" = 1 ]; then
  node scripts/build.mjs --production --rollover
else
  node scripts/build.mjs --production
fi
