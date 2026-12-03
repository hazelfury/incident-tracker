// Builds the release tarball: npm pack, written to ./release, plus a SHA-256
// checksum file next to it so a download can be verified.
//
//   npm run pack:release
//
// What goes into the tarball is decided by the "files" list in package.json
// (source, dashboard, schema, scripts, docs), so tests, node_modules and local
// data never ship. package-lock.json is not part of an npm tarball, so install
// from it with `npm install --omit=dev`.
const { execSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "release");

function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const output = execSync(`npm pack --json --pack-destination "${outDir}"`, { cwd: root, encoding: "utf8" });
  const [packed] = JSON.parse(output);
  const tarball = path.join(outDir, packed.filename);

  const sha256 = crypto.createHash("sha256").update(fs.readFileSync(tarball)).digest("hex");
  fs.writeFileSync(`${tarball}.sha256`, `${sha256}  ${packed.filename}\n`);

  console.log(`Release package: ${path.relative(root, tarball)}`);
  console.log(`  version : ${packed.version}`);
  console.log(`  files   : ${packed.entryCount}`);
  console.log(
    `  size    : ${(packed.size / 1024).toFixed(1)} KB (${(packed.unpackedSize / 1024).toFixed(1)} KB unpacked)`
  );
  console.log(`  sha256  : ${sha256}`);
}

try {
  main();
} catch (err) {
  console.error("Packaging failed:", err.message);
  process.exitCode = 1;
}
