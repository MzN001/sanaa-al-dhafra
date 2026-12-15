// Captures real 1920x1080 screens of the live site into public/screens/.
// Uses the Edge or Chrome already installed on this computer (no download).
// Run: npm run screens
import fs from "node:fs";
import puppeteer from "puppeteer-core";

const SITE = process.env.SITE_URL ?? "https://sanaa-al-dhafra.vercel.app";
const OUT = new URL("../public/screens/", import.meta.url);
const BROWSERS = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);
const executablePath = BROWSERS.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error("No Edge/Chrome found. Set BROWSER_PATH.");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--hide-scrollbars", "--lang=en-US"] });
const page = await browser.newPage();
// A 1440x810 window rendered at 1.333x gives 1920x1080 images with the UI at a readable size.
await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 4 / 3 });

const shot = async (name) => {
  await page.screenshot({ path: new URL(`${name}.png`, OUT), type: "png" });
  console.log("saved", name);
};
const go = async (path, wait = 6000) => {
  await page.goto(SITE + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  await sleep(wait);
};
/** Click the first visible button/link whose text contains `text`. */
const click = async (text, wait = 1200) => {
  const ok = await page.evaluate((t) => {
    const els = [...document.querySelectorAll("button, a, [role=switch]")].filter((e) => e.offsetParent !== null);
    const el = els.find((e) => (e.textContent || "").replace(/\s+/g, " ").includes(t)) || els.find((e) => (e.getAttribute("aria-label") || "").includes(t));
    if (!el) return false;
    el.click();
    return true;
  }, text);
  if (!ok) console.warn("  (not found:", text + ")");
  await sleep(wait);
  return ok;
};
const scrollTo = async (selector, offset = 120) => {
  await page.evaluate(
    (s, o) => {
      const el = document.querySelector(s);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o);
    },
    selector,
    offset,
  );
  await sleep(2500);
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (e) {
    console.warn("step failed:", name, e.message);
  }
};

await step("home", async () => {
  await go("/", 9000);
  await shot("home-welcome");
  await click("Just looking");
  await shot("home");
  await click("Large text");
  await shot("home-large-text");
  await click("Large text", 600);
  await click("Sunlight contrast");
  await shot("home-contrast");
  await click("Sunlight contrast", 600);
  await click("Switch language", 2500);
  await shot("home-arabic");
  await click("English", 400);
  await page.evaluate(() => document.querySelector('button[aria-label*="English"], button[aria-label*="الإنجليزية"], button[aria-label*="تغيير"]')?.click());
  await sleep(1500);
});

await step("plan", async () => {
  await go("/plan/");
  if ((await page.evaluate(() => document.documentElement.dir)) === "rtl") {
    await page.evaluate(() => [...document.querySelectorAll("header button")].find((b) => /AR/.test(b.textContent))?.click());
    await sleep(1500);
  }
  await shot("plan");
  await click("4x4");
  await shot("plan-4x4");
  await click("Sedan", 600);
  await click("Generate", 7000);
  await shot("plan-result");
  await page.evaluate(() => window.scrollBy(0, 520));
  await sleep(2500);
  await shot("plan-result-2");
});

await step("explore", async () => {
  await go("/explore/", 8000);
  await shot("explore");
});

await step("marketplace", async () => {
  await go("/marketplace/", 7000);
  await shot("market-top");
  await scrollTo("article", 150);
  await sleep(3000);
  await shot("market");
});

await step("voice", async () => {
  await go("/voice-sell/", 7000);
  await shot("voice");
  await go("/voice-sell/?mode=type", 7000);
  await click("Voice guide on", 500);
  const box = await page.$("textarea");
  await box.click();
  await page.keyboard.type("عسل سدر طبيعي من ليوا وتمور خلاص، السعر 90 درهم والتوصيل متاح لكل الإمارات", { delay: 5 });
  await page.evaluate(() => document.querySelector("textarea")?.scrollIntoView({ block: "center" }));
  await sleep(800);
  await shot("voice-typed");
  await click("Continue", 2500);
  await click("Skip", 9000);
  await shot("voice-after-ai");
  // Any missing-field steps: skip them, then pick an illustrative photo.
  for (let i = 0; i < 4; i++) {
    if (await page.evaluate(() => /Check your listing/.test(document.body.innerText))) break;
    if (await page.evaluate(() => /has no photo/.test(document.body.innerText))) {
      await click("Use an illustrative photo", 2500);
      await click("Use this photo", 3000);
      continue;
    }
    if (!(await click("Skip for now", 3000))) await click("Skip", 3000);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(1200);
  await shot("voice-review");
  await page.evaluate(() => window.scrollBy(0, 620));
  await sleep(2500);
  await shot("voice-review-2");
  await page.evaluate(() => window.scrollBy(0, 700));
  await sleep(2000);
  await shot("voice-review-3");
});

await step("seller hub", async () => {
  await go("/seller-hub/", 8000);
  await shot("hub");
  await page.evaluate(() => window.scrollBy(0, 600));
  await sleep(2000);
  await shot("hub-2");
});

await step("passport", async () => {
  await go("/passport/", 8000);
  await shot("passport");
  await page.evaluate(() => window.scrollBy(0, 560));
  await sleep(2500);
  await shot("passport-2");
  // The off-season return card (dark sky).
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("section, article, div")].filter((e) => /Bortle/i.test(e.textContent || "")).pop();
    el?.scrollIntoView({ block: "center" });
  });
  await sleep(3000);
  await shot("passport-offseason");
});

await browser.close();
console.log("done");
