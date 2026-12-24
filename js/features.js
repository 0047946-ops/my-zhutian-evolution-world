/* 2026-12-24 批次雛形實裝：Zhang 授權「適合就實裝，抓不定留著」。
   本檔集中放不需再拍板、且不推翻既有定案的原型系統；抓不定者不寫入（全怪物 debuff 強度、加倍上限、轉生等）。
   C 雲負責三榜、玩家世界投稿/搜尋/遊玩/收益、影子世界王；連不上時本地雛形照常運作。 */
const APP_VERSION="20261224g";
function featureDay(){return new Date().toDateString()}
function defaultFeatures(){return{honor:0,arena:{wins:0,losses:0,day:"",count:0},bounty:{day:"",elem:"fire",need:20,progress:0,claimed:false},team:null,settlementDay:"",defenseDay:"",dex:{monsters:[],maps:[],worlds:[]},playerWorld:null,worldBossDay:"",buffUntil:0,buffReadyTick:0,lastSupportLogTick:-999}}
function ensureFeatures(){if(!S)return defaultFeatures();if(!S.features||typeof S.features!=="object")S.features=defaultFeatures();let d=defaultFeatures(),f=S.features;
 f.arena=Object.assign({},d.arena,f.arena);f.bounty=Object.assign({},d.bounty,f.bounty);f.dex=Object.assign({},d.dex,f.dex);
 ["monsters","maps","worlds"].forEach(k=>{if(!Array.isArray(f.dex[k]))f.dex[k]=[]});
 if(!S.buildings)S.buildings={wall:0,farm:0,temple:0};
 ["wall","farm","temple","watchtower","warehouse","marketHall"].forEach(k=>{if(!(S.buildings[k]>=0))S.buildings[k]=0});
 return f}
function featureHonor(){if(!S)return 0;let f=ensureFeatures();return Math.round((f.honor||0)+(S.bossWins||0)*10+((S.chronicle||[]).length)*2+(f.arena.wins||0)*5)}
function addHonor(n,why){let f=ensureFeatures();f.honor=Math.max(0,(f.honor||0)+n);if(why)log("🏅 榮譽 +"+n+"（"+why+"，目前 "+featureHonor()+"）")}
function featureAtkMul(){if(!S||!S.features)return 1;let f=S.features,m=1;if(f.team)m*=1.03;if((f.buffUntil||0)>(typeof tickN!=="undefined"?tickN:0))m*=1.08;return m}
function featureDefMul(){if(!S||!S.features)return 1;let f=S.features,m=1;if(f.team)m*=1.03;if((f.buffUntil||0)>(typeof tickN!=="undefined"?tickN:0))m*=1.05;return m}
function featureSupplyMul(mat,mode){if(!S||!S.bag)return 1;let n=S.bag[mat]||0;
 if(n>=120)return mode==="sell"?.78:.9;if(n>=60)return mode==="sell"?.88:.95;if(n<=2)return mode==="sell"?1.15:1.1;return 1}
function supplyText(mat){let n=S&&S.bag?S.bag[mat]||0:0;return n>=120?"庫存過剩，影子商人壓價":n>=60?"庫存偏高，價格略降":n<=2?"庫存稀少，價格略升":"供需平穩"}
function recordDex(kind,name){if(!S||!name)return;let f=ensureFeatures();if(!f.dex[kind].includes(name))f.dex[kind].push(name)}
function dexSummaryHtml(){if(!S)return "";let f=ensureFeatures();return `<div class="small">📚 收集進度：怪物 ${f.dex.monsters.length}/${MONSTERS.length} · 地圖 ${f.dex.maps.length}/${MAPS.length} · 預設世界 ${f.dex.worlds.length}/${PRESET_WORLDS.length} · 融合 ${(S.fusions||[]).length}/${FUSION_RECIPES.length}</div>`}
function ensureBounty(){let f=ensureFeatures(),today=featureDay();if(f.bounty.day!==today){let eks=Object.keys(ELEMS),seed=[...today].reduce((a,c)=>a+c.charCodeAt(0),0);
 f.bounty={day:today,elem:eks[seed%eks.length],need:20+Math.floor((S.lv||1)/2),progress:0,claimed:false}}return f.bounty}
