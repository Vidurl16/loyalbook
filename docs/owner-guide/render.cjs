// Builds the owner's guide PDF from guide.html (same folder). Run from anywhere:
//   node docs/owner-guide/render.cjs
// Screenshots live in ./shots; retake them from a local copy of the app when screens change.
const { chromium } = require("playwright");
const path = require("node:path");

(async () => {
  const out = path.join(__dirname, "../../Vivacious-Owners-Guide-December-2026.pdf");
  // Falls back to a system Chromium when this project's Playwright has no browser downloaded.
  const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/opt/pw-browsers/chromium" }));
  const page = await browser.newPage({ viewport: { width: 840, height: 1180 } });
  await page.goto(`file://${path.join(__dirname, "guide.html")}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))));
  const pages = await page.locator(".page").count();
  await page.pdf({ path: out, width: "840px", height: "1180px", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await browser.close();
  console.log(`✓ ${path.basename(out)}: ${pages} pages`);
})();
