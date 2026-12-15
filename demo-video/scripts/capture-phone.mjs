// Captures the live site at phone size (390x844 @2x) into public/screens/phone-*.png
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public/screens");
const BROWSERS = [process.env.BROWSER_PATH, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].filter(Boolean);
const executablePath = BROWSERS.find((p) => fs.existsSync(p));
const SITE = "https://sanaa-al-dhafra.vercel.app";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars", "--lang=en-US"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const [name, url] of [["phone-home", "/"], ["phone-market", "/marketplace/"], ["phone-voice", "/voice-sell/"]]) {
  await page.goto(SITE + url, { waitUntil: "networkidle2", timeout: 60000 });
  await sleep(name === "phone-home" ? 5500 : 3000);
  await page.screenshot({ path: path.join(out, name + ".png") });
  console.log("saved", name);
}
await browser.close();