function featureOnKill(m){if(!S||!m)return;let f=ensureFeatures();recordDex("monsters",m.name);if(MAPS[S.map])recordDex("maps",MAPS[S.map].name);
 let b=ensureBounty();if(!b.claimed&&m.elem===b.elem&&b.progress<b.need)b.progress++;
 if(f.playerWorld&&Math.random()<.18){let sp=f.playerWorld.specialty||"諸天特產·玩家世界";if(!S.special)S.special={};S.special[sp]=(S.special[sp]||0)+1;log("🌍 玩家世界「"+f.playerWorld.name+"」特產「"+sp.replace("諸天特產·","")+"」+1（白名單特產，可帶回中央）")}}
function featureSupport(){if(!S||currentPlace()==="village")return;let f=ensureFeatures(),m=typeof heroTargetMonster==="function"?heroTargetMonster():null;
 if(!m||m.hp<=0||!(m.isBoss||m.elite||m.mutant))return;if(tickN<(f.buffReadyTick||0))return;
 f.buffReadyTick=tickN+60;f.buffUntil=tickN+20;
 let max=shieldMax(),before=S.shieldVal||0;S.shieldVal=Math.min(max,before+Math.round(shieldAmount()*.5));
 if(tickN-(f.lastSupportLogTick||-999)>=60){f.lastSupportLogTick=tickN;log("🕊️ 輔助預判：偵測"+(m.isBoss?"王怪":"精英／變異怪")+"，先開護盾 +"+Math.round(S.shieldVal-before)+"，並施加演化祝福（攻擊+8%、防禦+5%，20 tick）")}}
function generatedShadow(i){let names=["影子隊友·小滿","影子劍客·夜航","影子守望者·晨光","影子演化者·玄砂","影子旅人·霧島"],wls=["光","重生","廢墟","混沌","災厄","裂隙"];
 let lv=Math.max(1,(S?S.lv:1)+((i*7)%9)-4);return{name:names[i%names.length],lv,atk:Math.round(35+lv*11+(i*13)%40),def:Math.round(8+lv*2.2),worldline:wls[i%wls.length],generated:true}}
function shadowPool(){let list=(typeof cloudState!=="undefined"&&cloudState.shadows?cloudState.shadows:[]).filter(p=>!S||p.name!==cloudName());
 return list.length?list:[0,1,2,3,4].map(generatedShadow)}
function chooseShadowTeam(i){if(!S)return;let p=shadowPool()[i];if(!p)return;let f=ensureFeatures();
 f.team={name:p.name,lv:p.lv,atk:p.atk,def:p.def||0,worldline:p.worldline||"重生"};
 log("👥 影子隊友加入："+p.name+" Lv"+p.lv+"（"+f.team.worldline+"之線影子；主體互不相見，影子陪掛機，攻擊／防禦 +3%）");toast("👥 影子隊友："+p.name);save()}
function dismissShadowTeam(){if(!S)return;ensureFeatures().team=null;log("👥 影子隊友已離隊");save()}
function fightShadowArena(i){if(!S)return;let f=ensureFeatures(),today=featureDay();if(f.arena.day!==today){f.arena.day=today;f.arena.count=0}
 if(f.arena.count>=5){toast("🏟️ 今日影子競技已打滿 5 場");return}
 let p=shadowPool()[i]||generatedShadow(i),myPower=atk()*1.6+def()*2.2+S.maxhp*.35,oppPower=(p.atk||50)*1.6+(p.def||10)*2.2+(100+(p.lv||1)*12)*.35;
 let winChance=clamp(.5+(myPower-oppPower)/Math.max(200,myPower+oppPower)*1.4,.15,.85),win=Math.random()<winChance;
 f.arena.count++;S.taskPvp=S.taskPvp||{shadowTeam:"影子隊·疾風",best:0};S.taskPvp.shadowTeam=p.name;
 if(win){f.arena.wins++;let coins=Math.round(80+S.lv*12+(p.lv||1)*4);S.coins+=coins;S.taskPvp.best=Math.max(S.taskPvp.best||0,f.arena.wins);addHonor(5,"影子競技勝利");log("🏟️ 影子競技勝利：擊敗 "+p.name+" Lv"+p.lv+"，遊戲幣 +"+coins+"（今日 "+f.arena.count+"/5，勝率估計 "+Math.round(winChance*100)+"%）");celebrate("🏟️ 影子競技勝利")}
 else{f.arena.losses++;let coins=Math.round(25+S.lv*3);S.coins+=coins;log("🏟️ 影子競技落敗："+p.name+" 的影子更勝一籌，安慰遊戲幣 +"+coins+"（今日 "+f.arena.count+"/5；影子模式不掉裝、不結仇）")}
 save();if(typeof cloudSyncNow==="function")cloudSyncNow(false)}
