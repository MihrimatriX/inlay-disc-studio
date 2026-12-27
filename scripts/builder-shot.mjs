// @ts-nocheck — drives the builder over CDP; half of it runs inside the page.
// Opens Inlay.exe on a scratch data folder, adds a source folder and captures the four screens of design/screens
// (01 Başlangıç, 02 Disk içeriği, 03 Disk menüsü, code mode) from the WebView2 page itself — never the desktop.
// Prints a JSON report (axe-core violations per screen, keyboard reach). Usage:
//   node scripts/builder-shot.mjs <Inlay.exe> <sourceFolder> <outDir>   (Inlay.exe: a Debug build)
import { chromium } from "playwright-core";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [exe, source, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const root = fs.mkdtempSync(path.join(os.tmpdir(), "inlay-builder-"));
const port = 9600 + Math.floor(Math.random() * 150);
const child = spawn(exe, [], { env: { ...process.env, INLAY_ROOT: root, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}` }, stdio: ["ignore", "pipe", "pipe"] });
let output = "";
for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => { output += d; });
child.on("error", (e) => { output += e; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const axe = fs.readFileSync(path.join(import.meta.dirname, "..", "node_modules", "axe-core", "axe.min.js"), "utf8");

// Why the page did not open: did the app end, which windows it shows, and did WebView2 start with the debugging port.
function why(browser, last) {
  const ps = `Get-Process Inlay -ErrorAction SilentlyContinue | Format-List Id, Responding, MainWindowTitle
    Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe' AND CommandLine LIKE '%--embedded-browser-webview=1%'" | Select-Object -First 1 -ExpandProperty CommandLine
    Get-WinEvent -FilterHashtable @{ LogName='Application'; Level=2; StartTime=(Get-Date).AddMinutes(-3) } -MaxEvents 5 -ErrorAction SilentlyContinue | ForEach-Object Message`;
  const system = spawnSync("powershell", ["-NoProfile", "-Command", ps], { encoding: "utf8", timeout: 30000 });
  return [
    `exit code: ${child.exitCode ?? "still running"}`,
    `CDP: ${browser ? "connected; pages: " + browser.contexts().flatMap((c) => c.pages()).map((p) => p.url()).join(", ") : last}`,
    `data folder: ${fs.readdirSync(root, { recursive: true }).slice(0, 20).join(", ")}`,
    `output: ${output.trim()}`,
    system.stdout, system.stderr,
  ].join("\n");
}

const report = {};
try {
  let browser, page, last;
  const deadline = Date.now() + 90000;
  while (!page && child.exitCode === null && Date.now() < deadline) {
    try {
      browser ??= await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
      page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().startsWith("https://app.inlay/"));
    } catch (e) { last = e.message; }
    if (!page) await wait(250);
  }
  if (!page) throw new Error(`the builder page did not open\n${why(browser, last)}`);
  await page.waitForSelector("nav");
  await page.evaluate(() => document.fonts.ready);
  await wait(600);

  const audit = async (name) => {
    await page.evaluate(axe);
    const r = await page.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => ({ id: v.id, nodes: v.nodes.length, target: v.nodes[0]?.target })));
    report[name] = { axe: r };
    await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  };

  await audit("01-baslangic");
  await page.getByRole("button", { name: "Ayarlar" }).click();
  await page.waitForSelector("[role=dialog]");
  await wait(400);
  await audit("06-ayarlar");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Disk kopyala" }).click();
  await wait(300);
  await audit("07-disk-kopyala");
  await page.getByRole("button", { name: "Film ya da dizi" }).click();

  await page.evaluate((p) => window.chrome.webview.postMessage({ id: "shot-1", method: "content.add", params: { paths: [p] } }), source);
  await page.waitForSelector("table tbody tr", { timeout: 120000 });
  await page.waitForFunction(() => !document.body.innerText.includes("inceleniyor"), null, { timeout: 120000 });
  await wait(1500);
  await audit("02-disk-icerigi");
  report["02-disk-icerigi"].matchCard = await page.locator("tr td[colspan] form, tr td[colspan] button").count() > 0;

  await page.getByRole("button", { name: /Disk menüsü/ }).click();
  await page.waitForSelector("iframe");
  await wait(2500);
  await audit("03-disk-menusu");

  await page.getByRole("button", { name: /HTML olarak düzenle/ }).click();
  await page.waitForSelector(".cm-editor", { timeout: 20000 });
  await wait(1500);
  await audit("05-kod");

  // English, then back to Başlangıç: a new project leaves the unnamed one in the recent list.
  const send = (method, params) => page.evaluate((m) => window.chrome.webview.postMessage(m), { id: `shot-${method}`, method, params });
  await send("prefs.set", { locale: "en-US" });
  await page.getByRole("button", { name: "Disc menu", exact: true }).click();
  await wait(2500);
  await audit("08-menu-en");
  await send("project.new");
  await page.getByRole("button", { name: "Recent projects" }).click();
  await page.locator("main li button").first().waitFor();
  await audit("09-recent-en");

  console.log(JSON.stringify(report, null, 2));
  await browser.close();
} finally {
  child.kill();
  await wait(500);
  // A WebView2 process that is slow to end keeps files open; that must not replace the real error.
  try { fs.rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch (e) { console.error(e.message); }
}
