import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const templatePath = path.join(__dirname, "og-template.html");
const assetsDir = path.join(rootDir, "assets");
const MAX_BYTES = 295 * 1024; // Strictly under 300 KB for WhatsApp link previews

function findBrowserExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const candidates = [
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/brave-browser",
    "/usr/bin/brave-browser-stable",
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function renderVariant(browser, { width, height, query, outFile }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const targetUrl = `${pathToFileURL(templatePath).href}${query}`;
  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  let selectedQuality = 90;
  let buffer = null;

  for (const quality of [90, 86, 82, 78, 74, 70]) {
    const candidate = await page.screenshot({
      type: "jpeg",
      quality,
      fullPage: false,
    });
    buffer = candidate;
    selectedQuality = quality;
    if (candidate.byteLength <= MAX_BYTES) break;
  }

  fs.mkdirSync(assetsDir, { recursive: true });
  const outPath = path.join(assetsDir, outFile);
  fs.writeFileSync(outPath, buffer);
  await page.close();

  const kb = (buffer.byteLength / 1024).toFixed(1);
  console.log(`Generated ${outFile} (${width}x${height}, quality=${selectedQuality}, ${kb} KB)`);
  if (buffer.byteLength > 300 * 1024) {
    throw new Error(`${outFile} exceeded 300 KB limit (${kb} KB)`);
  }
}

async function main() {
  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-gpu"],
  });

  try {
    await renderVariant(browser, {
      width: 1200,
      height: 630,
      query: "",
      outFile: "og-image.jpg",
    });
    await renderVariant(browser, {
      width: 600,
      height: 600,
      query: "?mode=square",
      outFile: "og-square.jpg",
    });
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
