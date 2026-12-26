const { test, expect } = require("@playwright/test");
test.beforeEach(async({context})=>{
  await context.route("**/tree.public.json*",route=>{
    if(new URL(route.request().url()).hostname==="api.github.com")return route.fallback();
    return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({version:1,revision:"initial-public-tree",updatedAt:null,ornaments:Array(10).fill(null)})});
  });
});
test("both storybook themes, letter and wishes", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
  await expect(page.locator(".christmas-world")).toBeVisible();
  await expect(page.locator("img[src]")).toHaveCount(0);
  await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute("href",/public-tree-20261226-7/);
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
  await page.goto("/?manage=1");
  await capture("REVIEW_CHRISTMAS");
  await page.locator("#newyear").click();
  await page.waitForTimeout(1500);
  await expect(page.locator("#holiday-transition")).toBeVisible();
  await capture("REVIEW_CROSSING");
  await expect(page.locator("#holiday-transition")).not.toBeVisible({timeout:5000});
  await capture("REVIEW_NEWYEAR");
  await page.setViewportSize({width:390,height:844});
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");await page.locator("#decorate-tree").click();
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
  await page.goto("/?manage=1");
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
  await page.setViewportSize({width:390,height:844});await page.goto("/?manage=1");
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
  await page.goto("/?manage=1");await page.locator("#decorate-tree").click();
  await page.locator("#ornament-type").selectOption("note");
  await page.locator("#ornament-caption").fill("每天开心。");
  await page.locator("#save-ornament").click();
  await expect(page.locator("#ornament-status")).toContainText("浏览器没能保存");
  await expect(page.locator("#preview-ornaments button").first()).toHaveAttribute("data-kind","note");
});

