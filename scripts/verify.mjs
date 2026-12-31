import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("output/new", { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.setDefaultTimeout(15000);
let errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") {
    errors.push(msg.text());
    console.error(msg.text());
  }
});
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e);
});
page.on("dialog", (d) =>
  d.accept(d.type() === "prompt" ? "测试存档" : undefined),
);
const state = () =>
  page.evaluate(() => JSON.parse(window.render_game_to_text()));
const check = async (s) => {
  await page.waitForFunction(
    (s) => JSON.parse(window.render_game_to_text()).screen === s,
    s,
  );
  console.log(s);
};
const click = (id) => page.locator('[data-do="' + id + '"]').click();
const press = (k) => page.keyboard.press(k);
const shot = async (name) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: "output/new/" + name + ".jpg", quality: 87 });
};
try {
  await page.goto(process.env.URL || "http://127.0.0.1:5173");
  await page.waitForSelector("h1");
  if (process.env.OFFLINE) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    console.log(
      await page.evaluate(async () =>
        (await (await caches.open("skyward-1")).keys()).map((k) => k.url),
      ),
    );
    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1");
    console.log("offline reload passed");
  }
  await shot("home");
  await click("hangar");
  await check("hangar");
  await shot("hangar");
  await click("plane0");
  await shot("glider");
  await click("plane2");
  await shot("steam");
  await click("plane1");
  await click("start");
  await check("play");
  await shot("fly");
  await page.keyboard.down("d");
  await page.evaluate(() => window.advanceTime(450));
  await page.keyboard.up("d");
  assert((await state()).flight.yaw > 0.5);
  await press("v");
  await shot("cab");
  assert((await state()).flight.cockpit);
  await press("v");
  await press("n");
  await press("h");
  await press("h");
  assert(!(await state()).flight.mini);
  await press("m");
  await check("map");
  let a = await state();
  await shot("map");
  assert.equal((await state()).flight.t, a.flight.t);
  await page.fill("#east", "3");
  await page.fill("#south", "15");
  await click("coords");
  assert((await page.innerText("#dest")).includes("3.00 km"));
  await click("poi4");
  await click("nav");
  await check("play");
  assert((await state()).flight.target);
  await press("p");
  await check("photo");
  a = await state();
  await page.locator("select[data-key=ratio]").selectOption("4");
  await page.locator("select[data-key=size]").selectOption("1");
  await page.locator("select[data-key=weather]").selectOption("3");
  await press("Space");
  await shot("photo");
  assert.equal((await state()).photos, 1);
  await press("p");
  assert((await state()).wait);
  assert.equal((await state()).flight.t, a.flight.t);
  await press("Space");
  await press("g");
  await check("gallery");
  await click("pic0");
  let dimensions = await page.locator(".large").evaluate(async (el) => {
    await el.decode();
    return [el.naturalWidth, el.naturalHeight];
  });
  assert.deepEqual(dimensions, [1080, 1920]);
  await click("locate");
  await press("Escape");
  await check("gallery");
  await press("g");
  await press("Escape");
  await check("pause");
  await click("log");
  await click("track0");
  await press("m");
  await check("log");
  await press("l");
  await check("pause");
  await click("save");
  await click("create");
  await page.waitForSelector("[data-do=slot0]");
  await press("Escape");
  await click("home");
  await check("home");
  await page.reload();
  await click("continue");
  await check("play");
  assert((await state()).wait);
  await press("Space");
  await press("Escape");
  await click("home");
  await check("home");
  await click("hangar");
  await click("spawn1");
  await click("start");
  await check("play");
  await shot("ground");
  await press("b");
  assert((await state()).flight.park);
  await press("b");
  await page.keyboard.down("w");
  await page.evaluate(() => window.advanceTime(4000));
  await page.keyboard.down("ArrowUp");
  await page.evaluate(() => window.advanceTime(1000));
  await page.keyboard.up("w");
  await page.keyboard.up("ArrowUp");
  assert(!(await state()).flight.ground);
  assert((await state()).flight.y < 200);
  await press("Escape");
  await click("settings");
  await page.locator("select[data-key=weather]").selectOption("3");
  await page.locator("input[data-key=time]").fill("22");
  await click("apply");
  await press("Escape");
  await press("Escape");
  await shot("night");
  assert.equal((await state()).flight.weather, 3);
  await press("Escape");
  await page.evaluate(() => {
    window.original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await click("home");
  await page.waitForSelector("[data-do=retry]");
  await check("pause");
  const file = page.waitForEvent("download");
  await click("emergency");
  await (await file).saveAs("output/new/emergency.json");
  await page.evaluate(() => (IDBObjectStore.prototype.put = window.original));
  await click("retry");
  await check("home");
  await click("settings");
  await click("data");
  await page.uncheck("#album");
  let backup = page.waitForEvent("download");
  await click("backup");
  const backupPath = await (await backup).path();
  let chooser = page.waitForEvent("filechooser");
  await click("replace");
  await (await chooser).setFiles(backupPath);
  await page.getByText("导入完成").waitFor();
  assert.equal((await state()).photos, 1);
  let before = page.waitForEvent("download");
  await click("previous");
  assert((await before).suggestedFilename().includes("覆盖前备份"));
  assert.deepEqual(errors, []);
  console.log("browser checks passed");
} finally {
  await browser.close();
}
