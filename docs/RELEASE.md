# Releasing

How a version of the incident tracker is checked, packaged, verified and published. The first release is `v1.0.0`.

## What a release is

- A **git tag** (`vX.Y.Z`) on the commit that was checked.
- A **tarball** `incident-tracker-backend-X.Y.Z.tgz` built by `npm pack`, and a `.sha256` checksum file next to it.
- A **GitHub Release** with the change log entry as its notes and both files attached.

There is no compile step: the app is plain JavaScript and the dashboard is plain HTML, CSS and JavaScript, so the
"build" is checking, then packaging the files that run in production. The `files` list in `package.json` decides what
goes in the tarball: `src/`, `public/`, `database/`, `scripts/`, `docs/`, `.env.example`, `README.md` and
`CHANGELOG.md`. Tests, `node_modules`, local data and `.env` never ship.

## Release checklist

1. **Everything merged and clean.** `git status` shows nothing unexpected; no secrets or `.env` in the repo.
2. **Version and change log.** Set `version` in `package.json` and add a section to `CHANGELOG.md`. Use
   [semantic versioning](https://semver.org/): a breaking API or schema change bumps the major number, a new
   feature the minor, a fix the patch.
3. **Run every check.**
   ```powershell
   npm run release:check
   ```
   This runs lint, the format check, the tests with coverage thresholds, and a dry run of the package. It must finish
   without errors. If the format check fails, run `npm run format` and commit the result.
4. **Build the package.**
   ```powershell
   npm run pack:release
   ```
   This writes `release/incident-tracker-backend-X.Y.Z.tgz` and `.sha256`, and prints the file count, size and
   checksum. The `release/` folder is git-ignored.
5. **Verify the package on a clean machine or folder** (below). Do not skip this: it proves the tarball runs without
   anything from your working copy.
6. **Tag and push.**
   ```powershell
   git tag -a v1.0.0 -m "Release 1.0.0"
   git push origin main
   git push origin v1.0.0
   ```
   Use your branch name if it is not `main`.
7. **Check CI.** On GitHub, open the **Actions** tab: the CI run for the pushed commit should be green.
8. **Publish the GitHub Release.** See below.

## Verify the package from scratch

In a new empty folder outside the repository:

```powershell
mkdir D:\verify-release; cd D:\verify-release
tar -xzf "D:\path\to\release\incident-tracker-backend-1.0.0.tgz" --strip-components=1
copy .env.example .env
npm install --omit=dev
npm run db:migrate
npm run db:seed
npm run db:demo
npm start
```

In a second window:

```powershell
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod http://localhost:4000/api/priorities
Invoke-RestMethod http://localhost:4000/api/incidents | Select-Object -First 3 title, status
```

Then open http://localhost:4000 and check the dashboard loads styled with the demo incidents. Stop the server
(Ctrl+C) when done. Also confirm:

- the folder contains `src`, `public`, `database`, `scripts`, `docs`, `README.md`, `CHANGELOG.md` and no `tests` folder,
- the checksum matches (`Get-FileHash <file>.tgz -Algorithm SHA256` equals the value in the `.sha256` file).

## Publish the repository and the release on GitHub

First publication of the repository:

1. Confirm what will be public: `git ls-files` lists no `.env`, no database files and no credentials.
2. Choose a licence if the repository is public. `package.json` says `UNLICENSED` (all rights reserved) until you
   decide; add a `LICENSE` file and update that field if you want others to use it.
3. On GitHub, under the repository's **About** gear, add a description and topics (for example `nodejs`, `express`,
   `incident-management`, `service-desk`, `sqlite`, `postgresql`).
4. Push, tag and check CI as in steps 6 and 7 above.

Create the release:

1. Repository page, **Releases**, **Draft a new release**.
2. **Choose a tag**: `v1.0.0` (the one you pushed).
3. Title: `v1.0.0`. In the description paste the matching section of `CHANGELOG.md`.
4. Drag in `incident-tracker-backend-1.0.0.tgz` and `incident-tracker-backend-1.0.0.tgz.sha256`.
5. **Publish release**.

With the GitHub CLI instead:

```powershell
gh release create v1.0.0 release\incident-tracker-backend-1.0.0.tgz release\incident-tracker-backend-1.0.0.tgz.sha256 --title "v1.0.0" --notes-file CHANGELOG.md
```

## After the release

- Open the release page and download the tarball once to check it is the file you expect.
- Start the next entry in `CHANGELOG.md` under an `Unreleased` heading.

## Not covered yet

- Publishing to the npm registry (`private: true` blocks it on purpose).
- A container image or hosted deployment.
- Running the release checks on Windows and macOS in CI (CI runs on Linux only).
