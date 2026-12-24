/* 雲端後端（Cloudflare Worker zhutian-api + D1 zhutian-db，Zhang 2026-12-23 註冊綁定）：
   排行榜／世界聊天／雲端存檔／世界等級／影子快照。
   原則：連不上就退回本地模式——遊戲照常玩、聊天只顯示真人、世界等級退回開服日推算；
   Worker 還沒貼程式（Hello World）或 D1 沒綁好時也一樣，不擋遊戲。
   個人碼是雲存檔鑰匙，只送給自己的 Worker；排行榜/聊天/影子顯示創角名字（有稱號帶稱號，不露個人碼）。 */
const CLOUD_API="https://zhutian-api.0047946.workers.dev";
let cloudState={failStreak:0,online:false,worldLevel:null,ageDays:null,lastChatId:0,ownChatIds:{},chatPrimed:false,lastSync:0,syncTimer:null,leaderboard:[],shadows:[],boards:null,playerWorlds:[],featuredWorlds:[],worldBoss:null,checked:false,event:null,server:null};
/* 智慧伺服器世界事件經驗倍率（揮刀經驗吃；連不上=1） */
function eventExpMul(){return cloudState.online&&cloudState.event?clamp(cloudState.event.exp_mul||1,.5,2):1}
function cloudName(){if(!S)return "諸天旅人";
 if(!cleanHeroName(S.name))return "諸天旅人·"+String(S.personal||"").slice(-4); /* 舊存檔未取名：末4碼區分，人物頁取名後改顯示名字 */
 let t=(typeof heroTitle==="function"&&heroTitle())||"";return (t?"【"+t+"】":"")+heroName()}
function cloudEsc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function cloudFetch(path,opt){opt=opt||{};let ctl=(typeof AbortController!=="undefined")?new AbortController():null;
 let timer=ctl?setTimeout(()=>ctl.abort(),4500):null;
 let headers=Object.assign({"Content-Type":"application/json"},opt.headers||{});
 return fetch(CLOUD_API+path,Object.assign({keepalive:true,cache:"no-store"},opt,{headers},ctl?{signal:ctl.signal}:{}))
  .then(r=>{if(timer)clearTimeout(timer);return r.json().then(j=>{if(!r.ok||!j||j.ok===false)throw new Error((j&&j.error)||("http_"+r.status));return j})})
  .catch(e=>{if(timer)clearTimeout(timer);throw e})}
function cloudSetOnline(on,why){let was=cloudState.online;cloudState.online=!!on;cloudState.checked=true;
 cloudState.failStreak=on?0:Math.min(6,(cloudState.failStreak||0)+1); /* 連線優化：連續失敗退避，輪詢間隔拉長不洗後端 */
 if(on&&!was&&S)log("☁️ 後端已連線（zhutian-api）：排行榜／世界聊天／雲存檔／影子快照生效");
 if(!on&&was&&S)log("☁️ 後端連不上，退回本地模式（遊戲照常，聊天不假裝回話）");
 cloudRenderStatus()}
function cloudRenderStatus(){let el=typeof document!=="undefined"&&document.getElementById("cloudStatus");if(!el)return;
 el.innerHTML=cloudState.online
  ?"☁️ <b>後端已連線</b> zhutian-api.0047946.workers.dev｜世界等級 Lv"+(cloudState.worldLevel||worldLevel())+"（伺服器）｜排行榜／世界聊天／雲存檔／影子快照生效中"
  :"☁️ <b>本地模式</b>（後端未連線，遊戲照常玩）｜Worker 程式貼上部署後自動連上，世界等級先以開服日推算 Lv"+worldLevel();
 let lb=document.getElementById("cloudLeaderboard");
 if(lb)lb.innerHTML=cloudState.leaderboard.length?cloudState.leaderboard.slice(0,20).map((p,i)=>
   `<div class="listrow"><span>${i+1}. <b>${cloudEsc(p.name)}</b> <span class="small">${cloudEsc(p.worldline||"")}之線</span></span><span>Lv${p.lv} · 攻擊 ${Math.round(p.atk)} · 擊殺 ${p.kills}</span></div>`).join("")
  :'<div class="small">'+(cloudState.online?"尚無排行榜資料，同步一次就上榜。":"後端連上後這裡顯示真排行榜。")+"</div>";
 let sv=document.getElementById("cloudServer");
 if(sv){let e=cloudState.event,s=cloudState.server;
  sv.innerHTML=cloudState.online
   ?(e?`🌍 <b>世界事件：${cloudEsc(e.title)}</b> ${cloudEsc(e.detail||"")}（揮刀經驗×${(e.exp_mul||1).toFixed(2)}）<br>`:"")
    +(s?`🧠 智慧伺服器：玩家 ${s.players} 人 · 平均 Lv${s.avg_lv} · 最高 Lv${s.max_lv} · 世界線分佈 ${Object.entries(s.worldlines||{}).map(([k,v])=>cloudEsc(k)+"×"+v).join("、")||"—"} · 未處理異常 ${s.anomalies_unresolved} · 標記 ${s.flagged_players} · 上次自我修復 ${s.last_repair?new Date(s.last_repair).toLocaleString():"—"}`:"🧠 智慧伺服器狀態載入中…")
   :"🧠 智慧伺服器（異常監控／世界事件／自我修復）待後端連線後生效；本地模式照常玩。"}
 let sh=document.getElementById("cloudShadows");
 if(sh)sh.innerHTML=cloudState.shadows.length?cloudState.shadows.slice(0,12).map(p=>
   `<div class="listrow"><span>👤 <b>${cloudEsc(p.name)}</b> <span class="small">${cloudEsc(p.worldline||"")}之線影子</span></span><span>Lv${p.lv} · 攻擊 ${Math.round(p.atk)} · 防禦 ${Math.round(p.def||0)}</span></div>`).join("")
  :'<div class="small">'+(cloudState.online?"尚無影子快照，同步一次就留下你的影子。":"後端連上後這裡顯示其他玩家的影子快照（影子商人/隊友素材）。")+"</div>"}
