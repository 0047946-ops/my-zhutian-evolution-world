/* 2026-12-24 批次雛形實裝：Zhang 授權「適合就實裝，抓不定留著」。
   本檔集中放不需再拍板、且不推翻既有定案的原型系統；抓不定者不寫入（全怪物 debuff 強度、加倍上限、轉生等）。
   C 雲負責三榜、玩家世界投稿/搜尋/遊玩/收益、影子世界王；連不上時本地雛形照常運作。 */
const APP_VERSION="20261224t";
function featureDay(){return new Date().toDateString()}
function defaultFeatures(){return{honor:0,arena:{wins:0,losses:0,day:"",count:0},bounty:{day:"",elem:"fire",need:20,progress:0,claimed:false},team:null,settlementDay:"",defenseDay:"",dex:{monsters:[],maps:[],worlds:[]},playerWorld:null,worldBossDay:"",buffUntil:0,buffReadyTick:0,lastSupportLogTick:-999,material:{day:"",feedCount:0,coreLevel:0,villageCore:0,inscriptions:[]}}}
function ensureFeatures(){if(!S)return defaultFeatures();if(!S.features||typeof S.features!=="object")S.features=defaultFeatures();let d=defaultFeatures(),f=S.features;
 f.arena=Object.assign({},d.arena,f.arena);f.bounty=Object.assign({},d.bounty,f.bounty);f.dex=Object.assign({},d.dex,f.dex);f.material=Object.assign({},d.material,f.material);if(!Array.isArray(f.material.inscriptions))f.material.inscriptions=[];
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
/* 材料應用系統（Zhang 2026-12-24 實裝）：建設、養成、交易、改變世界。 */
const BUILDING_DEFS={
 wall:{name:"城牆",icon:"🧱",coins:100,cost:{"木材":5,"土核":3,"金砂":2},desc:"襲村防禦提高"},
 farm:{name:"農田",icon:"🌾",coins:80,cost:{"木材":3,"木心":3,"水珠":3},desc:"繁榮與村民收成提高"},
 temple:{name:"淨化神殿",icon:"⛩️",coins:300,cost:{"光塵":5,"日晶":2},desc:"腐敗下降、守村力提高"},
 watchtower:{name:"哨塔",icon:"🗼",coins:200,cost:{"木材":8,"風羽":4,"雷核":2},desc:"襲村防禦提高"},
 warehouse:{name:"倉庫",icon:"📦",coins:150,cost:{"木材":6,"金砂":4},desc:"繁榮與物資調度提高"},
 marketHall:{name:"影子市集",icon:"🏪",coins:400,cost:{"木材":10,"混沌碎片":3},special:1,desc:"演化結算 +10%／座（上限三座生效）"}};
function buildingCost(k){let d=BUILDING_DEFS[k],lv=(S.buildings&&S.buildings[k])||0,cost={};
 Object.entries(d.cost).forEach(([mat,n])=>cost[mat]=n+lv);return{coins:d.coins+lv*80,cost,special:d.special||0}}
function costText(c){return Object.entries(c.cost).map(([k,v])=>k+"×"+v).join("＋")+(c.special?"＋特產×"+c.special:"")+"＋"+c.coins+"幣"}
function bestSpecialty(){return Object.entries(S.special||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])[0]||null}
function canPayCost(c){return S.coins>=c.coins&&!Object.entries(c.cost).some(([k,v])=>(S.bag[k]||0)<v)&&(!c.special||!!bestSpecialty())}
function payCost(c){S.coins-=c.coins;Object.entries(c.cost).forEach(([k,v])=>S.bag[k]-=v);
 if(c.special){let sp=bestSpecialty();if(sp)S.special[sp[0]]-=c.special}}
function materialUseText(mat){let uses=[];
 Object.values(BUILDING_DEFS).forEach(d=>{if(d.cost[mat])uses.push(d.name)});
 if(Object.values(ELEM_MAT).includes(mat))uses.push("屬性餵養","委託","交易所");
 if(mat==="演化核心")uses.push("Gene Link","村莊核心","生成權限","銘刻");
 if(["光塵","日晶"].includes(mat))uses.push("淨化腐敗");
 if(["闇晶","黑魂","混沌碎片"].includes(mat))uses.push("推動腐敗／裂隙");
 return uses.length?[...new Set(uses)].join("／"):"交易所／委託"}