function claimBounty(){if(!S)return;let b=ensureBounty();if(b.claimed){toast("🎯 今日懸賞已領");return}
 if(b.progress<b.need){toast("🎯 懸賞未完成："+ELEMS[b.elem]+"屬性怪 "+b.progress+"/"+b.need);return}
 b.claimed=true;let coins=Math.round(150+S.lv*20);S.coins+=coins;addHonor(8,"完成每日懸賞");log("🎯 懸賞完成：擊殺"+ELEMS[b.elem]+"屬性怪 "+b.need+" 隻，遊戲幣 +"+coins);save()}
function claimEvolutionSettlement(){if(!S)return;let f=ensureFeatures(),today=featureDay();if(f.settlementDay===today){toast("🌍 今日演化結算已領");return}
 f.settlementDay=today;let wl=worldline(),base=Math.round((120+S.lv*18)*(1+(S.buildings.marketHall||0)*.1)),mat=ELEM_MAT[playerMainElem()]||"木材",matN=2+Math.floor(S.lv/15);
 let notes={光:"守護獎勵：村莊產出與淨化材料",重生:"建設獎勵：木材與回復物資",廢墟:"遺物獎勵：舊世界碎片與材料",混沌:"隨機稀有材料，演化不保證形狀",災厄:"高風險高報酬，怪物也更兇",裂隙:"跨世界材料，裂隙把別處的東西吹來"};
 S.coins+=base;S.bag[mat]=(S.bag[mat]||0)+matN;if(wl==="重生")S.bag["木材"]=(S.bag["木材"]||0)+5;
 if(wl==="光"){S.corruption=clamp(S.corruption-1,0,100);S.prosperity=clamp(S.prosperity+1,0,100)}
 addHonor(3,"演化結算");log("🌍 演化結算（"+wl+"之線）："+(notes[wl]||"世界回應你的打法")+"，遊戲幣 +"+base+"、"+mat+" +"+matN);celebrate("🌍 "+wl+"之線演化結算");save()}
function convertMaterials(){if(!S||!S.graduated){toast("🏪 10級畢業後開放材料互通");return}
 let target=ELEM_MAT[playerMainElem()]||"火晶",src=Object.entries(S.bag).filter(([k,v])=>k!==target&&k!=="演化核心"&&v>=3).sort((a,b)=>b[1]-a[1])[0];
 if(!src){toast("🏪 沒有足夠的過剩材料可互通（需任一材料 ×3）");return}
 S.bag[src[0]]-=3;S.bag[target]=(S.bag[target]||0)+1;log("🏪 材料互通："+src[0]+" ×3 → "+target+" ×1（影子商隊跨世界線調貨，防囤貨也防卡材料）");save()}
function buildFeature(k){if(!S)return;ensureFeatures();let defs={watchtower:{name:"哨塔",wood:8,coins:200,desc:"襲村防禦提高"},warehouse:{name:"倉庫",wood:6,coins:150,desc:"村莊繁榮與物資調度提高"},marketHall:{name:"影子市集",wood:10,coins:400,desc:"演化結算 +10%／座（上限三座生效）"}};
 let d=defs[k];if(!d)return;if((S.bag["木材"]||0)<d.wood||S.coins<d.coins){toast("🏡 條件不足："+d.name+" 需要木材×"+d.wood+"、遊戲幣 "+d.coins);return}
 S.bag["木材"]-=d.wood;S.coins-=d.coins;S.buildings[k]++;S.prosperity=clamp(S.prosperity+prosperityMul()/(1+S.buildings[k]),0,100);
 log("🏡 "+d.name+"建成（第 "+S.buildings[k]+" 座）："+d.desc);save()}
