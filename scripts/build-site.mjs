// Builds the GitHub Pages site: copies site/ to artifacts/site and fills in the addresses, version and download link.
// The repository comes from GITHUB_REPOSITORY (set in Actions), --repo owner/name, or the git remote "origin".
// The version is the one the download button gives: RELEASE_TAG (pages.yml passes the latest release), else <Version>.
// Usage: node scripts/build-site.mjs [--repo owner/name] [outDir]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const flag = args.indexOf("--repo");
const out = path.resolve(args.filter((_, i) => flag < 0 || (i !== flag && i !== flag + 1))[0] ?? path.join(repoRoot, "artifacts", "site"));

function originRepo() {
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], { cwd: repoRoot, encoding: "utf8" }).trim();
    return /github\.com[:/](.+?\/.+?)(\.git)?$/.exec(url)?.[1];
  } catch { return undefined; }
}
const repo = (flag >= 0 ? args[flag + 1] : undefined) ?? process.env.GITHUB_REPOSITORY ?? originRepo();
if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("repository unknown: pass --repo owner/name");

const props = fs.readFileSync(path.join(repoRoot, "Directory.Build.props"), "utf8");
const version = process.env.RELEASE_TAG?.replace(/^v/, "") || /<Version>([^<]+)<\/Version>/.exec(props)?.[1];
if (!version) throw new Error("no <Version> in Directory.Build.props");
const [owner, name] = repo.split("/");
const url = `https://${owner.toLowerCase()}.github.io/${name}`;
// A fixed asset name, so "latest" always points at the newest setup (.github/workflows/release.yml uploads it).
const download = `https://github.com/${repo}/releases/latest/download/InlaySetup.exe`;

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(repoRoot, "site"), out, { recursive: true });
fs.copyFileSync(path.join(repoRoot, "src", "Inlay.Builder", "Inlay.ico"), path.join(out, "favicon.ico"));
for (const file of ["index.html", "en/index.html", "404.html"]) {
  const p = path.join(out, file);
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replaceAll("%REPO%", repo).replaceAll("%URL%", url).replaceAll("%VERSION%", version).replaceAll("%DOWNLOAD%", download));
}
fs.writeFileSync(path.join(out, ".nojekyll"), "");
console.log(`${out} (${repo}, ${version})`);
