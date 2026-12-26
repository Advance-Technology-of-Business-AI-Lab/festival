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
  const isStandalone = location.protocol === "file:" || !!embedded;
  const canEdit = isStandalone || new URLSearchParams(location.search).get("manage") === "1";
  const repoAPI = "https://api.github.com/repos/Advance-Technology-of-Business-AI-Lab/festival";
  const publicPath = "/contents/tree.public.json";
  let publishedRevision = null, editingBaseRevision = null, draftCounter = 0, publishedItems = Array(10).fill(null), hasDraft = false, publishBusy = false, loadSequence = 0;
  const treeId = embedded && typeof embedded.id === "string" && /^[\w-]{1,80}$/.test(embedded.id) ? embedded.id : "default";
  const storageKey = "festival.friend-tree.v1."+treeId;
  let items = Array.from({length:10}, (_,i) => cleanItem(embedded?.ornaments?.[i]));
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (canEdit && stored?.version === 1 && Array.isArray(stored.ornaments)) { items = Array.from({length:10},(_,i)=>cleanItem(stored.ornaments[i])); hasDraft = stored.isDraft !== false; editingBaseRevision = typeof stored.baseRevision === "string" ? stored.baseRevision : null; }
  } catch (_) {}
  let selected = 0, draftPhoto = "", loading = false, selectionToken = 0;
  const saveLocal = () => {
    hasDraft = true; draftCounter++;
    try { localStorage.setItem(storageKey,JSON.stringify({version:1,ornaments:items,isDraft:true,baseRevision:editingBaseRevision})); return true; }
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
        if(editable && canEdit)button.setAttribute("aria-pressed",String(selected===index));
        if(!canEdit&&!item){button.disabled=true;button.setAttribute("aria-label","第 "+(index+1)+" 个挂点：等待主人挂上祝福");}
        if(item?.kind==="photo"){
          const img=document.createElement("img");img.src=item.photo;img.alt="照片挂件 "+(index+1);button.append(img);
        } else {
          const span=document.createElement("span");span.textContent=item?.kind==="note"?"✉":item?.kind==="charm"?item.charm:canEdit?"+":"✦";
          button.append(span);
        }
        button.addEventListener("click",()=>editable&&canEdit?selectSlot(index,true):item?openMemory(index):openStudio(index));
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
    if(canEdit)selectSlot(index);else renderSlots();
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
    event.preventDefault();if(loading||!canEdit)return;
    const kind=$("ornament-type").value,caption=$("ornament-caption").value.trim().slice(0,120);
    if(kind==="photo"&&!draftPhoto){$("ornament-status").textContent="先选一张照片，再把它挂上去。";return;}
    if(kind==="note"&&!caption){$("ornament-status").textContent="写一句想留下的话吧。";return;}
    items[selected]=cleanItem({kind,caption,photo:draftPhoto,charm:$("ornament-charm").value});
    const persisted=saveLocal();renderSlots();$("remove-ornament").disabled=false;
    $("ornament-status").textContent=persisted?"草稿已经挂好，点击「公开发布」后所有人才能看到。":"草稿已经挂好，但浏览器没能保存。请先发布，或导出备份。";
  });
  $("remove-ornament").addEventListener("click",()=>{
    if(!canEdit)return;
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
      root.querySelector("#github-publish-token").value="";
      root.querySelector("#github-publish-token").removeAttribute("value");
      root.querySelector(".wordmark").setAttribute("href","#");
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

  const publicFile = () => new URL("./tree.public.json",location.href);
  function parsePublic(raw) {
    if(typeof raw!=="string"||raw.length>2200000)throw new Error("公开内容暂时无法读取，请刷新重试。");
    const data=JSON.parse(raw);
    if(data?.version!==1||!Array.isArray(data.ornaments)||data.ornaments.length!==10||typeof data.revision!=="string"||data.revision.length>120)throw new Error("公开照片树的数据格式不正确。");
    return {revision:data.revision,ornaments:Array.from({length:10},(_,index)=>cleanItem(data.ornaments[index]))};
  }
  async function loadPublic(expectedRevision=null) {
    if(isStandalone)return false;
    const request=++loadSequence,url=publicFile();url.searchParams.set("fresh",Date.now().toString(36));
    try {
      const response=await fetch(url,{cache:"no-store",credentials:"omit"});
      if(!response.ok)throw new Error("公开照片暂时没有加载成功，可以稍后刷新。");
      const data=parsePublic(await response.text());
      if(request!==loadSequence)return false;
      if(expectedRevision&&data.revision!==expectedRevision)return false;
      publishedRevision=data.revision;publishedItems=data.ornaments;
      if(editingBaseRevision===null||!hasDraft)editingBaseRevision=data.revision;
      if(!canEdit||!hasDraft){items=data.ornaments.map(cleanItem);renderSlots();}
      if(!canEdit)$("public-tree-status").textContent=data.ornaments.some(Boolean)?"已展示主人公开发布的照片和祝福。":"主人还在准备照片和祝福，稍后再来看看吧。";
      return true;
    } catch(error) {
      if(!expectedRevision&&request===loadSequence)$("public-tree-status").textContent=error.message||"公开照片暂时没有加载成功。";
      return false;
    }
  }
  function configureSharing() {
    $("ornament-form").hidden=!canEdit;
    $("edit-memory").hidden=!canEdit;
    $("publish-tree").hidden=!canEdit||isStandalone;
    $("reload-public-tree").hidden=!canEdit||isStandalone;
    $("manage-tree-link").hidden=canEdit||isStandalone;
    $("tree-studio").classList.toggle("readonly",!canEdit);
    if(!canEdit){
      $("tree-studio-title").textContent="圣诞树上的小纪念";
      document.querySelector(".studio-heading>p:last-child").textContent="点开照片或留言，看看树上的节日小惊喜。";
      $("open-tree").textContent="放大看照片";
      $("decorate-tree").textContent="打开照片圣诞树 ↗";
      $("tree-sharing-hint").textContent="这里展示主人已发布的内容，所有访客看到同一棵树。";
    } else if(isStandalone) {
      $("tree-sharing-hint").textContent="这是独立祝福文件。编辑后可以再次导出；更新网站请返回在线管理页发布。";
    } else {
      $("tree-sharing-hint").textContent="你正在编辑草稿。点击「公开发布」后，所有人打开原链接就能看到。发布通常需要一两分钟。";
      $("decorate-tree").textContent="装饰并发布圣诞树 ↗";
      $("public-tree-status").textContent=hasDraft?"已恢复这台设备上的草稿；尚未公开的修改不会出现在访客页面。":"上传照片或写好留言后，点击「公开发布」。";
    }
  }
  $("reload-public-tree").addEventListener("click",async()=>{
    if(!canEdit||publishBusy)return;
    if(!await loadPublic())return;
    items=publishedItems.map(cleanItem);editingBaseRevision=publishedRevision;hasDraft=false;draftCounter++;
    try{localStorage.setItem(storageKey,JSON.stringify({version:1,ornaments:items,isDraft:false,baseRevision:editingBaseRevision}));}catch(_){}
    selectSlot(0);$("public-tree-status").textContent="已载入当前公开版本，可以在它的基础上编辑。";
  });
  $("publish-tree").addEventListener("click",()=>{
    if(!canEdit||isStandalone||publishBusy)return;
    $("public-publish-error").textContent="";$("github-publish-token").value="";
    $("publish-dialog").showModal();
  });
  $("publish-dialog").addEventListener("close",()=>{$("github-publish-token").value="";});
  const authError = status => status===401?"发布令牌无效或已过期，请重新填写。":status===403?"GitHub 拒绝发布。请检查令牌是否已获组织批准，且仅为 festival 授予 Contents 读写权限。":status===409||status===422?"公开内容已发生变化或 GitHub 拒绝了本次更新。草稿已保留，请载入最新版本后再发布。":status===404?"令牌无法访问 festival 仓库或公开数据文件，请检查仓库授权。":"GitHub 暂时无法完成发布，请稍后重试。";
  async function apiRequest(path,token,options={}) {
    const response=await fetch(repoAPI+path,{
      method:options.method||"GET",redirect:"error",credentials:"omit",cache:"no-store",
      headers:{"Accept":options.raw?"application/vnd.github.raw+json":(!options.method&&path.startsWith(publicPath)?"application/vnd.github.object+json":"application/vnd.github+json"),"Authorization":"Bearer "+token,"X-GitHub-Api-Version":"2026-03-10",...(options.body?{"Content-Type":"application/json"}:{})},
      ...(options.body?{body:JSON.stringify(options.body)}:{})
    });
    if(!response.ok)throw new Error(authError(response.status));
    return options.raw?response.text():response.json();
  }
  const utf8Base64 = text => {
    const bytes=new TextEncoder().encode(text);let binary="";
    for(let offset=0;offset<bytes.length;offset+=32768)binary+=String.fromCharCode(...bytes.subarray(offset,offset+32768));
    return btoa(binary);
  };
  function decodeBase64(text) {
    const binary=atob(text.replace(/\s/g,"")),bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  async function waitForPublic(revision,submittedCounter) {
    for(let attempt=0;attempt<30;attempt++){
      if(await loadPublic(revision)){
        if(draftCounter===submittedCounter){
          hasDraft=false;items=publishedItems.map(cleanItem);editingBaseRevision=revision;renderSlots();
          try{localStorage.setItem(storageKey,JSON.stringify({version:1,ornaments:items,isDraft:false,baseRevision:revision}));}catch(_){}
        }
        $("public-tree-status").textContent="已上线！所有人打开原链接，都能看到刚刚发布的照片树。"+(hasDraft?"你之后的修改仍是草稿。":"");
        return;
      }
      await new Promise(resolve=>setTimeout(resolve,6000));
    }
    $("public-tree-status").textContent="内容已提交，网站仍在更新。请稍后刷新查看，或到仓库 Actions 检查部署状态。草稿已保留，无需重复提交。";
  }
  $("public-publish-form").addEventListener("submit",async event=>{
    event.preventDefault();if(!canEdit||isStandalone||publishBusy)return;
    let token=$("github-publish-token").value.trim();$("github-publish-token").value="";
    if(!token){$("public-publish-error").textContent="请填写本仓库的发布令牌。";return;}
    if(loading){$("public-publish-error").textContent="照片仍在处理中，请完成后再发布。";return;}
    publishBusy=true;$("confirm-public-publish").disabled=true;$("publish-tree").disabled=true;
    $("public-publish-error").textContent="正在确认仓库权限并提交照片树…";
    let submitted=false;
    try{
      if(!editingBaseRevision&&!await loadPublic())throw new Error("请先读取当前公开版本，再发布草稿。");
      const repository=await apiRequest("",token);
      if(repository.permissions?.push===false)throw new Error("这个 GitHub 账号没有 festival 仓库的写入权限。");
      const metadata=await apiRequest(publicPath+"?ref=main",token);
      if(typeof metadata.sha!=="string"||!metadata.sha)throw new Error("无法确认公开内容版本，草稿未提交。");
      const remoteText=metadata.encoding==="base64"&&metadata.content?decodeBase64(metadata.content):await apiRequest(publicPath+"?ref=main",token,{raw:true});
      const remote=parsePublic(remoteText);
      if(remote.revision!==editingBaseRevision)throw new Error("已有更新的公开内容。为避免覆盖，请关闭此窗口，点击「载入已发布的树」后重新编辑。当前草稿仍保留在这台设备。");
      const snapshot=items.map(cleanItem),counter=draftCounter;
      const payload={version:1,revision:makeId(),updatedAt:new Date().toISOString(),ornaments:snapshot};
      const result=await apiRequest(publicPath,token,{method:"PUT",body:{message:"Publish public holiday photo tree",branch:"main",sha:metadata.sha,content:utf8Base64(JSON.stringify(payload))}});
      if(typeof result.commit?.sha!=="string")throw new Error("GitHub 没有返回提交结果，请检查仓库后再操作。");
      submitted=true;token="";editingBaseRevision=payload.revision;
      $("public-publish-error").textContent="";$("publish-dialog").close();
      $("public-tree-status").textContent="已提交，正在发布到网站；完成后所有访客都能看到。通常需要一两分钟。";
      await waitForPublic(payload.revision,counter);
    }catch(error){
      const message=error instanceof TypeError?"暂时无法连接 GitHub，或发布结果未能确认。请检查仓库后再试，草稿仍保留在当前设备。":error.message||"发布未完成，草稿仍保留。";
      if(submitted)$("public-tree-status").textContent=message;else $("public-publish-error").textContent=message;
    }finally{
      token="";publishBusy=false;$("confirm-public-publish").disabled=false;$("publish-tree").disabled=false;$("github-publish-token").value="";
    }
  });
  $("ornament-status").textContent="";$("tree-export-status").textContent="";
  configureSharing();renderSlots();
  if(!isStandalone)loadPublic();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!canEdit&&!isStandalone)loadPublic();});

})();