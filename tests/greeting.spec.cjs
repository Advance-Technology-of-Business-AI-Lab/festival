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
  await expect(page.locator("#headline")).toContainText("新年的第一份心动");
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
  await expect(page.locator("#countdown")).toHaveText("新年快乐 ♡");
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
  await expect(page.locator("img")).toHaveCount(0);
  await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute("href",/puppets-20261226-4/);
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
