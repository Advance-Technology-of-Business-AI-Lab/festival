"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const positions = [[50,29],[39,46],[61,46],[33,61],[50,61],[67,61],[24,77],[41,77],[59,77],[76,77]];
  const charms = ["⭐","🎁","🔔","❄️","☕","🍪","🧣","🎄"];
  const photoPattern = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  const makeId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  const cleanItem = item => {
    if (!item || typeof item !== "object") return null;
    const caption = typeof item.caption === "string" ? item.caption.slice(0,120) : "";
    if (item.kind === "photo" && typeof item.photo === "string" && item.photo.length <= 180000 && photoPattern.test(item.photo)) return {kind:"photo",photo:item.photo,caption};
    if (item.kind === "note" && caption.trim()) return {kind:"note",caption};
    if (item.kind === "charm" && charms.includes(item.charm)) return {kind:"charm",charm:item.charm,caption};
    return null;
  };
  let embedded = null;
  try {
    const raw = $("tree-payload").textContent;
    if (raw && raw.length < 2200000) embedded = JSON.parse(raw);
  } catch (_) {}
  const treeId = embedded && typeof embedded.id === "string" && /^[\w-]{1,80}$/.test(embedded.id) ? embedded.id : "default";
  const storageKey = "festival.friend-tree.v1."+treeId;
  let items = Array.from({length:10}, (_,i) => cleanItem(embedded?.ornaments?.[i]));
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (stored?.version === 1 && Array.isArray(stored.ornaments)) items = Array.from({length:10},(_,i)=>cleanItem(stored.ornaments[i]));
  } catch (_) {}
  let selected = 0, draftPhoto = "", loading = false, selectionToken = 0;
  const saveLocal = () => {
    try { localStorage.setItem(storageKey,JSON.stringify({version:1,ornaments:items})); return true; }
    catch (_) { return false; }
  };
  function renderSlots() {
    for (const [rootId,editable] of [["preview-ornaments",false],["studio-ornaments",true]]) {
      const root=$(rootId);root.replaceChildren();
      positions.forEach(([x,y],index)=>{
        const item=items[index],button=document.createElement("button");
        button.type="button";button.className="tree-ornament"+(item?" filled":"")+(editable&&selected===index?" selected":"");
        if(item)button.dataset.kind=item.kind;
        button.style.left=x+"%";button.style.top=y+"%";button.dataset.slot=String(index);
        button.setAttribute("aria-label","第 "+(index+1)+" 个挂点："+(item?(item.kind==="photo"?"查看照片":item.kind==="note"?"查看留言":"查看小挂件"):"添加照片或祝福"));
        if(editable)button.setAttribute("aria-pressed",String(selected===index));
        if(item?.kind==="photo"){
          const img=document.createElement("img");img.src=item.photo;img.alt="照片挂件 "+(index+1);button.append(img);
        } else {
          const span=document.createElement("span");span.textContent=item?.kind==="note"?"✉":item?.kind==="charm"?item.charm:"+";
          button.append(span);
        }
        button.addEventListener("click",()=>editable?selectSlot(index,true):item?openMemory(index):openStudio(index));
        root.append(button);
      });
    }
  }
  function typeFields() {
    const kind=$("ornament-type").value;
    $("photo-fields").hidden=kind!=="photo";
    $("charm-fields").hidden=kind!=="charm";
    $("ornament-caption-label").textContent=kind==="photo"?"给照片配句话（可不填）":kind==="note"?"想留下哪句话？":"给小挂件配句话（可不填）";
    $("ornament-caption").required=kind==="note";
    $("photo-preview-wrap").hidden=!draftPhoto;
    if(draftPhoto)$("ornament-preview").src=draftPhoto;else $("ornament-preview").removeAttribute("src");
  }
  function selectSlot(index,scrollToForm=false) {
    selected=index;selectionToken++;loading=false;$("save-ornament").disabled=false;
    const item=items[index];
    draftPhoto=item?.kind==="photo"?item.photo:"";
    $("ornament-type").value=item?.kind||"photo";
    $("ornament-charm").value=item?.charm||charms[index%charms.length];
    $("ornament-caption").value=item?.caption||"";
    $("ornament-photo").value="";
    $("remove-ornament").disabled=!item;
    $("slot-heading").textContent="正在装饰第 "+(index+1)+" 个挂点";
    $("ornament-status").textContent="";
    typeFields();renderSlots();
    if(scrollToForm&&innerWidth<=700)$("ornament-form").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
  }
  function openStudio(index=0) {
    if($("ornament-viewer").open)$("ornament-viewer").close();
    if(!$("tree-studio").open)$("tree-studio").showModal();
    selectSlot(index);
  }
  function openMemory(index) {
    selected=index;const item=items[index];if(!item)return;
    $("memory-photo").hidden=item.kind!=="photo";
    if(item.kind==="photo")$("memory-photo").src=item.photo;else $("memory-photo").removeAttribute("src");
    $("memory-charm").hidden=item.kind==="photo";
    $("memory-charm").textContent=item.kind==="note"?"✉":item.charm||"";
    $("memory-caption").textContent=item.caption||"一份小小的好心情，挂在这里。";
    $("ornament-view-title").textContent="第 "+(index+1)+" 份小纪念";
    $("ornament-viewer").showModal();
  }
  async function preparePhoto(file) {
    const allowed=["image/jpeg","image/png","image/webp","image/gif","image/avif","image/bmp"];
    if(!allowed.includes(file.type))throw new Error("暂不支持这种照片，请选择 JPG、PNG 或 WebP 等常见图片。");
    if(file.size>15*1024*1024)throw new Error("照片有点大，请选择 15 MB 以内的图片。");
    const objectURL=URL.createObjectURL(file),img=new Image();
    try {
      img.src=objectURL;await img.decode();
      if(!img.naturalWidth||!img.naturalHeight)throw new Error("无法读取这张照片，请换一张试试。");
      const canvas=document.createElement("canvas");canvas.width=384;canvas.height=384;
      const ctx=canvas.getContext("2d");if(!ctx)throw new Error("当前浏览器暂时无法处理照片。");
      ctx.fillStyle="#fff8ee";ctx.fillRect(0,0,384,384);
      const side=Math.min(img.naturalWidth,img.naturalHeight);
      ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,384,384);
      let quality=.84,data=canvas.toDataURL("image/jpeg",quality);
      while(data.length>170000&&quality>.35){quality-=.1;data=canvas.toDataURL("image/jpeg",quality);}
      if(data.length>180000)throw new Error("这张照片暂时处理不了，请换一张较小的照片。");
      return data;
    } finally { URL.revokeObjectURL(objectURL); }
  }
  $("ornament-photo").addEventListener("change",async()=>{
    const file=$("ornament-photo").files[0];if(!file)return;
    const token=++selectionToken;loading=true;$("save-ornament").disabled=true;
    $("ornament-status").textContent="正在把照片做成小挂件…";
    try {
      const photo=await preparePhoto(file);if(token!==selectionToken)return;
      draftPhoto=photo;typeFields();$("ornament-status").textContent="预览准备好了，点击「挂到树上」即可保存。";
    } catch(error) { if(token===selectionToken)$("ornament-status").textContent=error.message||"照片读取失败，请换一张。"; }
    finally { if(token===selectionToken){loading=false;$("save-ornament").disabled=false;} }
  });
  $("ornament-type").addEventListener("change",typeFields);
  $("ornament-form").addEventListener("submit",event=>{
    event.preventDefault();if(loading)return;
    const kind=$("ornament-type").value,caption=$("ornament-caption").value.trim().slice(0,120);
    if(kind==="photo"&&!draftPhoto){$("ornament-status").textContent="先选一张照片，再把它挂上去。";return;}
    if(kind==="note"&&!caption){$("ornament-status").textContent="写一句想留下的话吧。";return;}
    items[selected]=cleanItem({kind,caption,photo:draftPhoto,charm:$("ornament-charm").value});
    const persisted=saveLocal();renderSlots();$("remove-ornament").disabled=false;
    $("ornament-status").textContent=persisted?"已经挂好，也保存在这台设备上了。":"已经挂好，但浏览器没能保存。请导出祝福文件备份。";
  });
  $("remove-ornament").addEventListener("click",()=>{
    items[selected]=null;const persisted=saveLocal();selectSlot(selected);
    $("ornament-status").textContent=persisted?"这个挂点空出来啦，可以换个新内容。":"已取下；浏览器暂时无法保存，请导出祝福文件备份。";
  });
  $("open-tree").addEventListener("click",()=>openStudio(0));
  $("decorate-tree").addEventListener("click",()=>openStudio(0));
  $("edit-memory").addEventListener("click",()=>openStudio(selected));
  const safeJSON = value => JSON.stringify(value).replace(/</g,"\\u003c");
  async function exportGreeting() {
    const exportButton=$("export-tree");
    exportButton.disabled=true;$("tree-export-status").textContent="正在把照片、祝福和互动效果一起装进文件…";
    try {
      const scripts=Array.from(document.querySelectorAll("script")).filter(node=>!node.type||node.type==="text/javascript");
      const scriptSources=await Promise.all(scripts.map(async(node,index)=>{
        const name=node.dataset.source||(node.src?new URL(node.src,location.href).pathname.split("/").pop():"script-"+index);
        let source=node.textContent;
        if(node.src){const response=await fetch(node.src);if(!response.ok)throw new Error("暂时没能打包页面，请联网后再试。");source=await response.text();}
        return {name,source};
      }));
      const sheets=Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
      const styles=await Promise.all(sheets.map(async node=>{const response=await fetch(node.href);if(!response.ok)throw new Error("暂时没能打包样式，请联网后再试。");return response.text();}));
      const root=document.documentElement.cloneNode(true);
      root.querySelectorAll("dialog[open]").forEach(node=>node.removeAttribute("open"));
      root.querySelectorAll("script").forEach(node=>{if(node.id!=="tree-payload")node.remove();});
      root.querySelectorAll('link[rel="stylesheet"]').forEach((node,index)=>{const style=document.createElement("style");style.textContent=styles[index];node.replaceWith(style);});
      root.querySelectorAll('link[rel="icon"]').forEach(node=>node.remove());
      const payload=root.querySelector("#tree-payload");
      payload.textContent=safeJSON({version:1,id:makeId(),ornaments:items});
      for(const id of ["preview-ornaments","studio-ornaments"]){root.querySelector("#"+id).replaceChildren();}
      for(const id of ["ornament-preview","memory-photo"]){const node=root.querySelector("#"+id);node.removeAttribute("src");}
      root.querySelector("#photo-preview-wrap").hidden=true;
      root.querySelector("#holiday-transition").hidden=true;
      root.querySelector(".page").removeAttribute("aria-busy");
      for(const id of ["christmas","newyear","save-ornament","export-tree"]){root.querySelector("#"+id).removeAttribute("disabled");}
      for(const id of ["tree-export-status","ornament-status","transition-announcement","copy-status"]){root.querySelector("#"+id).textContent="";}
      const greeting={
        recipient:document.querySelector("[data-recipient]")?.textContent||"朋友",
        sender:document.querySelector("[data-sender]")?.textContent||"我",
        defaultTheme:document.documentElement.dataset.theme
      };
      const shared=new URLSearchParams(location.hash.slice(1)),message=shared.get("message");
      if(message){greeting.christmasMessage=message.slice(0,1200);greeting.newyearMessage=message.slice(0,1200);}
      for(const entry of scriptSources){
        const node=document.createElement("script");node.dataset.source=entry.name;
        let source=entry.source;
        if(entry.name==="config.js")source+="\nObject.assign(window.FESTIVAL_CONFIG,"+safeJSON(greeting)+");";
        node.textContent=source.replace(/<\/script/gi,"<\\/script");
        root.querySelector("body").append(node);
      }
      const content="<!doctype html>\n"+root.outerHTML;
      const blob=new Blob([content],{type:"text/html;charset=utf-8"});
      const url=URL.createObjectURL(blob),link=document.createElement("a");
      link.href=url;link.download="冬日友谊树.html";document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      $("tree-export-status").textContent="已导出「冬日友谊树.html」。把文件发给朋友，用浏览器打开就能看到照片和祝福。";
    } catch(error) { $("tree-export-status").textContent=error.message||"暂时没能导出，请稍后重试。"; }
    finally {exportButton.disabled=false;}
  }
  $("export-tree").addEventListener("click",exportGreeting);
  $("ornament-status").textContent="";$("tree-export-status").textContent="";
  renderSlots();
})();