const GITHUB_API="https://api.github.com/repos/Advance-Technology-of-Business-AI-Lab/festival";
const publicSeed=()=>({version:1,revision:"initial-public-tree",updatedAt:null,ornaments:Array(10).fill(null)});
async function servePublic(context,state){
  await context.route("**/tree.public.json*",async route=>{
    if(new URL(route.request().url()).hostname==="api.github.com")return route.fallback();
    await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(state.value)});
  });
}
async function mockGitHub(page,state,options={}){
  const calls=[];
  await page.route(GITHUB_API+"**",async route=>{
    const request=route.request(),headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Authorization,Content-Type,Accept,X-GitHub-Api-Version","Access-Control-Allow-Methods":"GET,PUT,OPTIONS"};
    if(request.method()==="OPTIONS")return route.fulfill({status:204,headers});
    calls.push({method:request.method(),url:request.url(),authorization:request.headers().authorization,accept:request.headers().accept,body:request.postDataJSON()});
    const reply=(status,value)=>route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(value)});
    if(options.denied)return reply(403,{message:"Forbidden"});
    if(request.method()==="PUT"){
      if(options.delay)await new Promise(resolve=>setTimeout(resolve,options.delay));
      if(options.conflict)return reply(409,{message:"Conflict"});
      const body=request.postDataJSON();
      state.value=JSON.parse(Buffer.from(body.content,"base64").toString("utf8"));
      return reply(200,{commit:{sha:"test-commit"},content:{sha:"test-new-blob"}});
    }
    if(new URL(request.url()).pathname.endsWith("/festival"))return reply(200,{permissions:{push:true}});
    const remote={...state.value,...(options.remoteRevision?{revision:options.remoteRevision}:{})};
    if(request.headers().accept.includes("raw"))return reply(200,remote);
    return reply(200,{sha:"test-current-blob",encoding:options.raw?"none":"base64",content:options.raw?"":Buffer.from(JSON.stringify(remote),"utf8").toString("base64")});
  });
  return calls;
}
async function preparePublicNote(page,caption="给大家的一份节日祝福"){
  await page.goto("/?manage=1");
  await page.locator("#decorate-tree").click();
  await page.locator("#ornament-type").selectOption("note");
  await page.locator("#ornament-caption").fill(caption);
  await page.locator("#save-ornament").click();
}
test("visitors load the same published tree and ignore old private drafts",async({browser})=>{
  const state={value:publicSeed()};state.value.ornaments[0]={kind:"note",caption:"所有人能看见的祝福"};
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
  for(const context of contexts){
    await servePublic(context,state);
    await context.addInitScript(()=>localStorage.setItem("festival.friend-tree.v1.default",JSON.stringify({version:1,ornaments:[{kind:"note",caption:"不应出现在访客页的私人草稿"}]})));
    const page=await context.newPage();await page.goto("http://127.0.0.1:8000/");
    await expect(page.locator("#preview-ornaments button").first()).toHaveAttribute("data-kind","note");
    await page.locator("#preview-ornaments button").first().click();
    await expect(page.locator("#memory-caption")).toHaveText("所有人能看见的祝福");
    await expect(page.locator("#edit-memory")).not.toBeVisible();
    await page.locator('#ornament-viewer [data-close]').click();
    await page.locator("#decorate-tree").click();
    await expect(page.locator("#ornament-form")).not.toBeVisible();
    await expect(page.locator("#publish-tree")).not.toBeVisible();
    await context.close();
  }
});
test("publishing uploads a photo once, clears credentials, and a new visitor sees it",async({page,context,browser})=>{
  const state={value:publicSeed()};await servePublic(context,state);const calls=await mockGitHub(page,state,{raw:true,delay:200});
  await page.goto("/?manage=1");const photo=await testPhoto(page);
  await page.locator("#decorate-tree").click();
  await page.locator("#ornament-photo").setInputFiles(photo);
  await expect(page.locator("#ornament-status")).toContainText("预览准备好了");
  await page.locator("#ornament-caption").fill("公开照片的小纪念");await page.locator("#save-ornament").click();
  await page.locator("#publish-tree").click();
  await page.locator("#github-publish-token").fill("TEST_ONLY_NOT_A_REAL_CREDENTIAL");
  await page.locator("#confirm-public-publish").click();
  await page.locator("#public-publish-form").evaluate(form=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  await expect(page.locator("#public-tree-status")).toContainText("已上线");
  const writes=calls.filter(call=>call.method==="PUT");
  expect(writes).toHaveLength(1);expect(writes[0].body.sha).toBe("test-current-blob");
  expect(writes[0].body.branch).toBe("main");
  expect(writes[0].accept).toBe("application/vnd.github+json");
  expect(calls.find(call=>new URL(call.url).pathname.endsWith("/festival")).accept).toBe("application/vnd.github+json");
  expect(state.value.ornaments[0].kind).toBe("photo");
  expect(JSON.stringify(state.value)).not.toContain("TEST_ONLY_NOT_A_REAL_CREDENTIAL");
  await expect(page.locator("#github-publish-token")).toHaveValue("");
  expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage))+JSON.stringify(Object.entries(sessionStorage)))).not.toContain("TEST_ONLY_NOT_A_REAL_CREDENTIAL");
  const viewer=await browser.newContext();await servePublic(viewer,state);
  const other=await viewer.newPage();await other.goto("http://127.0.0.1:8000/");
  await expect(other.locator("#preview-ornaments img")).toHaveCount(1);
  await other.locator("#preview-ornaments button").first().click();
  await expect(other.locator("#memory-caption")).toHaveText("公开照片的小纪念");
  await expect(other.locator("#memory-photo")).toBeVisible();await viewer.close();
});
test("permission denial preserves the draft and performs no write",async({page,context})=>{
  const state={value:publicSeed()};await servePublic(context,state);const calls=await mockGitHub(page,state,{denied:true});
  await preparePublicNote(page,"不能丢失的草稿");
  await page.locator("#publish-tree").click();await page.locator("#github-publish-token").fill("TEST_ONLY_DENIED");
  await page.locator("#confirm-public-publish").click();
  await expect(page.locator("#public-publish-error")).toContainText("拒绝");
  expect(calls.filter(call=>call.method==="PUT")).toHaveLength(0);
  expect(state.value.ornaments[0]).toBeNull();
  expect(await page.evaluate(()=>localStorage.getItem("festival.friend-tree.v1.default"))).toContain("不能丢失的草稿");
  await expect(page.locator("#github-publish-token")).toHaveValue("");
});
test("a newer repository revision is never overwritten",async({page,context})=>{
  const state={value:publicSeed()};await servePublic(context,state);const calls=await mockGitHub(page,state,{remoteRevision:"someone-published-a-newer-tree"});
  await preparePublicNote(page);await page.locator("#publish-tree").click();
  await page.locator("#github-publish-token").fill("TEST_ONLY_CONFLICT");await page.locator("#confirm-public-publish").click();
  await expect(page.locator("#public-publish-error")).toContainText("已有更新");
  expect(calls.filter(call=>call.method==="PUT")).toHaveLength(0);
  expect(await page.evaluate(()=>localStorage.getItem("festival.friend-tree.v1.default"))).toContain("给大家的一份节日祝福");
});
test("a GitHub SHA conflict keeps the draft and does not claim publication",async({page,context})=>{
  const state={value:publicSeed()};await servePublic(context,state);const calls=await mockGitHub(page,state,{conflict:true});
  await preparePublicNote(page);await page.locator("#publish-tree").click();
  await page.locator("#github-publish-token").fill("TEST_ONLY_SHA_CONFLICT");await page.locator("#confirm-public-publish").click();
  await expect(page.locator("#public-publish-error")).toContainText("草稿已保留");
  expect(calls.filter(call=>call.method==="PUT")).toHaveLength(1);
  await expect(page.locator("#public-tree-status")).not.toContainText("已上线");
  expect(state.value.ornaments[0]).toBeNull();
});
