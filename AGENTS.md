# ts-commons

Three TypeScript packages, published to npm, for web and mobile clients of Milesoft APIs. Each folder is its own
package with its own `package.json`, version and README:

- `constants` (`@milesoft/typescript-constants`): keys, limits, themes and time values.
- `utils` (`@milesoft/typescript-utils`): array, object, string, cursor, error, storage and mobile helpers.
  Depends on constants.
- `services` (`@milesoft/typescript-services`): service classes that call Milesoft REST APIs through axios.
  Depends on constants and utils.

## Changes

- Every change goes through a branch and a pull request. Never push to `main`.
- Each change bumps the version in the changed package's `package.json`: patch for a fix, minor for an addition,
  major for a breaking change. A package that needs a newer version of another raises its peer and dev dependency
  ranges to match.
- The package's README documents its current API: update it with the change. There is no CHANGELOG file; the pull
  request description says what the new version adds, changes or fixes.

## Rules for package code

- `main` and `types` in `package.json` are relative paths (`dist/index.js`, not `/dist/index.js`), or Node's
  `require` can't load the package.
- No code may touch `window`, `localStorage` or `document` when a module loads, including in the constructor of an
  exported singleton. Read them lazily, when a method runs, so the packages load under Node (tests, server-side
  rendering, scripts).

## Check

The `Check packages` workflow runs `scripts/check-packages.sh` on every pull request and push to `main`. For each
package it installs dependencies, builds with `tsc`, and runs `npm pack`; then it installs the three tarballs in a
fresh project with their peers (react-device-detect, axios, axios-retry), checks that each loads with
`node -e "require('<package>')"`, and type-checks a small consumer file with `tsc --noEmit --strict`. services is
checked against the constants and utils built in the same run, not the published ones.

Run the same check locally before publishing:

```sh
scripts/check-packages.sh
```

## Publishing

Publish only from an up-to-date `main` after the check passes, in dependency order: constants, then utils, then
services. Publish only the packages whose version changed: in each, run `yarn publish:public`, whose `prepublishOnly`
builds `dist` from the source first.

Publishing needs an npm session for the packages' owner (`npm whoami`; `npm login` when it answers 401, since a
rejected token makes the publish fail with a misleading `Not found`) and two-factor authentication: `yarn
publish:public` prints a link where you confirm with your security key in the browser, then asks for the one-time
code that page shows. Run it in a terminal where you can answer that prompt; a plain `npm publish` without `--otp`
fails with `EOTP`. Check the version is live with `npm view @milesoft/<package>@<version> --prefer-online` (it can take
a minute to appear).
