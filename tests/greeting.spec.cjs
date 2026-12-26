const { test, expect } = require("@playwright/test");
test("both storybook themes, letter and wishes", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme","christmas");
  await page.getByRole("button",{name:"拆开这封信"}).click();
  await expect(page.locator("#letter")).toBeVisible();
  await expect(page.locator("#letter-body")).toContainText("圣诞快乐");
  await page.keyboard.press("Escape");
  await expect(page.locator("#letter")).not.toBeVisible();
  await page.locator("#newyear").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","newyear");
  await expect(page.locator("#headline")).toContainText("新的一年");
  await expect(page.locator(".christmas-world")).not.toBeVisible();
  await expect(page.locator(".newyear-world")).toBeVisible();
  await page.locator("#open-letter").click();
  await expect(page.locator("#letter-body")).toContainText("新年快乐");
  await page.locator("#letter [data-close]").click();
  await page.locator("#celebrate").click();
  await expect(page.locator("#wish")).toHaveText("愿你有好眠，也有好梦。");
  await expect(page.locator("#motion")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("personal greeting survives a shared link and renders as text", async ({ page }) => {
  await page.goto("/?theme=newyear");
  await page.locator("#customize").click();
  await page.locator("#recipient").fill("小可爱");
  await page.locator("#sender").fill("V");
  await page.locator("#message").fill('新年快乐！\n<script>window.injected=true</script>');
  await page.getByRole("button",{name:"生成专属祝福链接"}).click();
  const link = await page.locator("#share-link").inputValue();
  expect(link).toContain("#recipient=");
  await page.goto(link);
  await page.reload(); // Open the shared greeting as a fresh visit, rather than retaining the editor dialog.
  await expect(page.locator(".dedication")).toContainText("小可爱");
  await page.locator("#open-letter").click();
  await expect(page.locator("#letter-body")).toHaveText('新年快乐！\n<script>window.injected=true</script>');
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
  await expect(page.locator("#letter [data-sender]")).toHaveText("V");
});
test("mobile fits viewport, including both dialogs", async ({ page }) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#open-letter").click();
  await expect(page.locator("#letter")).toBeVisible();
  await page.locator("#letter [data-close]").click();
  await page.locator("#customize").click();
  await expect(page.locator("#editor")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("system reduced motion defaults to paused", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator("#motion")).toHaveCount(0);
  await expect(page.locator("html")).toHaveClass("paused");
});
test("new year uses Beijing midnight and correct year", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-31T15:59:59Z") });
  await page.goto("/?theme=newyear");
  await expect(page.locator("#year-number")).toHaveText("2027");
  await expect(page.locator("#countdown-label")).toContainText("2027");
  await page.clock.fastForward(2000);
  await expect(page.locator("#countdown")).toHaveText("新年快乐 ✦");
  await expect(page.locator("#year-number")).toHaveText("2027");
});

test("characters cross the entire viewport in opposite directions", async ({ page }) => {
  await page.setViewportSize({width:1200,height:800});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto("/");
  await page.locator("#newyear").click();
  const overlay=page.locator("#holiday-transition"),runner=page.locator("#holiday-runner");
  await expect(overlay).toBeVisible();
  await expect(overlay).toHaveAttribute("data-destination","newyear");
  await expect(overlay).toHaveAttribute("data-actor","christmas");
  await expect(page.locator(".santa-scene")).toBeVisible();
  const kidStart=await runner.boundingBox();
  await page.waitForTimeout(450);
  const kidLater=await runner.boundingBox();
  expect(kidLater.x).toBeGreaterThan(kidStart.x);
  expect(await overlay.evaluate(el=>el.getBoundingClientRect().width)).toBe(1200);
  await expect(overlay).not.toBeVisible({timeout:5000});
  await expect(page.locator("html")).toHaveAttribute("data-theme","newyear");
  await page.locator("#christmas").click();
  await expect(overlay).toHaveAttribute("data-destination","christmas");
  await expect(overlay).toHaveAttribute("data-actor","newyear");
  await expect(page.locator(".newyear-scene")).toBeVisible();
  const santaStart=await runner.boundingBox();
  await page.waitForTimeout(450);
  const santaLater=await runner.boundingBox();
  expect(santaLater.x).toBeLessThan(santaStart.x);
  await expect(overlay).not.toBeVisible({timeout:5000});
  await expect(page.locator("html")).toHaveAttribute("data-theme","christmas");
  await expect(page.locator("#newyear")).toBeEnabled();
  expect(errors).toEqual([]);
});
test("mobile transition stays inside screen and cleans up on resize", async ({ page }) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  await page.locator("#newyear").click();
  await expect(page.locator("#holiday-transition")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator("#holiday-transition")).not.toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme","newyear");
  await expect(page.locator("#newyear")).toBeEnabled();
});