function villageDefense(){if(!S)return;let f=ensureFeatures(),today=featureDay();if(f.defenseDay===today){toast("🛡️ 今日村莊攻防已結算");return}
 f.defenseDay=today;let defense=(S.buildings.wall||0)*18+(S.buildings.watchtower||0)*24+(S.buildings.temple||0)*10+S.prosperity*.8+def();
 let invasion=35+S.corruption*.9+S.lv*1.5+(worldline()==="災厄"?25:worldline()==="裂隙"?40:0),win=defense+Math.random()*35>=invasion;
 if(win){let coins=Math.round(100+S.lv*15+S.corruption);S.coins+=coins;S.prosperity=clamp(S.prosperity+1.5,0,100);S.corruption=clamp(S.corruption-1,0,100);addHonor(6,"守村成功");log("🛡️ 村莊攻防勝利：城牆／哨塔擋下怪物襲村，遊戲幣 +"+coins+"、繁榮上升、腐敗下降");celebrate("🛡️ 守村成功")}
 else{S.prosperity=clamp(S.prosperity-2,0,100);S.corruption=clamp(S.corruption+1.5,0,100);log("🛡️ 村莊攻防吃緊：怪物衝破外圍，村民退守廣場（繁榮 -2、腐敗 +1.5；建城牆與哨塔可提高守村力）")}
 save()}
function editorWorldData(){let mon=typeof grid!=="undefined"?grid.filter(g=>g===3).length:0,reward=+$("wreward")?.value||1;
 let specialty=($("wspecialty")?.value||"").trim()||"諸天特產·玩家世界";if(!specialty.startsWith("諸天特產·"))specialty="諸天特產·"+specialty.replace(/^諸天特產/,"");
 let certScore=Math.max(0,100-Math.max(0,mon-10)*6-Math.max(0,reward-1)*25-(typeof grid!=="undefined"&&grid.includes(2)?0:40));
 return{name:($("wname")?.value||"未命名世界").trim().slice(0,30),story:($("wstory")?.value||"").trim().slice(0,500),theme:$("wtheme")?.value||"玄幻",tendency:$("wtend")?.value||"fire",
 npc:($("wnpc")?.value||"世界居民").trim().slice(0,30),monsterName:($("wmonster")?.value||"演化怪物").trim().slice(0,30),quest:($("wquest")?.value||"探索這個世界，擊敗演化怪物").trim().slice(0,120),specialty:specialty.slice(0,30),
 grid:typeof grid!=="undefined"?grid.slice():[],gridLegend:typeof GT!=="undefined"?GT:[],rewardMul:reward,monsterCells:mon,certScore,rewardCap:Math.round(120+mon*15),specialtyCap:5,rules:"managed-by-evolution-system"}}
function certifyWorldData(w){let ok=w.rewardMul<=2&&w.monsterCells<=14&&w.grid.includes(2)&&w.certScore>=50;
 return{ok,difficulty:w.monsterCells>10?"高":w.monsterCells>6?"中":"低",simulatedHits:Math.round(3+w.monsterCells*.45),rewardCap:w.rewardCap,specialtyCap:w.specialtyCap,certScore:w.certScore}}
async function submitPlayerWorld(){if(!S||!S.graduated){toast("🛠️ 10級畢業後才能投稿玩家世界");return}
 let w=editorWorldData(),c=certifyWorldData(w);if(!c.ok){toast("✅ 平衡認證未通過，先調整怪物區／獎勵／傳送門");if(typeof certify==="function")certify();return}
 if(typeof cloudFetch!=="function"){toast("☁️ 後端未連線，世界先匯出 JSON 保存");return}
 try{let j=await cloudFetch("/api/worlds",{method:"POST",body:JSON.stringify({personal:S.personal,ownerName:cloudName(),world:w})});
  log("🌍 玩家世界已投稿到 C 雲：「"+w.name+"」認證分 "+c.certScore+"、難度 "+c.difficulty+"、獎勵上限 "+c.rewardCap+" 幣／小時；別人搜尋得到，遊玩會累積創作收益。");
  toast("🌍 世界投稿成功："+w.name);if(typeof cloudRefreshLists==="function")cloudRefreshLists();render();
 }catch(e){toast("☁️ 世界投稿失敗：後端未連線或新版 Worker 尚未部署");log("🌍 世界投稿失敗（後端未連線／Worker 待更新），可先匯出 JSON 保存。")}}
async function searchPlayerWorlds(){let q=($("playerWorldQ")?.value||"").trim();if(typeof cloudFetch!=="function")return;
 try{let j=await cloudFetch("/api/worlds?limit=30&q="+encodeURIComponent(q));cloudState.playerWorlds=j.list||[];cloudState.featuredWorlds=j.featured||[];render()}
 catch(e){toast("☁️ 玩家世界搜尋失敗：後端未連線或 Worker 待更新")}}