function ensureMaterialDay(){let f=ensureFeatures(),today=featureDay();
 if(f.material.day!==today){f.material.day=today;f.material.feedCount=0}return f.material}
function feedMaterial(elem){if(!S)return;let m=ensureMaterialDay(),mat=ELEM_MAT[elem];
 if(!mat){toast("🧪 找不到這種屬性材料");return}
 if(m.feedCount>=5){toast("🧪 今日材料餵養已達上限 5 次，明天再來（打怪仍是主要成長）");return}
 if((S.bag[mat]||0)<10){toast("🧪 "+mat+"不足：需要×10，現有 "+(S.bag[mat]||0));return}
 S.bag[mat]-=10;m.feedCount++;let gain=+(2+S.lv*.05).toFixed(1);S.elem[elem]=(S.elem[elem]||0)+gain;
 let ups=typeof gainEquipProg==="function"?gainEquipProg(2):[];
 let note=new Date().toLocaleDateString()+" 以"+mat+"×10餵養"+ELEMS[elem]+"屬性與裝備";
 m.inscriptions.unshift(note);m.inscriptions=m.inscriptions.slice(0,20);
 if(S.chronicle)S.chronicle.push(note);checkFusions();
 log("🧪 材料餵養："+mat+" ×10 → "+ELEMS[elem]+"屬性累積 +"+gain+"、裝備進度 +2（今日 "+m.feedCount+"/5；材料輔助養成，打怪仍是主要成長）");
 if(ups.length)log("🗡️ 材料餵養推動裝備成長："+ups.map(u=>EQUIP_LABEL[u.k]+" +"+u.up).join("、"));
 save();render()}
function processSpecialty(){if(!S)return;let sp=bestSpecialty(),mat=ELEM_MAT[playerMainElem()]||"火晶";
 if(!sp){toast("🎁 沒有世界特產可加工，先去預設世界或玩家世界取得");return}
 if((S.bag[mat]||0)<3){toast("🎁 加工需要主屬性材料 "+mat+"×3，現有 "+(S.bag[mat]||0));return}
 S.special[sp[0]]--;S.bag[mat]-=3;let coins=Math.round(120+S.lv*10);S.coins+=coins;
 S.prosperity=clamp(S.prosperity+1.5,0,100);addHonor(2,"特產加工");
 log("🎁 特產加工：「"+sp[0].replace("諸天特產·","")+"」＋"+mat+"×3 → 村莊物資，繁榮 +1.5、遊戲幣 +"+coins);
 save();render()}
function tradeSpecialty(){if(!S)return;let sp=bestSpecialty();
 if(!sp){toast("🎁 沒有世界特產可交給影子商隊");return}
 S.special[sp[0]]--;let coins=Math.round(180+S.lv*14+(S.buildings.marketHall||0)*30);S.coins+=coins;addHonor(1,"特產商隊交易");
 log("🚚 影子商隊收購特產「"+sp[0].replace("諸天特產·","")+"」，遊戲幣 +"+coins+"（影子市集越多，商隊出價越高）");
 save();render()}
function useEvolutionCore(kind){if(!S)return;let m=ensureMaterialDay();
 if((S.bag["演化核心"]||0)<1){toast("💎 沒有演化核心：反演化高壓時打怪有機會掉落");return}
 if(kind==="gene"){let cost=1+Math.floor(m.coreLevel/3);
  if((S.bag["演化核心"]||0)<cost){toast("💎 Gene Link 下一節點需要演化核心×"+cost);return}
  S.bag["演化核心"]-=cost;m.coreLevel++;addHonor(5,"Gene Link 節點升級");
  log("🧬 演化核心投入 Gene Link：節點升至 Lv"+m.coreLevel+"（消耗核心×"+cost+"）")}
 else if(kind==="village"){S.bag["演化核心"]--;m.villageCore++;
  S.prosperity=clamp(S.prosperity+2,0,100);S.corruption=clamp(S.corruption-1,0,100);
  log("🏡 演化核心投入村莊核心 Lv"+m.villageCore+"：繁榮 +2、腐敗 -1")}
 else if(kind==="editor"){if((S.genTier||1)>=5){toast("🛠️ 編輯器生成權限已達最高五階");return}
  S.bag["演化核心"]--;S.genTier=(S.genTier||1)+1;
  log("🛠️ 演化核心解鎖編輯器生成權限：升至 "+S.genTier+" 階（規則仍由演化系統管理）")}
 else{S.bag["演化核心"]--;let note=new Date().toLocaleDateString()+" 以演化核心完成裝備銘刻";
  m.inscriptions.unshift(note);m.inscriptions=m.inscriptions.slice(0,20);
  if(S.chronicle)S.chronicle.push(note);addHonor(4,"演化核心銘刻");celebrate("💎 演化核心銘刻完成");
  log("💎 演化核心用於裝備銘刻：來歷寫入編年史，不靠武防卷")}
 save();render()}