test("explicit holiday navigation animates even with ambient reduced motion", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator(".christmas-world")).toBeVisible();
  await expect(page.locator("img[src]")).toHaveCount(0);
  await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute("href",/friend-tree-20261226-5/);
  await page.locator("#newyear").click();
  await expect(page.locator("#holiday-transition")).toBeVisible();
  await expect(page.locator("#holiday-transition")).toHaveAttribute("data-actor","christmas");
  await expect(page.locator("#holiday-transition")).not.toBeVisible({timeout:5000});
  await expect(page.locator(".newyear-world")).toBeVisible();
});
test("desktop layout leaves the greeting enough width and theme scene matches", async ({ page }) => {
  for(const width of [1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    await page.goto("/?theme=newyear");
    const copy=await page.locator(".copy").boundingBox();
    const stage=await page.locator(".puppet-stage").boundingBox();
    expect(copy.width).toBeGreaterThan(350);
    expect(stage.width).toBeLessThan(width*.65);
    expect(copy.x+copy.width).toBeLessThanOrEqual(stage.x+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.locator(".christmas-world")).not.toBeVisible();
    await expect(page.locator(".newyear-world")).toBeVisible();
  }
});
test("visual review of composed scenes and actual crossing frames", async ({ page }) => {
  const capture=async name=>{
    const jpeg=await page.screenshot({type:"jpeg",quality:65,fullPage:name!=="REVIEW_CROSSING",animations:"allow"});
    const encoded=jpeg.toString("base64");
    for(let i=0;i<encoded.length;i+=12000)console.log(name+"="+encoded.slice(i,i+12000));
  };
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/");
  await capture("REVIEW_CHRISTMAS");
  await page.locator("#newyear").click();
  await page.waitForTimeout(1500);
  await expect(page.locator("#holiday-transition")).toBeVisible();
  await capture("REVIEW_CROSSING");
  await expect(page.locator("#holiday-transition")).not.toBeVisible({timeout:5000});
  await capture("REVIEW_NEWYEAR");
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await capture("REVIEW_MOBILE");
});

async function testPhoto(page) {
  const base64=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");canvas.width=96;canvas.height=64;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#70a68f";ctx.fillRect(0,0,96,64);
    ctx.fillStyle="#ffe0a0";ctx.beginPath();ctx.arc(48,32,18,0,Math.PI*2);ctx.fill();
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return {name:"winter-memory.png",mimeType:"image/png",buffer:Buffer.from(base64,"base64")};
}
test("friendship copy and ten editable tree positions", async ({page})=>{
  await page.goto("/");
  await expect(page.locator("#headline")).toContainText("一树好心情");
  await expect(page.locator("body")).not.toContainText(/所有偏爱|第一份心动|岁岁相伴|冻凉的手藏进/);
  await expect(page.locator("#preview-ornaments button")).toHaveCount(10);
  await page.locator("#decorate-tree").click();
  await expect(page.locator("#tree-studio")).toBeVisible();
  await expect(page.locator("#studio-ornaments button")).toHaveCount(10);
  await page.locator("#studio-ornaments button").nth(5).click();
  await page.locator("#ornament-type").selectOption("note");
  await page.locator("#ornament-caption").fill("愿你每天有个好心情。");
  await page.locator("#save-ornament").click();
  await expect(page.locator("#ornament-status")).toContainText("已经挂好");
  await page.locator('#tree-studio [data-close]').click();
  await page.locator("#preview-ornaments button").nth(5).click();
  await expect(page.locator("#memory-caption")).toHaveText("愿你每天有个好心情。");
  await page.reload();
  await expect(page.locator("#preview-ornaments button").nth(5)).toHaveAttribute("data-kind","note");
});
test("photo upload, crop, persistence, viewer and removal", async ({page})=>{
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  const writes=[];page.on("request",request=>{if(request.method()!=="GET")writes.push(request.url());});
  await page.goto("/");
  const photo=await testPhoto(page);
  await page.locator("#open-tree").click();
  await page.locator("#ornament-photo").setInputFiles(photo);
  await expect(page.locator("#ornament-status")).toContainText("预览准备好了");
  await page.locator("#ornament-caption").fill("一杯热可可的小纪念。");
  await page.locator("#save-ornament").click();
  await expect(page.locator("#preview-ornaments button").first()).toHaveAttribute("data-kind","photo");
  await expect(page.locator("#preview-ornaments img").first()).toHaveAttribute("src",/^data:image\/jpeg;base64,/);
  await page.reload();
  await page.locator("#preview-ornaments button").first().click();
  await expect(page.locator("#memory-photo")).toBeVisible();
  await expect(page.locator("#memory-caption")).toHaveText("一杯热可可的小纪念。");
  await page.locator("#edit-memory").click();
  await page.locator("#remove-ornament").click();
  await expect(page.locator("#preview-ornaments button").first()).not.toHaveAttribute("data-kind","photo");
  expect(writes).toEqual([]);expect(errors).toEqual([]);
});
test("charm and malicious note stay as text, invalid photos report an error", async ({page})=>{
  await page.goto("/");await page.locator("#decorate-tree").click();
  await page.locator("#ornament-photo").setInputFiles({name:"unsafe.svg",mimeType:"image/svg+xml",buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="window.injected=true"></svg>')});
  await expect(page.locator("#ornament-status")).toContainText("暂不支持");
  await page.locator("#ornament-type").selectOption("charm");
  await page.locator("#ornament-charm").selectOption("☕");
  await page.locator("#ornament-caption").fill('<img src=x onerror="window.injected=true">');
  await page.locator("#save-ornament").click();
  await page.locator('#tree-studio [data-close]').click();
  await page.locator("#preview-ornaments button").first().click();
  await expect(page.locator("#memory-charm")).toHaveText("☕");
  await expect(page.locator("#memory-caption")).toHaveText('<img src=x onerror="window.injected=true">');
  expect(await page.evaluate(()=>window.injected)).toBeUndefined();
});
test("photo greeting exports as a self-contained file for an offline friend", async ({page,browser},testInfo)=>{
  const {pathToFileURL}=require("node:url");
  await page.goto("/");
  const photo=await testPhoto(page);
  await page.locator("#decorate-tree").click();
  await page.locator("#ornament-photo").setInputFiles(photo);
  await expect(page.locator("#ornament-status")).toContainText("预览准备好了");
  await page.locator("#ornament-caption").fill("朋友，新年顺顺利利。");
  await page.locator("#save-ornament").click();
  const downloadPromise=page.waitForEvent("download");
  await page.locator("#export-tree").click();
  const download=await downloadPromise;
  const file=testInfo.outputPath("friend-tree.html");await download.saveAs(file);
  await expect(page.locator("#tree-export-status")).toContainText("已导出");
  const context=await browser.newContext({offline:true});
  const received=await context.newPage();
  const errors=[];received.on("pageerror",error=>errors.push(error.message));
  await received.goto(pathToFileURL(file).href);
  await expect(received.locator("#headline")).toContainText("一树好心情");
  await expect(received.locator("#preview-ornaments img")).toHaveCount(1);
  await received.locator("#preview-ornaments button").first().click();
  await expect(received.locator("#memory-caption")).toHaveText("朋友，新年顺顺利利。");
  await expect(received.locator("#memory-photo")).toBeVisible();
  await expect(received.locator("script[src]")).toHaveCount(0);
  await expect(received.locator('link[rel="stylesheet"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  await context.close();
});
test("mobile tree studio, photo ornaments and editor fit the screen",async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto("/");
  await page.locator("#decorate-tree").click();
  await expect(page.locator("#tree-studio")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator("#studio-ornaments button").nth(9).click();
  await page.locator("#ornament-type").selectOption("charm");
  await page.locator("#ornament-charm").selectOption("🎁");
  await page.locator("#save-ornament").click();
  await expect(page.locator("#studio-ornaments button").nth(9)).toHaveAttribute("data-kind","charm");
});
test("unavailable browser storage still permits decorating and explains backup",async({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException("No storage","QuotaExceededError");};});
  await page.goto("/");await page.locator("#decorate-tree").click();
  await page.locator("#ornament-type").selectOption("note");
  await page.locator("#ornament-caption").fill("每天开心。");
  await page.locator("#save-ornament").click();
  await expect(page.locator("#ornament-status")).toContainText("浏览器没能保存");
  await expect(page.locator("#preview-ornaments button").first()).toHaveAttribute("data-kind","note");
});