async function enterPlayerWorld(id){if(!S)return;let list=(cloudState.playerWorlds||[]).concat(cloudState.featuredWorlds||[]),w=list.find(x=>String(x.id)===String(id));
 if(!w){toast("🌍 找不到這個玩家世界，先重新整理");return}
 try{if(typeof cloudFetch==="function")await cloudFetch("/api/worlds/play",{method:"POST",body:JSON.stringify({personal:S.personal,id:w.id})})}catch(e){}
 let f=ensureFeatures();f.playerWorld={id:w.id,name:w.name,tendency:w.tendency,specialty:w.specialty,ownerName:w.owner_name};
 S.inWorld=false;S.atVillage=false;S.mapElem=ELEMS[w.tendency]?w.tendency:"fire";
 let band=MAPS.findIndex(m=>S.lv>=m.lvMin&&S.lv<=m.lvMax&&m.type==="field");S.map=band>=0?band:0;monsters=[];dying=[];spawn();
 log("🌍 已進入玩家世界「"+w.name+"」（作者 "+(w.owner_name||"影子作者")+"）：NPC "+(w.npc||"世界居民")+"、怪物傾向 "+(ELEMS[w.tendency]||w.tendency)+"、任務「"+(w.quest||"探索世界")+"」；規則仍由演化系統管理，獎勵受認證上限。");
 toast("🌍 進入玩家世界："+w.name);showPage("battle");save();render();draw()}
async function ratePlayerWorld(id,rating){if(!S||typeof cloudFetch!=="function")return;
 try{await cloudFetch("/api/worlds/rate",{method:"POST",body:JSON.stringify({personal:S.personal,id,rating})});toast("⭐ 已評分 "+rating+" 星");searchPlayerWorlds()}
 catch(e){toast("⭐ 評分失敗：今天可能已評過或後端未連線")}}
async function claimCreatorRevenue(){if(!S||typeof cloudFetch!=="function")return;
 try{let j=await cloudFetch("/api/creator/claim",{method:"POST",body:JSON.stringify({personal:S.personal})});let amt=Math.round(j.amount||0);
  if(amt>0){S.coins+=amt;S.creatorRevenue=(S.creatorRevenue||0)+amt;addHonor(2,"領取創作收益");log("💰 創作收益入帳：遊戲幣 +"+amt+"（玩家遊玩你的世界累積，後端防自刷結算）")}
  else toast("💰 目前沒有可領的創作收益");save();
 }catch(e){toast("💰 創作收益領取失敗：後端未連線或 Worker 待更新")}}
async function attackShadowWorldBoss(){if(!S||typeof cloudFetch!=="function")return;let f=ensureFeatures(),today=featureDay();
 if(f.worldBossDay===today){toast("👹 今日已貢獻影子世界王，明天再來");return}
 let damage=Math.round(atk()*rnd(8,14)+(f.team?f.team.atk*2:0));
 try{let j=await cloudFetch("/api/worldboss/attack",{method:"POST",body:JSON.stringify({personal:S.personal,name:cloudName(),damage})});
  f.worldBossDay=today;cloudState.worldBoss=j.boss;let coins=Math.round(60+damage*.08+(j.defeated?500+S.lv*20:0));S.coins+=coins;addHonor(j.defeated?15:5,j.defeated?"影子世界王擊破":"影子世界王貢獻");
  log("👹 影子世界王：你造成 "+damage+" 貢獻傷害，全服影子血條剩 "+Math.max(0,Math.round(j.boss.hp))+"/"+Math.round(j.boss.max_hp)+(j.defeated?"，今日世界王已被擊破！":"")+"，遊戲幣 +"+coins);
  celebrate(j.defeated?"👹 影子世界王擊破":"👹 世界王貢獻完成");save();if(typeof cloudRefreshLists==="function")cloudRefreshLists();
 }catch(e){toast("👹 影子世界王失敗：後端未連線或 Worker 待更新")}}