function worldlineMaterial(kind){if(!S)return;
 let costs={purify:{"光塵":5,"日晶":2},corrupt:{"闇晶":3,"黑魂":2,"混沌碎片":2},balance:{"光塵":3,"闇晶":3}};
 let cost=costs[kind];if(!cost)return;
 if(Object.entries(cost).some(([k,v])=>(S.bag[k]||0)<v)){
  toast("🌍 材料不足：需要 "+Object.entries(cost).map(([k,v])=>k+"×"+v).join("＋"));return}
 Object.entries(cost).forEach(([k,v])=>S.bag[k]-=v);
 if(kind==="purify"){S.corruption=clamp(S.corruption-3,0,100);S.prosperity=clamp(S.prosperity+1,0,100);
  log("🌸 材料淨化：光塵＋日晶壓低腐敗 -3、繁榮 +1，世界往光之線靠")}
 else if(kind==="corrupt"){S.corruption=clamp(S.corruption+3,0,100);
  log("🥀 材料推動腐敗：闇晶＋黑魂＋混沌碎片使腐敗 +3，往災厄／裂隙靠（高風險高報酬）")}
 else{S.corruption=clamp(S.corruption+(S.corruption<50?1.5:-1.5),0,100);
  S.prosperity=clamp(S.prosperity+2,0,100);log("☯️ 光闇平衡：光塵＋闇晶調節世界，繁榮 +2，腐敗往中間靠")}
 save();render()}
function materialPanelHtml(){if(!S)return "";let m=ensureMaterialDay(),sp=bestSpecialty(),mainElem=playerMainElem(),mainMat=ELEM_MAT[mainElem];
 return `<h4>🧪 材料應用：建設／養成／交易／改變世界</h4>
 <div class="small">材料不再只是賣錢：建築吃主題材料；屬性材料可餵養屬性與裝備（每日5次）；特產可加工或交影子商隊；演化核心可升級 Gene Link、村莊核心、生成權限與銘刻；光暗材料可調節腐敗。</div>
 <div class="small">今日餵養 ${m.feedCount}/5｜Gene Link 節點 Lv${m.coreLevel}｜村莊核心 Lv${m.villageCore}｜演化核心 ${S.bag["演化核心"]||0}｜特產 ${sp?sp[0].replace("諸天特產·","")+"×"+sp[1]:"無"}</div>
 <button onclick="feedMaterial('${mainElem}')">🧪 餵養主屬性（${mainMat}×10）</button>
 <button onclick="processSpecialty()">🎁 特產加工（特產×1＋${mainMat}×3）</button>
 <button onclick="tradeSpecialty()">🚚 特產交影子商隊</button><br>
 <button class="gold" onclick="useEvolutionCore('gene')">💎 核心→Gene Link</button>
 <button onclick="useEvolutionCore('village')">💎 核心→村莊核心</button>
 <button onclick="useEvolutionCore('editor')">💎 核心→生成權限</button>
 <button onclick="useEvolutionCore('inscribe')">💎 核心→裝備銘刻</button><br>
 <button onclick="worldlineMaterial('purify')">🌸 光材淨化腐敗</button>
 <button onclick="worldlineMaterial('balance')">☯️ 光闇平衡</button>
 <button onclick="worldlineMaterial('corrupt')">🥀 暗材推動腐敗</button>
 ${m.inscriptions.length?'<div class="small">銘刻紀錄：'+m.inscriptions.slice(0,3).map(x=>cloudEsc(x)).join("｜")+"</div>":""}`}
