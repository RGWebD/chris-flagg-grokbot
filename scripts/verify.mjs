import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "http://127.0.0.1:4173/";
const OUT = "/opt/cursor/artifacts";
mkdirSync(OUT, { recursive: true });

const errors = [];
const failedImages = [];

function attach(page) {
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("response", (res) => {
    const url = res.url();
    if (/\.(webp|jpg|png|svg|css|js)(\?|$)/.test(url) && res.status() >= 400) {
      failedImages.push(`${res.status()} ${url}`);
    }
  });
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    };
  });
}

async function brokenImgs(page) {
  return page.evaluate(() =>
    [...document.images]
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src),
  );
}

const browser = await chromium.launch({
  headless: true,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  permissions: ["microphone"],
});
const page = await context.newPage();
attach(page);

await page.addInitScript(() => sessionStorage.setItem("flagg-intro-seen", "1"));
await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Chris’s Studio Mode/ }).click();
await page.waitForSelector(".hero");
await page.waitForTimeout(800);

const desktopOverflow = await overflow(page);
const desktopBroken = await brokenImgs(page);
await page.screenshot({ path: `${OUT}/desktop_hero_gallery.png`, fullPage: false });
await page.locator(".gallery").scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/desktop_living_gallery.png`, fullPage: false });

await page.locator(".tile").first().click();
await page.getByRole("button", { name: "Frame in Studio" }).click();
await page.waitForSelector(".framer");
await page.waitForSelector(".swatch");
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/desktop_frame_in_studio.png`, fullPage: false });
await page.getByRole("dialog", { name: /Frame / }).getByRole("button", { name: "Close" }).click();
await page.locator(".lightbox").getByRole("button", { name: "Close" }).click();

await page.getByRole("button", { name: "Upload / add piece" }).click();
await page.setInputFiles('input[type="file"]', "/tmp/flagg-test-upload.jpg");
await page.getByLabel("Title").fill("Studio test wash");
await page.getByRole("button", { name: "Save" }).click();
await page.waitForTimeout(500);

await page.getByRole("button", { name: "Sketchbook & Journals" }).click();
await page.getByRole("button", { name: "New journal entry" }).click();
await page.getByLabel("Title").fill("Morning wash notes");
await page.getByLabel("Journal").fill("A test page from the verification pass.");
await page.getByRole("button", { name: "Start recording" }).click();
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/desktop_journals_voice_recorder.png`, fullPage: false });
await page.getByRole("button", { name: "Stop" }).click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Save page" }).click();
await page.waitForTimeout(400);

await page.getByRole("button", { name: "Travel Sketchbooks" }).click();
await page.getByRole("button", { name: "+ New Family Trip" }).click();
await page.getByLabel("Title").fill("Verification sketch trip");
await page.getByLabel("Destination").fill("Jacksonville");
await page.getByRole("button", { name: "Save trip" }).click();
await page.waitForTimeout(400);

await page.getByRole("button", { name: "For Rebecca & Jeff" }).click();
await page.waitForTimeout(400);
await page.locator(".question").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/desktop_legacy_interview_book.png`, fullPage: false });
const firstAnswer = page.locator(".question textarea").first();
await firstAnswer.fill("I grew up listening to music in the house and drawing whatever I could see.");
await page.locator(".question").first().getByRole("button", { name: "Save answer" }).click();
await page.waitForTimeout(300);

await page.getByRole("button", { name: "Archive Vault" }).click();
const downloadPromise = page.waitForEvent("download");
await page.getByRole("button", { name: "Export Full Archive" }).click();
const download = await downloadPromise;
const exportPath = "/tmp/flagg-verify/archive.json";
await download.saveAs(exportPath);

await page.getByRole("button", { name: "Switch mode" }).click();
await page.getByRole("button", { name: /Family Keepsake Mode/ }).click();
await page.waitForSelector(".family-banner");
await page.getByRole("button", { name: "For Rebecca & Jeff" }).click();
const familyHasUpload = await page.getByRole("button", { name: "Upload / add piece" }).count();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  permissions: ["microphone"],
});
const mpage = await mobile.newPage();
attach(mpage);
await mpage.addInitScript(() => sessionStorage.setItem("flagg-intro-seen", "1"));
await mpage.goto(BASE, { waitUntil: "networkidle" });
await mpage.getByRole("button", { name: /Chris’s Studio Mode/ }).click();
await mpage.waitForSelector(".hero");
await mpage.waitForTimeout(700);
const mobileOverflow = await overflow(mpage);
const mobileBroken = await brokenImgs(mpage);
await mpage.locator(".hero-art").scrollIntoViewIfNeeded();
await mpage.waitForTimeout(300);
await mpage.screenshot({ path: `${OUT}/mobile_390_studio.png`, fullPage: false });

const report = {
  errors,
  failedImages,
  desktopOverflow,
  desktopBroken,
  mobileOverflow,
  mobileBroken,
  familyHasUpload,
  exportPath,
};
writeFileSync("/tmp/flagg-verify/report.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

await browser.close();

if (
  errors.length ||
  failedImages.length ||
  desktopOverflow.overflow ||
  mobileOverflow.overflow ||
  desktopBroken.length ||
  mobileBroken.length
) {
  process.exit(1);
}