function featurePanelHtml(){if(!S)return "";let f=ensureFeatures(),b=ensureBounty(),pool=shadowPool();
 let boards=typeof cloudState!=="undefined"?cloudState.boards:null;
 let boardHtml=boards?`<div class="small">🏆 排行榜：${(boards.leaderboard||[]).slice(0,3).map((p,i)=>(i+1)+"."+cloudEsc(p.name)+" Lv"+p.lv).join("｜")||"尚無"}<br>🏅 榮譽榜：${(boards.honor||[]).slice(0,3).map((p,i)=>(i+1)+"."+cloudEsc(p.name)+" "+p.honor).join("｜")||"尚無"}<br>🌍 世界線榜：${(boards.worldlines||[]).map(x=>cloudEsc(x.worldline)+"×"+x.players+"（最高Lv"+x.max_lv+"）").join("｜")||"尚無"}</div>`:'<div class="small">三榜等待 C 雲同步；排行榜、榮譽榜、世界線榜會一起顯示。</div>';
 return `<h4>🧬 Gene Link × R-Core 演化報告</h4><div class="small">Gene Link 是連結，R-Core 是大腦：目前 ${worldline()}之線、腐敗 ${S.corruption.toFixed(0)}、繁榮 ${S.prosperity.toFixed(0)}、反演化壓力 ${Math.round((S.evoPressure||0)*100)}%。打怪學技能、裝備成長、掉落衰減、王勝敗、村莊與世界線互相牽動；主體互不相見，影子互相往來。</div>
 ${boardHtml}
 <h4>👥 影子隊友／🏟️ 影子競技／🎯 懸賞</h4>
 <div class="small">目前隊友：<b>${f.team?cloudEsc(f.team.name)+" Lv"+f.team.lv:"無"}</b>${f.team?' <button class="alt" onclick="dismissShadowTeam()">離隊</button>':""}｜競技 ${f.arena.wins} 勝 ${f.arena.losses} 敗（今日 ${f.arena.day===featureDay()?f.arena.count:0}/5）｜榮譽 ${featureHonor()}</div>
 ${pool.slice(0,5).map((p,i)=>`<div class="listrow"><span>👤 <b>${cloudEsc(p.name)}</b> <span class="small">Lv${p.lv} · ${cloudEsc(p.worldline||"")}之線 · 攻${Math.round(p.atk||0)} 防${Math.round(p.def||0)}</span></span><span><button onclick="chooseShadowTeam(${i})">組隊</button><button class="gold" onclick="fightShadowArena(${i})">競技</button></span></div>`).join("")}
 <div class="small">🎯 每日懸賞：擊殺${ELEMS[b.elem]}屬性怪 ${b.progress}/${b.need} ${b.claimed?"✅已領":`<button class="gold" onclick="claimBounty()">領懸賞</button>`}</div>
 <h4>👹 影子世界王（C 雲共用血條）</h4><div class="small">${cloudState.worldBoss?`今日血條 ${Math.max(0,Math.round(cloudState.worldBoss.hp))}/${Math.round(cloudState.worldBoss.max_hp)}，貢獻者 ${cloudState.worldBoss.contributors||0} 人${cloudState.worldBoss.defeated?"，已擊破":""}`:"等待 C 雲世界王狀態"} <button class="gold" onclick="attackShadowWorldBoss()">貢獻一擊</button></div>
 <details><summary>簡易／全樣：這批雛形怎麼玩</summary><div class="small">影子隊友給小幅加成；競技與懸賞每日有限次；世界王每天貢獻一次；玩家世界投稿後別人可搜尋、進入、評分，作者領創作收益。所有獎勵受上限與防自刷限制，不收真現金、不賣戰力。</div></details>`}
function villageFeatureHtml(){if(!S)return "";ensureFeatures();let f=S.features;
 return `<h4>🏡 村莊建設／攻防</h4><div class="small">城牆 ${S.buildings.wall} · 農田 ${S.buildings.farm} · 神殿 ${S.buildings.temple} · 哨塔 ${S.buildings.watchtower} · 倉庫 ${S.buildings.warehouse} · 影子市集 ${S.buildings.marketHall}</div>
 <button onclick="buildFeature('watchtower')">🗼 建哨塔（木材×8＋200幣）</button><button onclick="buildFeature('warehouse')">📦 建倉庫（木材×6＋150幣）</button><button onclick="buildFeature('marketHall')">🏪 建影子市集（木材×10＋400幣）</button>
 <button class="gold" onclick="villageDefense()">🛡️ 今日村莊攻防</button><span class="small">${f.defenseDay===featureDay()?"今日已結算":"每日一次，城牆與哨塔提高守村力"}</span>`}
