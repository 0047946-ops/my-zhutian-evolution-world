/* 雲端後端（Cloudflare Worker zhutian-api + D1 zhutian-db，Zhang 2026-12-23 註冊綁定）：
   排行榜／世界聊天／雲端存檔／世界等級／影子快照。
   原則：連不上就退回本地模式——遊戲照常玩、聊天退回影子回覆、世界等級退回開服日推算；
   Worker 還沒貼程式（Hello World）或 D1 沒綁好時也一樣，不擋遊戲。
   個人碼是雲存檔鑰匙，只送給自己的 Worker；排行榜/聊天/影子顯示創角名字（有稱號帶稱號，不露個人碼）。 */
const CLOUD_API="https://zhutian-api.0047946.workers.dev";
let cloudState={online:false,worldLevel:null,ageDays:null,lastChatId:0,ownChatIds:{},lastSync:0,syncTimer:null,leaderboard:[],shadows:[],checked:false};
function cloudName(){if(!S)return "諸天旅人";
 if(!cleanHeroName(S.name))return "諸天旅人·"+String(S.personal||"").slice(-4); /* 舊存檔未取名：末4碼區分，人物頁取名後改顯示名字 */
 let t=(typeof heroTitle==="function"&&heroTitle())||"";return (t?"【"+t+"】":"")+heroName()}
function cloudEsc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function cloudFetch(path,opt){opt=opt||{};let ctl=(typeof AbortController!=="undefined")?new AbortController():null;
 let timer=ctl?setTimeout(()=>ctl.abort(),4500):null;
 return fetch(CLOUD_API+path,Object.assign({headers:{"Content-Type":"application/json"}},opt,ctl?{signal:ctl.signal}:{}))
  .then(r=>{if(timer)clearTimeout(timer);return r.json().then(j=>{if(!r.ok||!j||j.ok===false)throw new Error((j&&j.error)||("http_"+r.status));return j})})
  .catch(e=>{if(timer)clearTimeout(timer);throw e})}
function cloudSetOnline(on,why){let was=cloudState.online;cloudState.online=!!on;cloudState.checked=true;
 if(on&&!was&&S)log("☁️ 後端已連線（zhutian-api）：排行榜／世界聊天／雲存檔／影子快照生效");
 if(!on&&was&&S)log("☁️ 後端連不上，退回本地模式（遊戲照常，聊天變影子回覆）");
 cloudRenderStatus()}
function cloudRenderStatus(){let el=typeof document!=="undefined"&&document.getElementById("cloudStatus");if(!el)return;
 el.innerHTML=cloudState.online
  ?"☁️ <b>後端已連線</b> zhutian-api.0047946.workers.dev｜世界等級 Lv"+(cloudState.worldLevel||worldLevel())+"（伺服器）｜排行榜／世界聊天／雲存檔／影子快照生效中"
  :"☁️ <b>本地模式</b>（後端未連線，遊戲照常玩）｜Worker 程式貼上部署後自動連上，世界等級先以開服日推算 Lv"+worldLevel();
 let lb=document.getElementById("cloudLeaderboard");
 if(lb)lb.innerHTML=cloudState.leaderboard.length?cloudState.leaderboard.slice(0,20).map((p,i)=>
   `<div class="listrow"><span>${i+1}. <b>${cloudEsc(p.name)}</b> <span class="small">${cloudEsc(p.worldline||"")}之線</span></span><span>Lv${p.lv} · 攻擊 ${Math.round(p.atk)} · 擊殺 ${p.kills}</span></div>`).join("")
  :'<div class="small">'+(cloudState.online?"尚無排行榜資料，同步一次就上榜。":"後端連上後這裡顯示真排行榜。")+"</div>";
 let sh=document.getElementById("cloudShadows");
 if(sh)sh.innerHTML=cloudState.shadows.length?cloudState.shadows.slice(0,12).map(p=>
   `<div class="listrow"><span>👤 <b>${cloudEsc(p.name)}</b> <span class="small">${cloudEsc(p.worldline||"")}之線影子</span></span><span>Lv${p.lv} · 攻擊 ${Math.round(p.atk)} · 防禦 ${Math.round(p.def||0)}</span></div>`).join("")
  :'<div class="small">'+(cloudState.online?"尚無影子快照，同步一次就留下你的影子。":"後端連上後這裡顯示其他玩家的影子快照（影子商人/隊友素材）。")+"</div>"}
/* 世界等級：伺服器為準，連不上退回 core.js 開服日推算 */
let _localWorldLevel=worldLevel;
worldLevel=function(now){return cloudState.online&&cloudState.worldLevel?cloudState.worldLevel:_localWorldLevel(now)};
function cloudCheckWorld(){return cloudFetch("/api/world").then(j=>{
  cloudState.worldLevel=j.worldLevel;cloudState.ageDays=j.ageDays;cloudSetOnline(true);return j})
 .catch(()=>{cloudSetOnline(false);return null})}
