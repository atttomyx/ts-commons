#!/usr/bin/env bash
# Builds and packs constants, utils and services, installs the tarballs in a fresh
# project the way a consumer would, and checks that each one loads with Node's
# require and type-checks under `tsc --strict`.
#
# Usage: scripts/check-packages.sh   (from anywhere; needs Node and npm)
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# 1. Build and pack each package (in publish order).
for pkg in constants utils services; do
  echo "::group::Build and pack $pkg"
  (cd "$repo/$pkg" && npm install --no-package-lock --no-audit --no-fund && npm run build)
  (cd "$repo/$pkg" && npm pack --pack-destination "$work")
  echo "::endgroup::"
done

constants="$(ls "$work"/milesoft-typescript-constants-*.tgz)"
utils="$(ls "$work"/milesoft-typescript-utils-*.tgz)"
services="$(ls "$work"/milesoft-typescript-services-*.tgz)"

# 2. Install them in a fresh project with the peers they need: utils needs
#    react-device-detect; services needs axios and axios-retry. The constants and
#    utils that services gets are the tarballs built above, not the published ones.
consumer="$work/consumer"
mkdir "$consumer"
cd "$consumer"
npm init -y > /dev/null
echo "::group::Install the tarballs"
npm install --no-package-lock --no-audit --no-fund \
  "$constants" "$utils" "$services" \
  react-device-detect axios axios-retry typescript
echo "::endgroup::"

# 3. Each package loads with Node's require (main is right, nothing touches
#    window, localStorage or document at load time).
failed=0
for name in @milesoft/typescript-constants @milesoft/typescript-utils @milesoft/typescript-services; do
  if node -e "require('$name')"; then
    echo "require('$name'): ok"
  else
    echo "require('$name'): FAILED"
    failed=1
  fi
done

# 4. A consumer importing each package type-checks under --strict.
cat > consumer.ts <<'EOF'
import {keys} from "@milesoft/typescript-constants";
import {arrayUtils} from "@milesoft/typescript-utils";
import {authService} from "@milesoft/typescript-services";

export const loaded: unknown[] = [keys, arrayUtils, authService];
EOF
if npx tsc --noEmit --strict consumer.ts; then
  echo "tsc --noEmit --strict: ok"
else
  echo "tsc --noEmit --strict: FAILED"
  failed=1
fi

exit "$failed"