function buildFeature(k){if(!S)return;ensureFeatures();let d=BUILDING_DEFS[k];if(!d)return;
 if(k==="temple"&&!(S.lv>=10||S.prosperity>=40)){toast("⛩️ 淨化神殿需要10級或繁榮40");return}
 let c=buildingCost(k);if(!canPayCost(c)){toast("🏡 條件不足："+d.name+" 需要 "+costText(c));return}
 payCost(c);S.buildings[k]++;S.prosperity=clamp(S.prosperity+prosperityMul()/(1+S.buildings[k]),0,100);
 if(k==="temple")S.corruption=clamp(S.corruption-1/(1+S.buildings.temple),0,100);
 log("🏡 "+d.name+"建成（第 "+S.buildings[k]+" 座，消耗 "+costText(c)+"）："+d.desc);save();render()}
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
 ${Object.entries(BUILDING_DEFS).map(([k,d])=>`<button onclick="buildFeature('${k}')">${d.icon} 建${d.name}（${costText(buildingCost(k))}）</button>`).join("")}
 <button class="gold" onclick="villageDefense()">🛡️ 今日村莊攻防</button><span class="small">${f.defenseDay===featureDay()?"今日已結算":"每日一次，城牆與哨塔提高守村力"}</span>`}
function marketFeatureHtml(){if(!S)return "";ensureFeatures();let f=S.features,mat=ELEM_MAT[playerMainElem()]||"木材";
 return `<h4>🌍 演化結算／材料互通／供需調節</h4><div class="small">目前 ${worldline()}之線；主屬性材料 ${mat} 庫存 ${S.bag[mat]||0}（${supplyText(mat)}）。庫存過剩賣價下降、稀少賣價上升，影子商人自動調節，囤貨不划算。</div>
 <button class="gold" onclick="claimEvolutionSettlement()">🌍 領今日演化結算</button><button onclick="convertMaterials()">🏪 材料互通（過剩×3→${mat}×1）</button><span class="small">${f.settlementDay===featureDay()?"今日結算已領":"每日一次，依世界線給不同獎勵"}</span>${materialPanelHtml()}`}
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

/* 登入前更新公告（Zhang 2026-12-24）：標題畫面先發遊戲更新內容，再進入遊戲。 */
const UPDATE_NOTES=[
 {version:"20261224t",date:"2026-12-24",title:"登入前更新公告＋破防方向澄清",items:["標題畫面新增遊戲更新內容，進入遊戲前先看本次更新","新版本第一次開啟會標示 NEW，看過後可收合","怪物破防增幅改名為破玩家防禦增幅：是怪物打玩家更痛，不是玩家打怪物更快","修正三千血怪三下打死：怪物血量加入技能輪替＋連擊的預期下數下限，初級3下／中級6下／高級9下，精英小王大王再加倍","全面排查批次修正：王血計入連擊、降三防只算一次、淨化成功不再取消怪物反擊、手動模式怪物行為與增幅每tick推進","所有練功區表定等級不變，怪物血量／防禦／傷害等戰鬥能力上調三級（30級怪以33級能力戰鬥，掉落與經驗仍照30級）","目標欄新增表定Lv／戰鬥Lv徽章，放在怪物名字旁邊不再被詳細文字擠掉","戰鬥／掉落／系統日誌移除時間註記，舊紀錄的時間也一併不顯示","手機版更新公告修正頂部被裁掉，公告區可獨立捲動","怪物目標欄改半透明，看得到後面戰鬥畫面","吸血吸魔改40%觸發，不再刀刀吸；觸發時吸血吸魔各10%，離線同步","智慧補血加緊急保命：低血或下一擊可能致命時無視冷卻補血，低血盾薄時緊急開盾"]},
 {version:"20261224h",date:"2026-12-24",title:"材料應用系統",items:["材料有四個去處：建設、養成、交易、改變世界","村莊建築消耗主題材料與世界特產","屬性材料可餵養屬性與裝備，每日最多5次","特產可加工或交影子商隊；演化核心可投入 Gene Link、村莊核心、生成權限與銘刻","光暗材料可調節腐敗與世界走向"]},
 {version:"20261224g",date:"2026-12-24",title:"智慧補血門檻",items:["補血門檻依等級、血量、補血量、護盾、怪物危險與最近承傷自動調整","手動百分比改為偏好中心，智慧門檻限制40%–70%","普通怪不亂早補，大王、衝鋒、破盾增幅時提早補血"]},
 {version:"20261224f",date:"2026-12-24",title:"小王大王與怪物行為",items:["怪物生態：小怪→精英→小王→大王→日週月年王","新增分裂型、衝鋒型、遠程型行為反演化","怪物會施放攻擊、破防、破盾、護盾、補血、回血群體增幅"]},
 {version:"20261224d/e",date:"2026-12-24",title:"隨機反制適應",items:["遇強則強依整體強弱隨機抽厚血、高防、高傷、破盾、降攻、抗淨化、高命中型","弱玩家可能遇到遲緩型；全地圖適應型維持開啟","適應標籤移到怪物名牌與目標框第一行"]},
 {version:"20261224c",date:"2026-12-24",title:"全怪物A案",items:["普通怪傷害以高一級計算，表定等級與掉落不變","全怪物可降攻、降三防、降屬性傷害、破盾，血過半回血一次","護盾擋全部傷害，但破盾會穿過一部分"]},
 {version:"20261224b",date:"2026-12-24",title:"C雲雛形批次",items:["三榜、影子隊友、影子競技、懸賞、影子世界王","玩家世界投稿、搜尋、進入、評分與創作者收益","演化結算、材料互通、供需調節、村莊建設攻防、熱更新提示","世界聊天只顯示真人，影子不重覆、不假裝回話"]}];
function renderUpdateNotes(){let el=document.getElementById("updateNotes");if(!el)return;
 let seen="";try{seen=localStorage.getItem("zhutian-update-seen")||""}catch(e){}
 let isNew=seen!==APP_VERSION,latest=UPDATE_NOTES[0];
 el.innerHTML=`<details ${isNew?"open":""} style="background:rgba(15,23,42,.72);border:1px solid rgba(245,158,11,.55);border-radius:14px;padding:12px 14px">
 <summary style="cursor:pointer;font-weight:800;color:#fbbf24">📣 遊戲更新內容 ${isNew?'<span style="background:#ef4444;color:white;border-radius:999px;padding:1px 7px;font-size:12px">NEW</span>':""}<span style="float:right;color:#e5e7eb;font-size:13px">版本 ${APP_VERSION}</span></summary>
 <div style="margin-top:10px;color:#f8fafc"><b>${latest.date}｜${latest.title}</b>
 <ul style="margin:7px 0 10px 20px;padding:0;line-height:1.55">${latest.items.map(x=>"<li>"+x+"</li>").join("")}</ul>
 ${UPDATE_NOTES.slice(1).map(n=>`<details style="margin-top:7px"><summary style="cursor:pointer;color:#fde68a">${n.date}｜${n.title}（${n.version}）</summary><ul style="margin:6px 0 8px 20px;padding:0;line-height:1.55">${n.items.map(x=>"<li>"+x+"</li>").join("")}</ul></details>`).join("")}
 <button type="button" class="gold" style="margin-top:10px" onclick="markUpdateSeen()">知道了，進入遊戲前先看完</button></div></details>`}
function markUpdateSeen(){try{localStorage.setItem("zhutian-update-seen",APP_VERSION)}catch(e){}renderUpdateNotes();toast("📣 已看過本次更新內容")}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",renderUpdateNotes);else renderUpdateNotes()}
function checkHotUpdate(){if(typeof fetch==="undefined"||typeof document==="undefined")return;
 fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
  if(!j||!j.version||j.version===APP_VERSION)return;let el=document.getElementById("hotUpdateBanner");
  if(!el){el=document.createElement("button");el.id="hotUpdateBanner";el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:999;padding:12px 18px;border-radius:999px;background:#f59e0b;color:#111;font-weight:700;box-shadow:0 8px 28px rgba(0,0,0,.45)";document.body.appendChild(el)}
  el.textContent="🔥 有新版本 "+j.version+"，點我熱更新（存檔不洗）";el.onclick=()=>location.reload();
 }).catch(()=>{})}
if(typeof document!=="undefined"){setTimeout(checkHotUpdate,2500);setInterval(()=>{if(!document.hidden)checkHotUpdate()},60000)}