function cloudPayload(){return {personal:S.personal,name:cloudName(),heroName:cleanHeroName(S.name),lv:S.lv,atk:Math.round(atk()*10)/10,
 kills:S.kills,coins:S.coins,worldline:worldline()}}
function cloudSyncNow(manual){if(!S)return Promise.resolve(false);
 let p=cloudPayload();
 return Promise.all([
   cloudFetch("/api/leaderboard",{method:"POST",body:JSON.stringify(p)}),
   cloudFetch("/api/shadow",{method:"POST",body:JSON.stringify(Object.assign({},p,{def:Math.round(def()*10)/10,equip:S.equip,elem:S.elem}))}),
   cloudFetch("/api/save",{method:"POST",body:JSON.stringify({personal:S.personal,data:S,sig:sign(S)})}),
 ]).then(()=>{cloudState.lastSync=Date.now();cloudSetOnline(true);
   if(manual){toast("☁️ 已同步：排行榜＋影子快照＋雲存檔");log("☁️ 雲端同步完成（排行榜/影子/雲存檔）")}
   return cloudRefreshLists().then(()=>true)})
 .catch(()=>{cloudSetOnline(false);if(manual)toast("☁️ 後端未連線，先存本地（Worker 程式貼好就自動連）");return false})}
/* 存檔時排程同步：最多 30 秒一次，不擋遊戲、不洗 D1 免費額度 */
function cloudQueueSync(){if(!S||typeof fetch==="undefined")return;
 if(cloudState.syncTimer)return;
 let wait=Math.max(2000,30000-(Date.now()-cloudState.lastSync));
 cloudState.syncTimer=setTimeout(()=>{cloudState.syncTimer=null;cloudSyncNow(false)},wait)}
function cloudRefreshLists(){
 return Promise.all([
  cloudFetch("/api/leaderboard?limit=50").then(j=>{cloudState.leaderboard=j.list||[]}).catch(()=>{}),
  cloudFetch("/api/shadow?limit=50").then(j=>{cloudState.shadows=j.list||[]}).catch(()=>{}),
 ]).then(()=>{cloudRenderStatus();return true})}
function cloudDownloadSave(){if(!S){toast("先建立人物再下載雲存檔");return}
 cloudFetch("/api/save?personal="+encodeURIComponent(S.personal)).then(j=>{
  if(!j.data||j.data.personal!==S.personal){toast("雲存檔個人碼不符，不能覆蓋");return}
  if(j.sig!==sign(j.data)){toast("雲存檔簽章不符，已擋下");return}
  S=normalizeSave(j.data);pendingOffline=true;monsters=[];spawn();
  log("☁️ 已下載雲存檔（Lv"+S.lv+"，"+new Date(j.updated_at).toLocaleString()+" 上傳）");
  toast("☁️ 雲存檔已還原 Lv"+S.lv);save();cloudSetOnline(true);
 }).catch(e=>{cloudSetOnline(false);toast(e&&e.message==="not_found"?"雲端尚無你的存檔，先按上傳同步":"☁️ 後端未連線，維持本地存檔")})}
/* 世界聊天：送出先上雲，失敗退回影子回覆（ui.js sendChat 呼叫） */
function cloudSendChat(txt){
 if(!S||typeof fetch==="undefined")return Promise.resolve(false);
 return cloudFetch("/api/chat",{method:"POST",body:JSON.stringify({personal:S.personal,name:cloudName(),text:txt})})
  .then(j=>{if(j.id)cloudState.ownChatIds[j.id]=1;cloudSetOnline(true);cloudPollChat();return true})
  .catch(()=>{cloudSetOnline(false);return false})}
function cloudPollChat(){if(cloudState.polling)return Promise.resolve(false);cloudState.polling=true;
 return cloudFetch("/api/chat?since="+cloudState.lastChatId).then(j=>{
  cloudSetOnline(true);
  (j.list||[]).forEach(m=>{cloudState.lastChatId=Math.max(cloudState.lastChatId,m.id);
   if(cloudState.ownChatIds[m.id])return; /* 自己送的不重複顯示 */
   if(S)log("💬 【世界】"+m.name+"："+m.text)});
  if(S&&(j.list||[]).length&&typeof render==="function")render();
  return true}).catch(()=>{cloudSetOnline(false);return false}).then(v=>{cloudState.polling=false;return v})}
/* 啟動：查世界等級＋拉排行榜/影子/聊天，之後每 30 秒輪詢聊天與世界等級（連不上也照輪詢，貼好程式自動連上） */
function cloudInit(){if(typeof fetch==="undefined")return;
 cloudCheckWorld().then(ok=>{if(ok){cloudRefreshLists();cloudPollChat();if(S)cloudQueueSync()}});
 setInterval(()=>{cloudCheckWorld().then(ok=>{if(ok)cloudPollChat()})},30000)}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",cloudInit);else cloudInit()}