function marketFeatureHtml(){if(!S)return "";ensureFeatures();let f=S.features,mat=ELEM_MAT[playerMainElem()]||"木材";
 return `<h4>🌍 演化結算／材料互通／供需調節</h4><div class="small">目前 ${worldline()}之線；主屬性材料 ${mat} 庫存 ${S.bag[mat]||0}（${supplyText(mat)}）。庫存過剩賣價下降、稀少賣價上升，影子商人自動調節，囤貨不划算。</div>
 <button class="gold" onclick="claimEvolutionSettlement()">🌍 領今日演化結算</button><button onclick="convertMaterials()">🏪 材料互通（過剩×3→${mat}×1）</button><span class="small">${f.settlementDay===featureDay()?"今日結算已領":"每日一次，依世界線給不同獎勵"}</span>`}
function playerWorldHtml(){if(!S)return "";let list=(typeof cloudState!=="undefined"&&cloudState.playerWorlds)||[],feat=(typeof cloudState!=="undefined"&&cloudState.featuredWorlds)||[];
 let card=w=>`<div class="tile"><b>🌍 ${cloudEsc(w.name)}</b> <span class="small">作者 ${cloudEsc(w.owner_name||"影子作者")} · ${ELEMS[w.tendency]||cloudEsc(w.tendency)}屬性 · 認證 ${w.cert_score} · 遊玩 ${w.plays} · 評分 ${w.rating_count? (w.rating_total/w.rating_count).toFixed(1):"—"}</span><br><span class="small">${cloudEsc(w.story||"")}<br>NPC：${cloudEsc(w.npc||"世界居民")}｜怪物：${cloudEsc(w.monster_name||"演化怪物")}｜任務：${cloudEsc(w.quest||"探索世界")}｜特產：${cloudEsc(w.specialty||"")}</span><br><button class="gold" onclick="enterPlayerWorld(${w.id})">🌀 進入玩家世界</button><button onclick="ratePlayerWorld(${w.id},5)">⭐5</button><button onclick="ratePlayerWorld(${w.id},4)">⭐4</button><button onclick="ratePlayerWorld(${w.id},3)">⭐3</button></div>`;
 return `<h4>🌍 玩家創作世界（C 雲投稿／搜尋／精選）</h4>
 <div style="display:flex;gap:6px;flex-wrap:wrap"><input id="playerWorldQ" placeholder="搜尋世界名稱／作者／主題" style="flex:1;min-width:180px;padding:8px"><button onclick="searchPlayerWorlds()">🔍 搜尋</button><button class="alt" onclick="cloudRefreshLists()">🔄 重新整理</button><button class="gold" onclick="claimCreatorRevenue()">💰 領創作收益</button></div>
 <div class="small">編輯器第 6 步可投稿到 C 雲；創作者只做血肉，規則、難度、獎勵由演化系統認證。自己玩自己的世界不累積收益，防自刷。</div>
 ${feat.length?'<h4>⭐ 每週精選世界</h4><div class="presetGrid">'+feat.slice(0,3).map(card).join("")+"</div>":""}
 ${list.length?'<div class="presetGrid">'+list.slice(0,12).map(card).join("")+"</div>":'<div class="small">尚無玩家世界資料，或 C 雲新版 Worker 尚未部署；先去編輯器投稿第一個世界。</div>'}`}
function renderFeatures(vis){if(!S)return;ensureFeatures();
 let hero=$("featurePanel");if(hero&&vis("hero"))hero.innerHTML=featurePanelHtml();
 let vil=$("villageFeatures");if(vil&&vis("village"))vil.innerHTML=villageFeatureHtml();
 let mar=$("marketFeatures");if(mar&&vis("market"))mar.innerHTML=marketFeatureHtml();
 let pw=$("playerWorlds");if(pw&&vis("world"))pw.innerHTML=playerWorldHtml()}
function checkHotUpdate(){if(typeof fetch==="undefined"||typeof document==="undefined")return;
 fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
  if(!j||!j.version||j.version===APP_VERSION)return;let el=document.getElementById("hotUpdateBanner");
  if(!el){el=document.createElement("button");el.id="hotUpdateBanner";el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:999;padding:12px 18px;border-radius:999px;background:#f59e0b;color:#111;font-weight:700;box-shadow:0 8px 28px rgba(0,0,0,.45)";document.body.appendChild(el)}
  el.textContent="🔥 有新版本 "+j.version+"，點我熱更新（存檔不洗）";el.onclick=()=>location.reload();
 }).catch(()=>{})}
if(typeof document!=="undefined"){setTimeout(checkHotUpdate,2500);setInterval(()=>{if(!document.hidden)checkHotUpdate()},60000)}
