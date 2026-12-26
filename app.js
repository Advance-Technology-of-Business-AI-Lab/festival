"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const defaults = window.FESTIVAL_CONFIG || {};
  const params = new URLSearchParams(location.search);
  let theme = params.get("theme") === "newyear" ? "newyear" : params.get("theme") === "christmas" ? "christmas" : defaults.defaultTheme === "newyear" ? "newyear" : "christmas";
  let personal = {};
  try {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (location.hash.length < 16000) {
      for (const [key, max] of [["recipient",24],["sender",24],["message",1200]]) {
        const value = hash.get(key);
        if (value && value.trim()) personal[key] = value.trim().slice(0,max);
      }
    }
  } catch (_) { /* An invalid fragment uses the default greeting. */ }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  let frame = 0, last = 0, elapsed = 0, fireClock = 0;
  let w = innerWidth, h = innerHeight;
  let flakes = [], sparks = [];
  const canvas = $("sky"), ctx = canvas.getContext("2d");
  const wishes = ["愿你有好眠，也有好梦。","愿你的快乐，不止今天。","愿你所盼的好事，慢慢到来。","愿所有小愿望，都慢慢实现。","愿下一场雪，带来一点小惊喜。"];
  let wishIndex = 0;
  const recipient = () => personal.recipient || defaults.recipient || "你";
  function nextYear(now = new Date()) {
    return Number(new Intl.DateTimeFormat("en", {timeZone:"Asia/Shanghai",year:"numeric"}).format(now)) + 1;
  }
  function paintText() {
    document.querySelectorAll("[data-recipient]").forEach(el => el.textContent = recipient());
    document.querySelectorAll("[data-sender]").forEach(el => el.textContent = personal.sender || defaults.sender || "我");
    $("letter-body").textContent = personal.message || defaults[theme === "christmas" ? "christmasMessage" : "newyearMessage"] || "愿你平安喜乐，常有好心情。";
    $("letter-date").textContent = new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"long",day:"numeric"}).format(new Date());
  }
  function setTheme(value, updateURL) {
    theme = value; sparks = [];
    document.documentElement.dataset.theme = theme;
    $("christmas").setAttribute("aria-pressed", String(theme === "christmas"));
    $("newyear").setAttribute("aria-pressed", String(theme === "newyear"));
    $("headline").innerHTML = theme === "christmas" ? '这个冬天，<br>送你<span class="italic">一树好心情</span>。' : '新的一年，<br>愿<span class="italic">好事常来</span>。';
    $("intro").innerHTML = theme === "christmas" ? "很高兴这一年认识你。<br>挂一张照片，写一句祝福，给冬天留个小纪念。" : "感谢这一年的聊天、分享和小小的照顾。<br>新的一年，也祝你忙有所获，闲有所乐。";
    $("art-number").textContent = theme === "christmas" ? "25" : "01";
    $("art-month").textContent = theme === "christmas" ? "DECEMBER" : "JANUARY";
    $("art-caption").textContent = theme === "christmas" ? "点点树上的挂件，收藏今年的小美好。" : "愿新年的每一束烟花，都为你闪耀。";
    document.querySelector('meta[name="theme-color"]').content = theme === "christmas" ? "#401d28" : "#111e2c";
    document.title = (theme === "christmas" ? "圣诞快乐" : "新年快乐") + "，" + recipient() + " ✦";
    if (updateURL) { const url = new URL(location.href); url.searchParams.set("theme",theme); history.replaceState(null,"",url); }
    paintText(); tick();
    if (paused) draw(0);
  }
  function tick() {
    const now = new Date();
    const currentYear = nextYear(now) - 1;
    const januaryFirst = new Date(currentYear + "-01-01T00:00:00+08:00").getTime();
    const inNewYearDay = now.getTime() >= januaryFirst && now.getTime() < januaryFirst + 86400000;
    const year = inNewYearDay ? currentYear : currentYear + 1;
    $("year-number").textContent = year;
    if (inNewYearDay) {
      $("countdown-label").textContent = "我们一起迎来了 " + year;
      $("countdown").textContent = "新年快乐 ✦";
      return;
    }
    const left = Math.max(0, new Date(year + "-01-01T00:00:00+08:00").getTime() - now.getTime());
    const seconds = Math.floor(left / 1000);
    const units = [[Math.floor(seconds/86400),"天"],[Math.floor(seconds/3600)%24,"时"],[Math.floor(seconds/60)%60,"分"],[seconds%60,"秒"]];
    $("countdown-label").textContent = "距离一起迎接 " + year;
    $("countdown").replaceChildren(...units.map(([value,label]) => {
      const span = document.createElement("span");
      const b = document.createElement("b"); b.textContent = String(value).padStart(2,"0");
      const small = document.createElement("small"); small.textContent = label;
      span.append(b,small); return span;
    }));
  }
  function resize() {
    w = innerWidth; h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1,2);
    canvas.width = w*dpr; canvas.height = h*dpr;
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    flakes = Array.from({length:Math.min(85,Math.floor(w/15))},() => ({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.5+.4,s:Math.random()*16+9,a:Math.random()*.5+.15}));
    if (paused) draw(0);
  }
  function burst(x,y) {
    if (!ctx || paused) return;
    const color = ["#e5c38d","#e9a6ae","#efdfb6","#a8c8c8"][Math.floor(Math.random()*4)];
    for (let i=0;i<48;i++) {
      const angle = i/48*Math.PI*2, speed = 25+Math.random()*95;
      sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.8,color});
    }
    if (sparks.length > 420) sparks.splice(0,sparks.length-420);
  }
  function draw(dt) {
    if (!ctx) return;
    ctx.clearRect(0,0,w,h);
    if (theme === "christmas") {
      for (const f of flakes) {
        f.y = (f.y + f.s*dt)%(h+5); f.x = (f.x + Math.sin(elapsed*.5 + f.y/120)*dt*5 + w)%w;
        ctx.globalAlpha=f.a;ctx.fillStyle="#f9efdf";ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();
      }
    } else {
      for (const f of flakes) {
        ctx.globalAlpha=f.a*(.6+.4*Math.sin(elapsed+f.x));ctx.fillStyle="#e5c38d";ctx.fillRect(f.x,f.y,f.r,f.r);
      }
      fireClock += dt;
      if (fireClock > 2.6) { fireClock=0; burst(w*(.15+Math.random()*.7),h*(.1+Math.random()*.4)); }
    }
    sparks = sparks.filter(p => p.life > 0);
    for (const p of sparks) {
      p.life -= dt; p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=20*dt;
      ctx.globalAlpha=Math.max(0,p.life/1.8);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.6,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function animate(time) {
    if (paused || document.hidden) { frame=0; return; }
    const dt = last ? Math.min((time-last)/1000,.05) : 0; last=time;elapsed+=dt;draw(dt);frame=requestAnimationFrame(animate);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);frame=0;last=0;
    document.documentElement.classList.toggle("paused",paused);
    if (!paused && !document.hidden) frame=requestAnimationFrame(animate);
    else { sparks=[];draw(0); }
  }
  let activeTransition = null;
  function finishTransition() {
    if (!activeTransition) return;
    const state = activeTransition;
    activeTransition = null;
    clearTimeout(state.midpoint);
    clearTimeout(state.fallback);
    state.animations.forEach(animation => animation.cancel());
    if (theme !== state.target) setTheme(state.target,true);
    $("holiday-transition").hidden = true;
    document.querySelector(".page").removeAttribute("aria-busy");
    $("christmas").disabled = false;
    $("newyear").disabled = false;
    $("transition-announcement").textContent = state.target === "christmas" ? "小朋友已送你回到圣诞。圣诞快乐！" : "圣诞老人已送你来到元旦。新年快乐！";
  }
  function switchWithStory(target) {
    if (activeTransition || target === theme) return;
    if (document.hidden || typeof $("holiday-runner").animate !== "function") {
      setTheme(target,true);
      return;
    }
    const layer = $("holiday-transition");
    const runner = $("holiday-runner");
    layer.dataset.destination = target;
    layer.dataset.actor = theme;
    layer.hidden = false;
    $("transition-kicker").textContent = theme === "christmas" ? "GOOD CHEER, FROM CHRISTMAS" : "WITH JOY, FROM NEW YEAR";
    $("transition-title").textContent = theme === "christmas" ? "圣诞老人，送你走进新的一年" : "带着新年的好运，跑回圣诞童话";
    $("transition-announcement").textContent = theme === "christmas" ? "圣诞老人搬着圣诞树，从左往右送你去元旦。" : "小朋友带着鞭炮，从右往左跑回圣诞。";
    document.querySelector(".page").setAttribute("aria-busy","true");
    $("christmas").disabled = true;
    $("newyear").disabled = true;
    const width = runner.getBoundingClientRect().width;
    const rightward = theme === "christmas";
    const start = rightward ? -width - 30 : innerWidth + 30;
    const end = rightward ? innerWidth + 30 : -width - 30;
    const duration = innerWidth < 600 ? 3000 : 3500;
    const animations = [];
    activeTransition = {target,animations,midpoint:null,fallback:null};
    animations.push(layer.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.84},{opacity:0}],{duration,fill:"both"}));
    animations.push(runner.animate([{transform:"translate3d("+start+"px,-38%,0)"},{transform:"translate3d("+end+"px,-38%,0)"}],{duration,easing:"cubic-bezier(.32,.05,.68,.95)",fill:"both"}));
    const wash = layer.querySelector(".transition-wash");
    animations.push(wash.animate([
      {clipPath:rightward?"inset(0 100% 0 0)":"inset(0 0 0 100%)"},
      {clipPath:"inset(0 0 0 0)",offset:.53},
      {clipPath:"inset(0 0 0 0)"}
    ],{duration,fill:"both"}));
    activeTransition.midpoint = setTimeout(()=>setTheme(target,true),duration*.54);
    activeTransition.fallback = setTimeout(finishTransition,duration+300);
    animations[1].finished.then(finishTransition,()=>{});
  }
  $("christmas").addEventListener("click",()=>switchWithStory("christmas"));
  $("newyear").addEventListener("click",()=>switchWithStory("newyear"));
  reduced.addEventListener("change",event=>{paused=event.matches;if(paused)finishTransition();syncMotion();});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){finishTransition();cancelAnimationFrame(frame);frame=0;last=0;}else syncMotion();
  });
  $("open-letter").addEventListener("click",()=>$("letter").showModal());
  document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>button.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach(dialog=>dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}}));
  $("celebrate").addEventListener("click",()=>{
    $("wish").textContent=wishes[wishIndex++%wishes.length];
    burst(w*.65,h*.3);burst(w*.4,h*.2);
  });
  $("customize").addEventListener("click",()=>{
    $("recipient").value=recipient();$("sender").value=personal.sender||defaults.sender||"我";
    $("message").value=personal.message||defaults[theme==="christmas"?"christmasMessage":"newyearMessage"]||"节日快乐！";
    $("share-result").hidden=true;$("copy-status").textContent="";$("editor").showModal();
  });
  $("custom-form").addEventListener("submit",e=>{
    e.preventDefault();
    const recipientValue=$("recipient").value.trim(),senderValue=$("sender").value.trim(),messageValue=$("message").value.trim();
    if(!recipientValue||!senderValue||!messageValue){$("copy-status").textContent="请填写称呼、落款和祝福语。";$("share-result").hidden=false;return;}
    personal={recipient:recipientValue.slice(0,24),sender:senderValue.slice(0,24),message:messageValue.slice(0,1200)};
    const url=new URL(location.href);url.searchParams.set("theme",theme);url.hash=new URLSearchParams(personal).toString();
    history.replaceState(null,"",url);$("share-link").value=url.href;$("share-result").hidden=false;
    setTheme(theme,false);
  });
  $("copy-link").addEventListener("click",async()=>{
    try { await navigator.clipboard.writeText($("share-link").value);$("copy-status").textContent="文字祝福链接已复制。照片树请导出祝福文件。"; }
    catch(_){$("share-link").focus();$("share-link").select();$("copy-status").textContent="请长按或按 Ctrl/Cmd+C 复制上方链接。";}
  });
  addEventListener("resize",()=>{if(innerWidth!==w)finishTransition();resize();});
  resize();setTheme(theme,false);syncMotion();setInterval(tick,1000);
})();