/* 世界等級：伺服器為準，連不上退回 core.js 開服日推算 */
let _localWorldLevel=worldLevel;
worldLevel=function(now){return cloudState.online&&cloudState.worldLevel?cloudState.worldLevel:_localWorldLevel(now)};
function cloudCheckWorld(){return cloudFetch("/api/server").then(j=>{
  cloudState.worldLevel=j.worldLevel;cloudState.ageDays=j.ageDays;cloudState.server=j;cloudState.event=j.event||null;
  cloudSetOnline(true);
  if(j.event){let seen=null;try{seen=localStorage.getItem("zhutian-event-seen")}catch(e){}
   if(String(j.event.id)!==seen){try{localStorage.setItem("zhutian-event-seen",String(j.event.id))}catch(e){}
    if(S)log("🌍 世界事件："+j.event.title+"——"+(j.event.detail||"")+"（智慧伺服器生成）")}}
  cloudRenderStatus();return j})
 .catch(()=>cloudFetch("/api/world").then(j=>{cloudState.worldLevel=j.worldLevel;cloudState.ageDays=j.ageDays;cloudSetOnline(true);return j})
  .catch(()=>{cloudSetOnline(false);return null}))}
/* 管理員（Zhang/Muse 協助管理）：金鑰只放記憶體不存檔，對 Worker env.ADMIN_KEY */
function cloudAdmin(action){let keyEl=document.getElementById("adminKey"),out=document.getElementById("adminOut");
 let key=keyEl?keyEl.value.trim():"";if(!key){toast("🔑 先輸入管理員金鑰（Cloudflare 密鑰 ADMIN_KEY）");return}
 let show=j=>{if(out)out.textContent=JSON.stringify(j,null,1).slice(0,3000);toast("🧠 管理員操作完成")};
 let fail=e=>{if(out)out.textContent="失敗："+(e&&e.message==="admin_key_not_set"?"尚未在 Cloudflare 設定 ADMIN_KEY 密鑰（zhutian-api→設定→變數和密鑰→新增密鑰）":e&&e.message==="admin_unauthorized"?"金鑰不符":"後端未連線");toast("🧠 管理員操作失敗")};
 if(action==="status")cloudFetch("/api/admin/status",{headers:{"X-Admin-Key":key}}).then(show).catch(fail);
 else{let body={action};
  if(action==="announce"){body.title=(document.getElementById("adminAnnTitle")||{}).value||"📣 世界公告";body.detail=(document.getElementById("adminAnnDetail")||{}).value||"";body.exp_mul=parseFloat((document.getElementById("adminAnnMul")||{}).value)||1}
  if(action==="unflag"||action==="flag")body.name=(document.getElementById("adminFlagName")||{}).value||"";
  cloudFetch("/api/admin/action",{method:"POST",headers:{"X-Admin-Key":key},body:JSON.stringify(body)}).then(j=>{show(j);cloudCheckWorld()}).catch(fail)}}
/* 備份個人碼還原：換手機/清快取後輸入備份的個人碼，下載雲存檔接回進度 */
function cloudRestoreByCode(){let el=document.getElementById("restoreCode"),code=el?el.value.trim():"";
 if(!code){toast("🔑 先貼上備份的個人碼");return}
 cloudFetch("/api/save?personal="+encodeURIComponent(code)).then(j=>{
  if(!j.data||j.data.personal!==code){toast("雲存檔個人碼不符");return}
  if(j.sig!==sign(j.data)){toast("雲存檔簽章不符，已擋下");return}
  S=normalizeSave(j.data);pendingOffline=true;monsters=[];spawn();save();cloudSetOnline(true);
  log("🔑 已用備份個人碼還原雲存檔（"+heroName()+" Lv"+S.lv+"）");toast("🔑 還原成功 Lv"+S.lv);render();
 }).catch(e=>toast(e&&e.message==="not_found"?"雲端找不到這個個人碼的存檔（要先在原裝置同步過雲端）":"☁️ 後端未連線"))}
