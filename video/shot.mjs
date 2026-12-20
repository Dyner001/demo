import fs from "node:fs";
import path from "node:path";
import { startStaticServer, REPO_ROOT } from "file:///C:/Users/tuan2/.cache/doorlessai/explainer-video/core/render/server.mjs";
import { launchHeadlessBrowser, resolveTargetUrl } from "file:///C:/Users/tuan2/.cache/doorlessai/explainer-video/core/render/browser.mjs";

const target = process.argv[2] || "C:/Users/tuan2/Documents/Qoder/2026-12-05/3ae25b00/video/index.html";
const outDir = process.argv[3] || "C:/Users/tuan2/Documents/Qoder/2026-12-05/3ae25b00/video/out/frames";
const times = (process.argv[4] || "1.5,4.6,6.5,8.4,9.8,12.4,13.8,16.1,17.4,19.2").split(",").map(Number);
fs.mkdirSync(outDir, { recursive: true });

const resolved = resolveTargetUrl(target, "", REPO_ROOT);
const srv = await startStaticServer({ rootDir: REPO_ROOT, extraMount: resolved.extraMount });
const browser = await launchHeadlessBrowser();
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

const extraQ = resolved.extraQuery ? `&${resolved.extraQuery}` : "";
const url = `${srv.baseUrl}${resolved.urlPath}?aspect=16:9&capture=1${extraQ}`;
await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForFunction(() => window.READY === true, null, { timeout: 15000 });

for (const t of times) {
  await page.evaluate((sec) => window.seekTo(sec), t);
  await page.waitForTimeout(120);
  const name = `t_${t.toFixed(1).padStart(4, "0")}.jpg`;
  const buf = await page.screenshot({ type: "jpeg", quality: 88 });
  fs.writeFileSync(path.join(outDir, name), buf);
  console.log("saved", name);
}
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
else console.log("no page errors");
await browser.close();
await srv.close?.();
process.exit(0);