function cloudPayload(){return {personal:S.personal,name:cloudName(),heroName:cleanHeroName(S.name),lv:S.lv,atk:Math.round(atk()*10)/10,
 kills:S.kills,coins:S.coins,worldline:worldline(),honor:typeof featureHonor==="function"?featureHonor():0,arenaWins:S.features&&S.features.arena?S.features.arena.wins:0,bossWins:S.bossWins||0,chronicleCount:(S.chronicle||[]).length}}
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
  cloudFetch("/api/boards").then(j=>{cloudState.boards=j}).catch(()=>{}),
  cloudFetch("/api/worlds?limit=30").then(j=>{cloudState.playerWorlds=j.list||[];cloudState.featuredWorlds=j.featured||[]}).catch(()=>{}),
  cloudFetch("/api/worldboss").then(j=>{cloudState.worldBoss=j.boss}).catch(()=>{}),
 ]).then(()=>{cloudRenderStatus();return true})}
function cloudDownloadSave(){if(!S){toast("先建立人物再下載雲存檔");return}
 cloudFetch("/api/save?personal="+encodeURIComponent(S.personal)).then(j=>{
  if(!j.data||j.data.personal!==S.personal){toast("雲存檔個人碼不符，不能覆蓋");return}
  if(j.sig!==sign(j.data)){toast("雲存檔簽章不符，已擋下");return}
  S=normalizeSave(j.data);pendingOffline=true;monsters=[];spawn();
  log("☁️ 已下載雲存檔（Lv"+S.lv+"，"+new Date(j.updated_at).toLocaleString()+" 上傳）");
  toast("☁️ 雲存檔已還原 Lv"+S.lv);save();cloudSetOnline(true);
 }).catch(e=>{cloudSetOnline(false);toast(e&&e.message==="not_found"?"雲端尚無你的存檔，先按上傳同步":"☁️ 後端未連線，維持本地存檔")})}
/* 世界聊天：送出先上雲，失敗明講未送到世界（ui.js sendChat 呼叫） */
function cloudSendChat(txt){
 if(!S||typeof fetch==="undefined")return Promise.resolve(false);
 return cloudFetch("/api/chat",{method:"POST",body:JSON.stringify({personal:S.personal,name:cloudName(),text:txt})})
  .then(j=>{if(j.id)cloudState.ownChatIds[j.id]=1;cloudSetOnline(true);cloudPollChat();return true})
  .catch(e=>{if(e&&e.message==="too_fast"){cloudSetOnline(true);
    log("💬 ⚠️ 聊天冷卻 3 秒，上一句還沒送完，這句沒送到世界，稍等再送");toast("💬 聊天冷卻中，3 秒後再送");return true}
   cloudSetOnline(false);return false})}
function cloudPollChat(){if(!S||cloudState.polling)return Promise.resolve(false);cloudState.polling=true;
 let priming=!cloudState.chatPrimed;
 return cloudFetch("/api/chat?since="+cloudState.lastChatId).then(j=>{
  cloudSetOnline(true);cloudState.chatPrimed=true;
  let fresh=0;
  (j.list||[]).forEach(m=>{cloudState.lastChatId=Math.max(cloudState.lastChatId,m.id);
   if(cloudState.ownChatIds[m.id])return; /* 自己送的不重複顯示 */
   fresh++;log("💬 【世界】"+m.name+"："+m.text)});
  if(priming&&fresh)chatUnread=Math.max(0,chatUnread-fresh); /* 首次拉歷史聊天不算未讀 */
  if(typeof renderLog==="function")renderLog();
  return true}).catch(()=>{cloudSetOnline(false);return false}).then(v=>{cloudState.polling=false;return v})}
/* 啟動：查世界等級＋拉排行榜/影子/聊天，之後每 30 秒輪詢聊天與世界等級（連不上也照輪詢，貼好程式自動連上） */
function cloudInit(){if(typeof fetch==="undefined")return;
 cloudCheckWorld().then(ok=>{if(ok){cloudRefreshLists();cloudPollChat();if(S)cloudQueueSync()}});
 let _wN=0,_cN=0;setInterval(()=>{ /* 連線優化：頁面隱藏不輪詢；失敗退避（世界30秒→最長約3分、聊天8秒→最長約64秒），連上立刻恢復 */
  if(document.hidden)return;_wN++;_cN++;
  let back=Math.pow(2,cloudState.failStreak||0);
  if(_wN>=Math.min(6,back)){_wN=0;cloudCheckWorld()}
  if(_cN>=Math.min(8,back)){_cN=0;cloudPollChat()}},8000)} /* 世界聊天 8 秒輪詢；世界等級約每 32 秒（原 30 秒 setInterval 合併成一條） */
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",cloudInit);else cloudInit()}
