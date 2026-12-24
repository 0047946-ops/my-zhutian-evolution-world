/* 核心狀態、存檔、標題流程、演化基礎值 */
let S=null,paused=false,monsters=[],shadows=[],dying=[],heroPos={x:0,y:0},patrol={x:0,y:0},bagTab="材料",marketOpen=false,tickN=0;
/* 絲滑移動引擎（Zhang：上下左右卡、不像影片絲滑）：
   舊版移動只在 900ms 戰鬥 tick 裡往巡邏點挪 5%、畫面 80ms 才重畫，
   等於一秒跳一步。改為連續速度模型，由 rAF 每幀以 dt 推進：
   搖桿給方向速度（按住持續走、推越遠越快）、點地圖給目標點等速前往
   並在接近時平滑減速；加減速用指數平滑，起步停步都不頓。
   朝向依螢幕速度方向，行走相位依實際走過距離累積，腳步與位移同步。 */
let heroVel={x:0,y:0},joyVec={x:0,y:0,active:false},keyVec={x:0,y:0},moveTarget=null,walkDist=0,heroMoving=false,heroSpeedNow=0;
const HERO_MAX_SPEED=4.4; /* 等角座標單位/秒，螢幕約 150px/s */
/* 自動巡邏找怪（Zhang：人物沒走動、定點揮刀）：
   舊版主角只在搖桿/鍵盤/點地圖時才動，戰鬥 tick 不管距離直接打 monsters[0]，
   所以人物站定點隔空揮刀。改為：無手動操作時主角自己鎖定最近的怪、
   走路幀依實際移動播放、走近到攻擊距離才出手；殺完自動走向下一隻。
   手動搖桿/鍵盤/點地圖永遠優先，放開後恢復自動巡邏。村莊無怪，緩步散步。 */
const AUTO_SEEK_SPEED=3.0,AUTO_STOP_DIST=1.15,MELEE_RANGE=1.55,RANGED_RANGE=2.7;
/* 手動攻擊判定放寬（Zhang 2026-12-23 回報：手動靠近怪物按攻擊有時有有時沒有）：
   根源是 heroTargetMonster 黏住舊目標——身邊有怪、鎖定的卻是遠處那隻，
   距離判定不過就只寫一行日誌，看起來像沒反應。手動改為每次鎖定最近的怪、
   範圍比自動寬（近戰1.55→2.35、遠程2.7→3.5，再加怪體型/王加成），
   太遠時自動追近鎖定的怪並跳提示，不再默默沒反應。 */
const MANUAL_MELEE_RANGE=2.35,MANUAL_RANGED_RANGE=3.5,MANUAL_ATK_CD=420,MANUAL_SKILL_CD=650;
let heroTarget=null,strollTarget=null,strollPauseUntil=0,manualChase=null;
function manualRangeFor(m,skill){let base=skill?((skill==="重矢"||skill==="能量球"||(typeof parseElemSkill==="function"&&parseElemSkill(skill))||(typeof awakenNodeOf==="function"&&awakenNodeOf(skill)))?MANUAL_RANGED_RANGE:MANUAL_MELEE_RANGE):MANUAL_MELEE_RANGE;
 return base+Math.max(0,((m&&m.scale)||1)-1)*.5+(m&&m.isBoss?.45:0)}
function nearestMonster(){let best=null,bd=1e9;monsters.forEach(m=>{if(m.hp<=0)return;let d=heroDistTo(m);if(d<bd){bd=d;best=m}});return best}
function manualTargetMonster(skill){ /* 手動鎖定：範圍內最近的怪優先（王在範圍內優先王）；範圍內沒有就鎖最近的怪供追近 */
 let inRange=monsters.filter(m=>m.hp>0&&heroDistTo(m)<=manualRangeFor(m,skill));
 let boss=inRange.find(m=>m.isBoss);
 let m=boss||inRange.sort((a,b)=>heroDistTo(a)-heroDistTo(b))[0]||nearestMonster();
 if(m)heroTarget=m;return m}
function heroTargetMonster(){
 let boss=monsters.find(m=>m.isBoss&&m.hp>0);if(boss){heroTarget=boss;return boss} /* 王戰優先鎖定王 */
 if(heroTarget&&monsters.includes(heroTarget)&&heroTarget.hp>0)return heroTarget;
 heroTarget=null;let best=1e9;
 monsters.forEach(m=>{if(m.hp<=0)return;let d=Math.hypot(m.x-heroPos.x,m.y-heroPos.y);if(d<best){best=d;heroTarget=m}});
 return heroTarget}
function heroDistTo(m){return m?Math.hypot(m.x-heroPos.x,m.y-heroPos.y):1e9}
function skillRange(skill){return (skill==="重矢"||skill==="能量球"||(typeof parseElemSkill==="function"&&parseElemSkill(skill))||(typeof awakenNodeOf==="function"&&awakenNodeOf(skill)))?RANGED_RANGE:MELEE_RANGE} /* 屬性系技能遠程施放 */
function stopHeroMotion(){heroVel.x=0;heroVel.y=0;moveTarget=null;manualChase=null;joyVec.active=false;joyVec.x=0;joyVec.y=0;heroTarget=null;strollTarget=null}
function updateMovement(dt,now){
 if(!S)return; /* paused=手動模式（暫停放置）：搖桿/鍵盤/點地圖照常移動、怪物照常巡邏走動，
   只是主角不自動找怪/散步（Zhang 2026-12-23 回報：繼續放置時移動沒反應、怪物沒走動） */
 dt=Math.min(Math.max(dt,0),.05); if(dt<=0)return;
 let desX=0,desY=0,sx=0,sy=0,mag=0;
 if(joyVec.active){sx=joyVec.x;sy=joyVec.y}
 else if(keyVec.x||keyVec.y){sx=keyVec.x;sy=keyVec.y}
 mag=Math.hypot(sx,sy);
 if(mag>.08){
   /* 螢幕方向→等角速度：螢幕 dx∝(vx-vy)、dy∝(vx+vy)/2，反解 vx,vy；
      推桿幅度經曲線放大，小推慢走、大推快跑 */
   let m=Math.min(1,(mag-.08)/.92),curve=m*m*(3-2*m),sp=HERO_MAX_SPEED*(.25+.75*curve);
   let ux=sx/mag,uy=sy/mag;
   desX=(ux+2*uy)/2*sp;desY=(2*uy-ux)/2*sp;
   moveTarget=null;manualChase=null; /* 手動輸入永遠優先，取消追怪 */
 }else if(moveTarget){manualChase=null;
   let dx=moveTarget.x-heroPos.x,dy=moveTarget.y-heroPos.y,dist=Math.hypot(dx,dy);
   if(dist<.05){moveTarget=null}
   else{let sp=HERO_MAX_SPEED*Math.min(1,dist/.85); /* 接近目標平滑減速，不急停 */
     desX=dx/dist*sp;desY=dy/dist*sp}
 }else if(manualChase&&manualChase.hp>0&&monsters.includes(manualChase)){
   /* 手動按攻擊但太遠：追近鎖定的怪（怪巡邏走動也跟得上），進範圍停步面向牠，再按攻擊就打得到 */
   let dx=manualChase.x-heroPos.x,dy=manualChase.y-heroPos.y,dist=Math.hypot(dx,dy);
   if(dist<=manualRangeFor(manualChase)*.72){let sdx=dx-dy;if(Math.abs(sdx)>.08)heroAnim.dir=sdx>=0?1:-1;heroAnim.back=(dx+dy)/2<-.35;manualChase=null}
   else{let sp=HERO_MAX_SPEED*Math.min(1,(dist-1)/1.2+.4);desX=dx/dist*sp;desY=dy/dist*sp}
 }else if(!paused&&currentPlace()==="village"){
   /* 村莊散步巡邏：走到一點停一下再換下一點，不再站著不動 */
   let tNow=now||Date.now();
   if(tNow>=strollPauseUntil){
     if(!strollTarget)strollTarget={x:rnd(-4.2,4.2),y:rnd(-3.2,3.6)};
     let dx=strollTarget.x-heroPos.x,dy=strollTarget.y-heroPos.y,dist=Math.hypot(dx,dy);
     if(dist<.18){strollTarget=null;strollPauseUntil=tNow+rnd(1400,3000)}
     else{let sp=1.35*Math.min(1,dist/.7+.25);desX=dx/dist*sp;desY=dy/dist*sp}
   }
 }else if(!paused){
   /* 自動找怪（自動放置模式）：鎖定最近的怪走過去，進入停步距離就站定面向牠揮刀；
      怪巡邏走遠就跟上去，不定點隔空打 */
   let m=heroTargetMonster();
   if(m){
     let dx=m.x-heroPos.x,dy=m.y-heroPos.y,dist=Math.hypot(dx,dy);
     if(dist>AUTO_STOP_DIST){
       let sp=AUTO_SEEK_SPEED*Math.min(1,(dist-AUTO_STOP_DIST)/.9+.35);
       desX=dx/dist*sp;desY=dy/dist*sp;
     }else if(dist<.55&&dist>.01){
       /* 怪刷在腳邊就退半步拉開身位，不疊在一起揮刀 */
       desX=-dx/dist*.9;desY=-dy/dist*.9;
     }else{
       let sdx=dx-dy;if(Math.abs(sdx)>.08)heroAnim.dir=sdx>=0?1:-1;
       heroAnim.back=(dx+dy)/2<-.35;
     }
   }
 }
 /* 指數平滑加減速：起步快反應、停步帶一點滑行，像影片手感 */
 let rate=(desX||desY)?17:19,k=1-Math.exp(-rate*dt);
 heroVel.x+=(desX-heroVel.x)*k;heroVel.y+=(desY-heroVel.y)*k;
 if(!desX&&!desY&&Math.hypot(heroVel.x,heroVel.y)<.02){heroVel.x=0;heroVel.y=0}
 heroPos.x=clamp(heroPos.x+heroVel.x*dt,-5.5,5.5);
 heroPos.y=clamp(heroPos.y+heroVel.y*dt,-4.5,4.5);
 if(heroPos.x<=-5.5||heroPos.x>=5.5)heroVel.x=0;
 if(heroPos.y<=-4.5||heroPos.y>=4.5)heroVel.y=0;
 heroSpeedNow=Math.hypot(heroVel.x,heroVel.y);
 heroMoving=heroSpeedNow>.12;
 if(heroMoving){
   walkDist+=heroSpeedNow*dt;
   let sdx=heroVel.x-heroVel.y,sdy=(heroVel.x+heroVel.y)/2;
   if(Math.abs(sdx)>.18)heroAnim.dir=sdx>=0?1:-1;
   heroAnim.back=sdy<-.22;
 }
 patrol.x=moveTarget?moveTarget.x:heroPos.x;patrol.y=moveTarget?moveTarget.y:heroPos.y;
 /* 怪物等速巡邏（舊版每 900ms 挪 3%，跟著跳）：每幀 dt 推進 */
 monsters.forEach(m=>{
   if(m.behavior==="ranged"&&m.hp>0){let hd=Math.hypot(m.x-heroPos.x,m.y-heroPos.y);
     if(hd<2.15){m.tx=clamp(m.x+(m.x-heroPos.x)/(hd||1)*2.2,-5,5);m.ty=clamp(m.y+(m.y-heroPos.y)/(hd||1)*2.2,-4,4)}
     else if(hd>4.1){m.tx=heroPos.x;m.ty=heroPos.y}}
   let dx=(m.tx??m.x)-m.x,dy=(m.ty??m.y)-m.y,dist=Math.hypot(dx,dy);
   if(dist<.18){m.tx=rnd(-5,5);m.ty=rnd(-4,4);return}
   let sp=((m.behavior==="charge"?.78:m.elite?.62:.5))*dt;m.x+=dx/dist*sp;m.y+=dy/dist*sp;
   m.walkDist=(m.walkDist||0)+sp;
 });
 /* 影子/NPC 在原地附近緩慢遊走：以家點為中心正弦漂移，不累積偏移 */
 shadows.forEach((s,i)=>{
   if(s.hx===undefined){s.hx=s.x;s.hy=s.y}
   s.x=s.hx+Math.sin(now/2600+i*2.1)*.22;
   s.y=s.hy+Math.cos(now/3100+i*1.3)*.16;
 });
 /* 影子人物不與主角疊圖：太近就讓開（顯示位置每幀由家點重算，推開不累積） */
 shadows.forEach(s=>{let dx=s.x-heroPos.x,dy=s.y-heroPos.y,d=Math.hypot(dx,dy);
   if(d<.95){if(d<.01){dx=.7;dy=.7;d=1}s.x=heroPos.x+dx/d*.95;s.y=heroPos.y+dy/d*.95}});
}
let session={start:Date.now(),exp:0,coins:0,kills:0,mats:{},lsHp:0,lsMp:0,lsShield:0,healTotal:0,healCasts:0},floats=[],fx=[],particles=[],view={scale:1,ox:0,oy:0},heroAnim={atkAt:0,castAt:0,victoryAt:0,skill:"重擊",hurtAt:0,deathAt:0,dir:1,back:false},bossShowUntil=0,shakeUntil=0;
const PORTAL={x:-4.5,y:-3.6};
let logTab="combat",logFilter="all",chatUnread=0,toastUntil=0,resetArmed=0,lastHealTick=-99,lastHealLogTick=-999,lastShieldTick=-99,lastShieldLogTick=-999;
let muted=false;try{muted=localStorage.getItem("zhutian-muted")==="1"}catch(e){}
let AC=null;function beep(f,d,type,vol){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();let o=AC.createOscillator(),g=AC.createGain();o.type=type||"sine";o.frequency.value=f;g.gain.setValueAtTime(vol||.05,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+(d||.12));o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+(d||.12))}catch(e){}}
function toggleMute(){muted=!muted;try{localStorage.setItem("zhutian-muted",muted?"1":"0")}catch(e){}$("muteBtn").textContent=muted?"🔇":"🔊";if(!muted)beep(660,.1)}
function showPage(name,btn){if(name==="battle"&&!S){showTitle();return}document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));document.querySelectorAll("#bottomnav button").forEach(b=>b.classList.toggle("active",b.dataset.page===name));beep(520,.05,"triangle",.02);if(name==="battle")draw();window._forceRender=true;if(S&&typeof render==="function")render()} /* 切頁強制刷新該頁（隱藏頁平常不重建，效能優化） */
function celebrate(text){let c=$("celebrate");c.textContent=text;c.classList.add("show");setTimeout(()=>c.classList.remove("show"),2200)}
function burst(x,y,color,n){n=Math.min(Math.ceil((n||14)/2),18);if(S&&S.auto&&S.auto.powersave)n=Math.min(n,4);if(particles.length>110)particles.splice(0,particles.length-110);for(let i=0;i<(n||14);i++){let a=Math.random()*6.28,v=rnd(.4,1.8);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.7,t0:Date.now(),color})}}
function bossBubble(text,ms){let b=$("bossBubble");b.textContent=text;b.classList.add("show");bossShowUntil=Date.now()+(ms||2600);setTimeout(()=>{if(Date.now()>=bossShowUntil)b.classList.remove("show")},ms||2600)}
function addFloat(x,y,text,color,opts){opts=opts||{};floats.push({x,y,text,color:color||"#fff",t0:Date.now(),size:opts.size||16,dur:opts.dur||1400,prio:!!opts.prio});while(floats.length>36){let i=floats.findIndex(f=>!f.prio);floats.splice(i<0?0:i,1)}} /* 吸血/補血等重要跳字 prio 不被傷害跳字洗掉 */
function perMin(v){let m=Math.max((Date.now()-session.start)/60000,1/6);return (v/m).toFixed(1)}
function closeOffline(){$("offlineModal").classList.add("hidden")}
function setHealPct(v){if(!S)return;S.auto.healPct=+v;$("healPctVal").textContent=v+"%";let b=$("skillHealPctVal");if(b)b.textContent=v+"%";save()}
function setSmartHeal(v){if(!S)return;S.auto.smartHeal=!!v;log(v?"💚 智慧補血門檻開啟：依等級、血量、補血量、護盾與怪物危險自動調整":"💚 智慧補血門檻關閉：使用手動補血門檻");save()}
function setShieldPct(v){if(!S)return;S.auto.shieldPct=+v;let a=$("shieldPctVal");if(a)a.textContent=v+"%";let b=$("skillShieldPctVal");if(b)b.textContent=v+"%";save()}
function setAutoSell(v){if(!S)return;S.auto.autoSell=!!v;log(v?"自動上架已開：超過保留量的材料自動賣到影子交易所":"自動上架已關");save()}
function setAutoKeep(v){if(!S)return;S.auto.keep=clamp(+v||0,0,99);save()}
function setAutoBoss(v){if(!S)return;S.auto.autoBoss=!!v;log(v?"自動挑戰日王已開：每天自動打一次，王記得你":"自動挑戰日王已關");save()}
function setPowersave(v){if(!S)return;S.auto.powersave=!!v;log(v?"省電模式開：粒子與刷新減少，收益不變":"省電模式關");save()}
function code(){return "P815-"+Math.random().toString(36).slice(2,10).toUpperCase()}
/* 創角取名字（Zhang 2026-12-23）：名字存 S.name（最多12字、去標籤字元），
   排行榜/世界聊天/影子快照顯示名字（有稱號帶稱號）；人物頁可改名，改名立即同步後端。
   舊存檔無名字欄位：顯示「諸天旅人」，人物頁取名後同步，不強制擋遊戲。 */
function cleanHeroName(v){return String(v==null?"":v).replace(/[<>&"'`\\]/g,"").replace(/\s+/g," ").trim().slice(0,12)}
function randomHeroName(){let a=["星塵","夜航","裂隙","晨光","玄砂","蒼嵐","曜月","霧島","長風","歸墟","青冥","燼火"],b=["旅人","劍客","守望者","演化者","行者","拾光人","觀星者","拓荒者"];return a[Math.floor(Math.random()*a.length)]+b[Math.floor(Math.random()*b.length)]}
function heroName(){let n=S&&cleanHeroName(S.name);return n||"諸天旅人"}
function fillRandomHeroName(id){let el=typeof document!=="undefined"&&document.getElementById(id);if(el){el.value=randomHeroName();el.focus()}}
function renameHero(){if(!S)return;let el=document.getElementById("renameInput"),n=cleanHeroName(el&&el.value);
if(!n){toast("✏️ 先輸入名字（最多12字）");if(el)el.focus();return}
if(n===cleanHeroName(S.name)){toast("✏️ 名字沒變："+n);return}
let old=heroName();S.name=n;log("✏️ 改名：「"+old+"」→「"+n+"」，同步排行榜／聊天／影子");toast("✏️ 改名成功："+n);
save();if(typeof cloudSyncNow==="function")cloudSyncNow(false)}
function blind(){let a=Array(6).fill(5),left=30;while(left>0){let i=ri(0,5);if(a[i]<16){a[i]++;left--}}return a}
function fresh(bl,name){let st=bl?blind():Array(6).fill(10),mh=100+Math.round((st[1]-10)*4);return {v:1,personal:code(),name:cleanHeroName(name),blind:bl,visualMode:visualMode(),stats:st,behavior:[0,0,0,0,0,0],debuffUntil:0,monsterDebuff:null,free:0,lv:1,exp:0,coins:50,hp:mh,maxhp:mh,mp:50+st[3]*5,shieldVal:0,kills:0,map:0,paused:false,
skills:{"重擊":0,"重矢":0,"能量球":0,"盾擊":0},skillOn:{},learn:{},learnTier:{},elem:Object.fromEntries(Object.keys(ELEMS).map(k=>[k,0])),fusion:"",fusions:[],equip:{weapon:0,armor:0,shield:0,acc:0},equipProg:0,equipAwaken:{weapon:0,armor:0,shield:0,acc:0},evoPressure:0,equipFixV1:true,trial:{fire:20,ice:10},graduated:false,seed:{},
bag:Object.assign({"木材":3},Object.fromEntries(Object.values(ELEM_MAT).map(k=>[k,0]))),special:Object.fromEntries(PRESET_WORLDS.map(w=>[w.special,0])),collection:["起始武器（銘刻：本人養成）","商人胚子劍（未養成）"],cosmetic:["新手披風"],shop:{owned:["outfit-novice","fx-none","title-none"],equipped:{outfit:"outfit-novice",fx:"fx-none",title:"title-none"},boosts:{exp:{mul:1,remainSec:0},elem:{mul:1,remainSec:0},equip:{mul:1,remainSec:0}},boostDay:"",boostUsed:{exp:0,elem:0,equip:0}},
corruption:25,prosperity:35,wlLine:"重生",wlCandidate:"",wlCandidateMin:0,buildings:{wall:0,farm:0,temple:0,watchtower:0,warehouse:0,marketHall:0},bossLadder:0,bossWins:0,bossLosses:0,week:{wins:0,losses:0,maxLadder:0},monthAcc:0,yearAcc:0,lastBossDay:"",bossCycle:{weekKey:"",monthKey:"",yearKey:"",weekDone:"",monthDone:"",yearDone:"",weekDoneDate:"",monthDoneDate:"",yearDoneDate:"",weekLadder:0,monthLadder:0,yearLadder:0},bossTierStats:{week:{wins:0,losses:0},month:{wins:0,losses:0},year:{wins:0,losses:0}},mapElem:"fire",tomorrowElem:"",announced:false,announceDay:"",
rep:0,repQuest:{day:"",done:0,active:null,offer:null,cooldownUntil:0,completed:0},worldId:"star",selectedWorldId:"star",worldRep:{star:0},worldRepQuest:{},inWorld:false,atVillage:true,mapVersion:2,auto:{healPct:50,smartHeal:true,shieldPct:50,autoSell:false,keep:10,autoBoss:false,powersave:false},offHist:[],sysLog:[],chatLog:[],creatorRevenue:0,taskPvp:{shadowTeam:"影子隊·疾風",best:0},genTier:1,createdAt:Date.now(),awakenNodes:[],last:Date.now(),log:["歡迎來到諸天中樞村莊。點「地圖選單」去練功地圖打怪，或用村莊傳送門前往基本屬性預設世界（金木水火土日月黑闇暗光）與星砂玄幻界。"],chronicle:[]}}
/* 三地點（Zhang：傳送諸天中樞應該是村莊，不是炎塔）：
   village=諸天中樞村莊（房屋村民廣場）／training=練功地圖（野外洞穴塔）／world=星砂玄幻界。
   傳送門只在村莊↔星砂之間；練功圖要先回村莊。 */
function currentPlace(){return !S?"village":S.inWorld?"world":S.atVillage?"village":"training"}
/* 基本屬性預設世界（金木水火土日月黑闇暗光＋星砂保留）：聲望與居民委託各世界獨立，
   S.rep/S.repQuest 是目前所在世界的，worldRep/worldRepQuest 存其他世界的，切換時互存互載。 */
function presetWorld(id){return PRESET_WORLDS.find(w=>w.id===id)||PRESET_WORLDS[PRESET_WORLDS.length-1]}
function curWorld(){return presetWorld(S?S.worldId:"star")}
function selectedWorld(){return presetWorld(S?(S.selectedWorldId||S.worldId):"star")}
function worldRepOf(id){if(!S)return 0;return id===S.worldId?(S.rep||0):((S.worldRep&&S.worldRep[id])||0)}
function sign(o){let s=JSON.stringify(o)+o.personal,h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h.toString(16)}
/* 離線結算未完成前 save 不得更新 S.last，否則標題畫面背後的自動存檔會把整晚離線時間洗掉（Zhang 今早上線沒跳結算） */
function save(){if(!S)return;if(!pendingOffline)S.last=Date.now();localStorage.setItem("zhutian-save",JSON.stringify({data:S,sig:sign(S)}));if(typeof cloudQueueSync==="function")cloudQueueSync();render()}
function normalizeSave(data){let out=Object.assign(fresh(false),data);out.name=cleanHeroName(data.name); /* 舊存檔無名字：空字串，顯示諸天旅人，人物頁可取名 */out.equip=Object.assign({weapon:0,armor:0,shield:0,acc:0},data.equip);
out.elem=Object.assign(Object.fromEntries(Object.keys(ELEMS).map(k=>[k,0])),data.elem);
out.bag=Object.assign(Object.assign({"木材":0},Object.fromEntries(Object.values(ELEM_MAT).map(k=>[k,0]))),data.bag);
out.auto=Object.assign({healPct:50,smartHeal:true,shieldPct:50,autoSell:false,keep:10,autoBoss:false,powersave:false},data.auto);
out.equipAwaken=(data.equipAwaken&&typeof data.equipAwaken==="object")?{weapon:clamp(+data.equipAwaken.weapon||0,0,99),armor:clamp(+data.equipAwaken.armor||0,0,99),shield:clamp(+data.equipAwaken.shield||0,0,99),acc:clamp(+data.equipAwaken.acc||0,0,99)}:{weapon:equipStage(out.equip.weapon),armor:equipStage(out.equip.armor),shield:equipStage(out.equip.shield),acc:equipStage(out.equip.acc)}; /* 舊存檔無覺醒欄位：已達里程碑直接保留進階名稱與加成，不補跳慶祝 */
out.skillOn=(data.skillOn&&typeof data.skillOn==="object")?Object.assign({},data.skillOn):{}; /* 舊存檔無勾選欄位：全部預設打勾可釋放 */
out.learn=(data.learn&&typeof data.learn==="object")?Object.assign({},data.learn):{};out.learnTier=(data.learnTier&&typeof data.learnTier==="object")?Object.assign({},data.learnTier):{};out.skills=Object.assign({"重擊":0,"重矢":0,"能量球":0,"盾擊":0},data.skills); /* 舊存檔無中/高階學習欄位自動補，初階進度與已學技能原樣保留 */
out.createdAt=+data.createdAt||Date.now();out.awakenNodes=Array.isArray(data.awakenNodes)?data.awakenNodes.filter(x=>[50,70,90].includes(x)):[50,70,90].filter(x=>out.lv>=x); /* 舊存檔已達覺醒節點直接保留外觀與新招，不補跳慶祝 */out.behavior=Array.isArray(data.behavior)?[0,1,2,3,4,5].map(i=>Math.max(0,+data.behavior[i]||0)):[0,0,0,0,0,0];out.debuffUntil=0;out.monsterDebuff=data.monsterDebuff&&data.monsterDebuff.remain>0?data.monsterDebuff:null;out.maxhp=maxHpFor(out);out.hp=clamp(+out.hp||out.maxhp,1,out.maxhp);out.mp=clamp(data.mp==null?Math.round(50+((out.stats[3]||10)+(out.behavior[3]||0))*5):+data.mp||0,0,Math.round(50+((out.stats[3]||10)+(out.behavior[3]||0))*5)); /* 舊存檔無魔力欄位：補滿，吸魔/技能消耗用真值 */out.shieldVal=clamp(+out.shieldVal||0,0,Math.round(out.maxhp*.25+((out.stats[3]||10)+(out.behavior[3]||0))*2+equipBonus(out.equip.shield,3)));out.evoPressure=clamp(+out.evoPressure||0,0,1); /* 舊存檔無反演化壓力欄位，自動補0 */if(!out.fusions)out.fusions=out.fusion?[out.fusion]:[];if(!out.offHist)out.offHist=[];if(!out.sysLog)out.sysLog=[];out.chatLog=Array.isArray(data.chatLog)?data.chatLog.filter(x=>typeof x==="string").slice(0,60):(Array.isArray(out.log)?out.log.filter(x=>/💬/.test(x)).slice(0,60):[]); /* 舊存檔無聊天欄位：從日誌撈回聊天行 */
if(data.mapVersion!==2){out.map=[0,3,6][data.map]||0;out.mapVersion=2;out.mapElem=MAPS[out.map].elem}
if(!MAPS[out.map])out.map=0;
if(data.atVillage===undefined)out.atVillage=false; /* 舊存檔維持原本練功地圖，不擅自把掛機中的人拉回村莊 */
out.atVillage=!!out.atVillage&&!out.inWorld;
if(!data.equipFixV1){out.equipFixV1=true;let avg=Math.floor((out.equip.weapon+out.equip.armor)/2);["shield","acc"].forEach(k=>{if(out.equip[k]<avg)out.equip[k]=avg})}
if(!out.repQuest||typeof out.repQuest!=="object")out.repQuest={day:"",done:0,active:null,offer:null,cooldownUntil:0,completed:0};
out.special=Object.assign(Object.fromEntries(PRESET_WORLDS.map(w=>[w.special,0])),data.special);
if(!PRESET_WORLDS.some(w=>w.id===out.worldId))out.worldId="star"; /* 舊存檔無世界欄位：在範例世界者視為星砂，聲望/委託原樣保留 */
if(!PRESET_WORLDS.some(w=>w.id===out.selectedWorldId))out.selectedWorldId=out.worldId;
out.worldRep=(data.worldRep&&typeof data.worldRep==="object")?Object.assign({},data.worldRep):{};
out.worldRepQuest=(data.worldRepQuest&&typeof data.worldRepQuest==="object")?Object.assign({},data.worldRepQuest):{};
out.worldRep[out.worldId]=out.rep||0;out.worldRepQuest[out.worldId]=out.repQuest;
out.bossCycle=Object.assign({weekKey:"",monthKey:"",yearKey:"",weekDone:"",monthDone:"",yearDone:"",weekDoneDate:"",monthDoneDate:"",yearDoneDate:"",weekLadder:0,monthLadder:0,yearLadder:0},data.bossCycle);
out.bossTierStats={week:Object.assign({wins:0,losses:0},data.bossTierStats&&data.bossTierStats.week),month:Object.assign({wins:0,losses:0},data.bossTierStats&&data.bossTierStats.month),year:Object.assign({wins:0,losses:0},data.bossTierStats&&data.bossTierStats.year)};
out.week=Object.assign({wins:0,losses:0,maxLadder:0},data.week);out.bossLadder=clamp(+out.bossLadder||0,-5,20);out.monthAcc=+out.monthAcc||0;out.yearAcc=+out.yearAcc||0;
if(typeof ensureShop==="function"){S=out;ensureShop()}else if(!out.shop)out.shop={owned:["outfit-novice","fx-none","title-none"],equipped:{outfit:"outfit-novice",fx:"fx-none",title:"title-none"},boosts:{exp:{mul:1,remainSec:0},elem:{mul:1,remainSec:0},equip:{mul:1,remainSec:0}},boostDay:"",boostUsed:{exp:0,elem:0,equip:0}};
out.visualMode=(data.visualMode==="normal"||data.visualMode==="q")?data.visualMode:visualMode();applyVisualMode(out.visualMode,false);
out.buildings=Object.assign({wall:0,farm:0,temple:0,watchtower:0,warehouse:0,marketHall:0},data.buildings);if(typeof ensureFeatures==="function"){S=out;ensureFeatures()}
if(!out.wlLine)out.wlLine=rawWorldline(out);if(out.wlCandidate===undefined)out.wlCandidate="";if(!(out.wlCandidateMin>=0))out.wlCandidateMin=0;
return out}
function load(){try{let x=JSON.parse(localStorage.getItem("zhutian-save"));if(x&&x.sig===sign(x.data)){S=normalizeSave(x.data);return true}}catch(e){}return false}
let pendingOffline=false;
function progressText(){return S?`既有進度：${heroName()} Lv${S.lv} · ${currentPlace()==="village"?"🏠 諸天中樞村莊":currentPlace()==="world"?curWorld().icon+" "+curWorld().name:MAPS[S.map].name+"（"+MAPS[S.map].lvMin+"–"+MAPS[S.map].lvMax+"級）"} · 擊殺 ${S.kills} · 遊戲幣 ${S.coins}${S.graduated?" · 已畢業":" · 新手期"}`:"尚無既有進度，進入遊戲將建立新人物。"}
function showTitle(){syncVisualModeUI();$("titleProgress").textContent=progressText();$("readSummary").textContent=progressText();$("enterHint").textContent=S?"繼續 "+heroName()+" Lv"+S.lv+" 的冒險":"建立新人物（明牌／盲盒）";$("titleScreen").classList.remove("hidden")}
function enterGame(){$("titleScreen").classList.add("hidden");if(!S){$("start").classList.remove("hidden");let ni=$("heroNameInput");if(ni&&!ni.value.trim())ni.value=randomHeroName();draw();return}
$("start").classList.add("hidden");showPage("battle");pendingOffline=false;offline(); /* 每次進入都檢查離線間隔（offline 內含 3 分鐘門檻），回標題放一晚再進來也結算 */if(!monsters.length)spawn();render();if(typeof cloudPollChat==="function")cloudPollChat()}
function toggleReadPanel(){$("readSummary").textContent=progressText();$("readPanel").classList.toggle("hidden")}
function importTitleSave(){try{let x=JSON.parse(decodeURIComponent(escape(atob($("titleSaveBox").value.trim()))));if(x.sig!==sign(x.data))throw 0;
if(S&&x.data.personal!==S.personal){toast("個人碼不符：不能覆蓋既有進度");return}
S=normalizeSave(x.data);pendingOffline=true;monsters=[];log("存檔讀取成功");enterGame();save()}catch(e){toast("匯入失敗：簽章不符或格式錯誤")}}
function enterEditor(){$("titleScreen").classList.add("hidden");
if(!S){showPage("editor");$("editorLock").classList.remove("hidden");$("editorBody").classList.remove("hidden");
$("editorLock").innerHTML="🛠️ <b>地圖編輯器預覽</b><br>可先看模板與格子；正式生成、平衡認證與匯出需先建立人物，並在 10 級新手畢業後開放生成權限二階。規則由演化系統管理，只能生成平衡的一切。";
drawGrid();toast("編輯器預覽：建立人物並畢業後正式開放");return}
showPage("editor");render();
if(!S.graduated)toast("生成限制：10 級新手畢業後開放編輯器");
else toast("地圖編輯器已開放：只能生成平衡的一切")}
function choose(bl){let ni=$("heroNameInput"),nm=cleanHeroName(ni&&ni.value);
if(!nm){toast("✏️ 先取名字再選人物（可按🎲隨機）");if(ni)ni.focus();return}
S=fresh(bl,nm);$("titleScreen").classList.add("hidden");$("start").classList.add("hidden");
log("✏️ 「"+S.name+"」踏入諸天中樞（排行榜／聊天／影子都顯示這個名字）");
log(bl?"盲盒揭曉："+STATS.map((n,i)=>n+S.stats[i]).join("、")+"（總60）":"明牌人物：六項全10，共60點");offline();spawn();beep(784,.15,"triangle",.06);save();if(typeof cloudPollChat==="function")cloudPollChat()}
function toast(m){let t=$("toast");if(!t)return;t.textContent=m;t.classList.add("show");toastUntil=Date.now()+2600;setTimeout(()=>{if(Date.now()>=toastUntil)t.classList.remove("show")},2600)}
function setLogFilter(f){logFilter=f;if(f==="chat"){logTab="combat";chatUnread=0}
["all","chat","drop","boss"].forEach(k=>{let b=$("lf-"+k);if(b)b.classList.toggle("active",k===f)});
let tc=$("logtab-combat"),ts=$("logtab-sys");if(tc)tc.classList.toggle("active",logTab==="combat");if(ts)ts.classList.toggle("active",logTab==="sys");
renderLog();if(typeof render==="function")render()}
function showLog(tab){logTab=tab;if(tab==="sys"&&logFilter==="chat")logFilter="all";
["all","chat","drop","boss"].forEach(k=>{let b=$("lf-"+k);if(b)b.classList.toggle("active",k===logFilter)});
$("logtab-combat").classList.toggle("active",tab==="combat");$("logtab-sys").classList.toggle("active",tab==="sys");renderLog();if(typeof render==="function")render()}
const SYS_RE=/公告|畢業|升級|建成|交易所|市場|存檔|離線|認證|模板|聲望|傳送|巡邏|自動上架|個人碼|匯入|匯出|學會|融合|裝備靠|覺醒|條件不足|自由點|編年史|地圖演化|前往|補血/;
function escLog(x){return String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
/* 聊天行顯示：拿掉長時間戳（Zhang 回報只看到名字沒看到發言——時間+名字把文字擠出省略號），
   聊天另存 S.chatLog 不被戰鬥訊息洗掉；renderLog 是訊息窗唯一渲染入口（全部/聊天/掉落/王怪/系統一致） */
function renderLog(){if(!S||typeof document==="undefined")return;let el=$("log");if(!el)return;
let cb=$("lf-chat");if(cb)cb.textContent=chatUnread>0?"聊天("+Math.min(chatUnread,99)+")":"聊天";
let src=logFilter==="chat"?(S.chatLog&&S.chatLog.length?S.chatLog:(S.log||[]).filter(x=>/💬/.test(x))):(logTab==="sys"?(S.sysLog||[]):(S.log||[]));
let lines=src.filter(x=>logFilter==="all"||logFilter==="chat"||(logFilter==="drop"?/遊戲幣\+|\+1|掉落|特產|演化核心/.test(x):/日王|週王|月王|年王|精英|反演化|高壓紅利|遇強|遇弱|debuff/.test(x)));
el.innerHTML=lines.slice(0,30).map(x=>{let chat=/💬/.test(x);let disp=chat?String(x).replace(/^.*?💬/,"💬"):String(x).replace(/^(上午|下午)?\d{1,2}:\d{2}:\d{2}\s*/,""); /* 日誌不顯示時間註記，舊紀錄一併拿掉 */
 return '<div'+(chat?' class="chatLine"':"")+">"+escLog(disp)+"</div>"}).join("")||'<div class="small">'+(logFilter==="chat"?"尚無世界聊天，在下方輸入送出。":"尚無紀錄。")+"</div>";
el.scrollTop=0}
function log(m){let line=m; /* Zhang：時間註記不要顯示 */S.log.unshift(line);S.log=S.log.slice(0,40);
if(/💬/.test(m)){if(!Array.isArray(S.chatLog))S.chatLog=[];S.chatLog.unshift(line);S.chatLog=S.chatLog.slice(0,60);
 if(logFilter!=="chat"&&/【世界】/.test(m))chatUnread++}
if(SYS_RE.test(m)){if(!S.sysLog)S.sysLog=[];S.sysLog.unshift(line);S.sysLog=S.sysLog.slice(0,40)}
renderLog();
if(/畢業|升級|建成|公告|離線結算|學會|融合|覺醒/.test(m))toast(m.length>46?m.slice(0,46)+"…":m)}
/* 經驗節奏（Zhang 定案）：基礎需求 lv×100（1級100、2級200，以此類推）；
   1–10 級正常獲取；之後每 10 級難度倍增（×4），且倍率已把商城加倍算進去
   （Zhang：有加倍等於沒經驗難度）——整體再×2 對沖最高經驗加倍×2：
   11–20 ×40、21–30 ×160、31–40 ×640、41–50 ×2560。
   全天吃滿×2 加倍也只是回到原本週數節奏（約一個月到50），不會一天畢業；
   加倍另有每日上限且離線停表不吃，實際比全天加倍更慢。
   50後學天堂形狀（Zhang 定案）：需求封頂不漲（以50級需求12,800,000為準），
   改經驗獲取打折——51–60不打折、61–70×1/2、71–80×1/4、81–90×1/8、91–100×1/16，之後每10級再減半。
   數字不爆炸、時間遞增但不64年。離線經驗同走 expGainMul，同步適用，不另開後門。 */
function expNeed(lv){if(lv>=50)return 12800000;if(lv<=10)return lv*100;let seg=Math.floor((lv-1)/10);return Math.round(lv*100*40*Math.pow(4,seg-1))}
function expGainMul(lv){if(lv<=60)return 1;return Math.pow(.5,Math.floor((lv-61)/10)+1)}
/* 三條並行（Zhang 2026-12-23 拍板，治「武器越強殺越快、成長越快」正回饋）：
   ①裝備門檻陡升 equipNeedAt：+10前維持舊節奏（新手有感），之後二次陡升，
     全+50約11.5萬隻擊殺（炎塔20隻/分約96小時），+50後更陡、明顯放慢。
   ②怪物反演化變厚 evoPressure：殺越快壓力越高，新生怪血量與防禦（減傷）跟著長，
     停打/回村壓力以約10分鐘時間常數衰減；壓力存檔、離線同樣累積衰減。
   ③裝備邊際遞減 equipBonus：+10前每+1全額（Zhang現有+7不被砍），之後對數遞減，
     武器+50攻擊加成約68（舊100）、+100約96（舊200），數字仍往上但追不上怪演化。 */
function equipNeedAt(x){x=Math.max(0,x||0);return Math.round(12+4*x+2.43*Math.pow(Math.max(0,x-10),2))}
function equipNeed(){return equipNeedAt(Math.max(...Object.values(S.equip)))}
function equipBonus(v,per){v=Math.max(0,v||0);let base=v<=10?per*v:per*10+per*25*Math.log(1+(v-10)/25);return base*awakenMul(v)} /* 覺醒里程碑百分比跳升含在內 */
/* 裝備覺醒進階（Zhang 2026-12-23 列入）：裝備靠擊殺行為成長，每累積+10強化一里程碑，
   自動覺醒進階改名改外觀（生鏽鐵劍→精煉鋼劍→炎魔斬鐵劍式，依玩家主屬性命名，
   +50後以最新融合名命名），該件加成每階+8%（equipBonus內含），不用換裝也有里程碑爽感。
   階位由強化值直接推導，舊存檔已達里程碑者直接顯示進階名稱與加成；equipAwaken記錄已慶祝階位防重複。 */
const EQUIP_KEYS=["weapon","armor","shield","acc"];
const EQUIP_LABEL={weapon:"武器",armor:"防具",shield:"盾牌",acc:"飾品"};
const AWAKEN_ELEM_PREFIX={fire:"炎魔",ice:"極寒",thunder:"雷獄",poison:"淬毒",wind:"疾風",water:"滄海",earth:"大地",metal:"熔金",wood:"森海",light:"聖光",sun:"曜日",moon:"月華",dark:"暗影",abyss:"闇淵",black:"黑魂",chaos:"混沌"};
const AWAKEN_NAMES={
weapon:["生鏽鐵劍","精煉鋼劍","{E}斬鐵劍","{E}諸天劍","{E}界王劍","{F}滅界劍"],
armor:["粗布守村甲","精鍛守村甲","{E}護心甲","{E}諸天甲","{E}界王甲","{F}不滅甲"],
shield:["木紋鎮門盾","精鍛鎮門盾","{E}鎮界盾","{E}諸天盾","{E}界王盾","{F}鎮天盾"],
acc:["星砂小飾","精煉星砂飾","{E}共鳴飾","{E}諸天飾","{E}界王飾","{F}演化飾"]};
function equipStage(v){return Math.floor(Math.max(0,v||0)/10)}
function awakenMul(v){return 1+.08*equipStage(v)}
function equipNextMilestone(v){return (equipStage(v)+1)*10}
function equipAwakenName(k,v,st){st=st||S;let stage=equipStage(v==null?(st.equip[k]||0):v);
let names=AWAKEN_NAMES[k]||AWAKEN_NAMES.weapon,tpl=names[Math.min(stage,names.length-1)];
let main="fire",bv=-1;Object.entries(st.elem||{}).forEach(([ek,ev])=>{if(ev>bv){bv=ev;main=ek}});
let fusion=(st.fusions&&st.fusions.length)?st.fusions[st.fusions.length-1]:(AWAKEN_ELEM_PREFIX[main]||"諸天");
let name=tpl.replace("{E}",AWAKEN_ELEM_PREFIX[main]||"諸天").replace("{F}",fusion);
return stage>=names.length?name+"・覺醒"+stage+"階":name}
function equipAwakenText(k){let v=S.equip[k],stage=equipStage(v),next=equipNextMilestone(v);
return (stage>0?"✦ 覺醒"+stage+"階（該件加成+"+Math.round((awakenMul(v)-1)*100)+"%）":"未覺醒（+10首次覺醒）")+" · 下一里程碑 +"+next+" →「"+equipAwakenName(k,next)+"」（加成+"+Math.round((awakenMul(next)-1)*100)+"%）"}
function evoPressure(){return clamp((S&&S.evoPressure)||0,0,1)}
function evoHpMul(){return 1+.6*evoPressure()}
function evoDefRed(){return .25*evoPressure()}
function gainEvo(kills){if(!S)return;S.evoPressure=1-(1-evoPressure())*Math.exp(-.004*Math.max(0,kills||0))}
function decayEvo(minutes){if(!S)return;S.evoPressure=evoPressure()*Math.exp(-Math.max(0,minutes||0)/10)}
function evoText(){let p=evoPressure();return p<.03?"":`🧬 反演化 血+${Math.round((evoHpMul()-1)*100)}% 防${Math.round(evoDefRed()*100)}%${evoBonusText(p)?" "+evoBonusText(p):""}`}
/* 反演化高壓紅利（Zhang 2026-12-23 收60–100級防爆點B）：壓力不再只是懲罰。
   紅利係數=(壓力-0.4)/0.6夾0~1：元素累積×(1+係數)，壓力滿翻倍；
   稀有演化核心掉率2%×係數，壓力滿2%/殺。壓力平衡量級約0.4~0.5已有小紅利，
   越逼滿怪越厚減傷越高、也越值得打——高風險高報酬，不再越努力越被懲罰。離線同式期望值。 */
function evoBonusRate(p){p=p==null?evoPressure():clamp(p||0,0,1);return clamp((p-.4)/.6,0,1)}
function evoElemMul(p){return 1+evoBonusRate(p)}
function evoCoreChance(p){return .02*evoBonusRate(p)}
function evoBonusText(p){let b=evoBonusRate(p);return b<=0?"":`🔥高壓紅利 元素×${evoElemMul(p).toFixed(2)} 演化核心${(evoCoreChance(p)*100).toFixed(1)}%`}
/* ===== A案整批（Zhang 2026-12-23 拍板）：行為成長＋屬性攻擊遞減＋怪物三防＋3/6/9下＋獎勵跟下數走＋六項真效果 =====
   錨點（Zhang 實測）：24級面板240.5、屬性總和1147、五項20精神10未全力；新手穩打10級、保留一半打到20級。
   練功區分級（Zhang 定）：野外=初級3下、洞穴=中級6下、地上塔=高級9下（全力型為準，10級前以Zhang型為錨新手穩打）。
   獎勵跟下數走（2026-12-23 後續調整）：幣/材料掉落維持初級×1.4／中級×2.8／高級×4.1，
   但經驗/屬性/裝備/技能/行為成長拿掉階級疊乘——成長倍率正規化為初級×0.34／中級×0.68／高級×1
   （原階級值÷4.1，保留三級相對補償、不再與塔×1.8/世界線掉落三層疊乘衝爆節奏：
   全程掛機模擬月底由81級回落約59級），離線同步減半。週休二日與假日在線經驗×2（平常正常倍數）。 */
const BEHAVIOR_RATES=[.006,.005,.005,.003,.005,.001]; /* 每殺基礎行為成長：每100殺力量+0.6體質+0.5敏捷+0.5精神+0.3智力+0.5魅力+0.1 */
const BEHAVIOR_CAPS=[25,21,21,13,21,8]; /* 軟上限基準：越接近上限成長越慢（指數衰減），不線性爆炸 */
/* 行為成長軟上限掛等級（Zhang 收防爆點C）：每10級軟上限+15%（Lv1-10×1、11-20×1.15、21-30×1.30…91-100×2.35），
   59級後刷行為屬性仍有動力、六維不提早畢業；上限跳升當下行為值不跳，只讓後續成長衰減變緩。 */
function behaviorCapMul(lv){lv=lv==null?(S?S.lv:1):lv;return 1+.15*Math.floor(Math.max(0,lv-1)/10)}
function behaviorCap(i,lv){return BEHAVIOR_CAPS[i]*behaviorCapMul(lv)}
function behaviorNextCapLv(lv){lv=lv==null?(S?S.lv:1):lv;return Math.floor(Math.max(0,lv-1)/10)*10+11}
function effStat(i,st){st=st||S;return (st.stats[i]||0)+((st.behavior&&st.behavior[i])||0)}
function gainBehavior(killEquiv){if(!S||!(killEquiv>0))return;if(!Array.isArray(S.behavior))S.behavior=[0,0,0,0,0,0];
for(let i=0;i<6;i++){let cap=behaviorCap(i); /* 軟上限隨等級每10級+15% */S.behavior[i]=cap*Math.log(Math.exp(S.behavior[i]/cap)+BEHAVIOR_RATES[i]*killEquiv/cap)} /* 積分式軟上限，大額離線結算不跳級 */
recalcMaxHp(true)}
function maxHpFor(st){return Math.max(50,100+((st.lv||1)-1)*12+Math.round((effStat(1,st)-10)*4))} /* 體質：每點生命上限+4（10點為基準） */
function recalcMaxHp(healDiff){if(!S)return;let old=S.maxhp||100;S.maxhp=maxHpFor(S);
if(healDiff&&S.maxhp>old)S.hp=Math.min(S.maxhp,(S.hp||old)+(S.maxhp-old));S.hp=clamp(S.hp||S.maxhp,1,S.maxhp)}
function addFreePoint(i){if(!S||S.free<=0)return;S.stats[i]++;S.free--;recalcMaxHp(true);save()}
function elemSum(st){st=st||S;return Object.values(st.elem||{}).reduce((a,b)=>a+b,0)}
/* 屬性攻擊遞減：總和≤300全額×0.15（前期不砍），之後對數遞減封住無上限迴圈（1147→約152，舊172） */
function elemAtk(sum){sum=sum==null?elemSum():sum;return sum<=300?sum*.15:45+80*Math.log(1+(sum-300)/300)}
function atk(){let a=8+effStat(0)*1.2+equipBonus(S.equip.weapon,2)+equipBonus(S.equip.acc,.8)+elemAtk()+(S.graduated?0:6);
let bd=typeof activeBossDebuff==="function"?activeBossDebuff():null,md=typeof activeMonsterDebuff==="function"?activeMonsterDebuff():null;let fm=typeof featureAtkMul==="function"?featureAtkMul():1;return a*(1-Math.max(bd?bd.atkDown:0,md?md.atkDown:0))*fm} /* 力量每點攻擊+1.2；全怪物A案/王降攻擊取較強者、不疊乘，面板同步下降 */
function def(){let d=2+effStat(1)*.5+equipBonus(S.equip.armor,1.5)+equipBonus(S.equip.shield,1.2);
let bd=typeof activeBossDebuff==="function"?activeBossDebuff():null,md=typeof activeMonsterDebuff==="function"?activeMonsterDebuff():null;let fm=typeof featureDefMul==="function"?featureDefMul():1;return d*(1-Math.max(bd?bd.defDown:0,md?md.defDown:0))*fm} /* 體質每點防禦+0.5；全怪物A案降三防/王降防取較強者、不疊乘 */
/* 敏捷：閃避（10點基準，每點+0.4%，上限25%）＋連擊攻速（每點+0.8%機率多打一下60%傷害，上限40%） */
function dodgeChance(){return clamp((effStat(2)-10)*.004,0,.25)}
function extraStrikeChance(){return clamp((effStat(2)-10)*.008,0,.40)}
/* 精神：補血每點+1.5、護盾量每點+2、護盾上限每點+2、魔力每點+5、淨化成功率50%+每點1% */
function healAmount(){return Math.round(S.maxhp*.20+effStat(3)*1.5)}
function shieldAmount(){return Math.round(S.maxhp*.15+effStat(3)*2)}
function cleanseChance(){return clamp(.5+effStat(3)*.01,0,.95)}
function mpMax(){return Math.round(50+effStat(3)*5)}
/* 真護盾值（Zhang：護盾要真的）：上限隨生命上限/精神/盾牌強化成長，傷害先扣護盾再扣生命 */
function shieldMax(){return Math.round(S.maxhp*.25+effStat(3)*2+equipBonus(S.equip.shield,3))}
/* 智力：能量球魔法傷害每點+1%、技能學習速度每點+1% */
function magicMul(){return 1+effStat(4)*.01}
function learnMul(){return 1+effStat(4)*.01}
/* 魅力：商人買價每點(超過10)-0.3%（上限-15%）、賣價+一半、繁榮成長每點+0.5%、聲望獎勵每10點(超過10)+1 */
function charismaDisc(){return clamp((effStat(5)-10)*.003,0,.15)}
function prosperityMul(){return 1+effStat(5)*.005}
function repBonus(){return Math.floor(Math.max(0,effStat(5)-10)/10)}
/* 練功區三級：下數/獎勵倍率/物防魔防係數(×預期面板P=60+11×怪等級)/主屬性防禦/模擬總有效傷害率 */
const TIER={
field:{label:"初級練功區",hits:3,reward:1.4,physCoef:.066,magCoef:.030,elemDef:.15,eff:.830},
cave:{label:"中級練功區",hits:6,reward:2.8,physCoef:.121,magCoef:.050,elemDef:.25,eff:.701},
tower:{label:"高級練功區",hits:9,reward:4.1,physCoef:.176,magCoef:.070,elemDef:.40,eff:.573}};
function tierOf(type){return TIER[type]||TIER.field}
function currentTierType(){return S&&S.inWorld?"cave":(MAPS[S.map]||MAPS[0]).type} /* 預設世界以中級練功區計 */
function rewardTierMul(type){return tierOf(type||currentTierType()).reward} /* 幣/材料掉落倍率：跟下數走，維持原值 */
function growthTierMul(type){return tierOf(type||currentTierType()).reward/4.1} /* 成長倍率（經驗/屬性/裝備/技能/行為）：拿掉階級4.1疊乘，高級=1、初/中依比例 */
/* 週休二日與假日經驗加倍（Zhang 2026-12-23 拍板）：平常正常倍數，週六日與假日在線經驗×2，
   與商城經驗加倍相乘、假日撞週末不疊成×4；離線結算仍減半且不吃日曆加倍。
   假日表：固定日期國定假日＋2026/2027農曆節日（春節假期/端午/中秋），之後年份固定日期照算、農曆待更新。 */
const FIXED_HOLIDAYS={"01-01":"元旦","02-28":"和平紀念日","04-04":"兒童節","04-05":"清明節","05-01":"勞動節","09-28":"教師節","10-10":"國慶日","10-25":"光復節","12-25":"行憲紀念日"};
const LUNAR_HOLIDAYS={"2026-02-15":"春節假期","2026-02-16":"除夕","2026-02-17":"春節","2026-02-18":"春節假期","2026-02-19":"春節假期","2026-06-19":"端午節","2026-09-25":"中秋節","2027-02-04":"春節假期","2027-02-05":"除夕","2027-02-06":"春節","2027-02-07":"春節假期","2027-02-08":"春節假期","2027-06-09":"端午節","2027-09-15":"中秋節"};
function holidayName(now){now=now||new Date();let md=String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
let ymd=now.getFullYear()+"-"+md;return LUNAR_HOLIDAYS[ymd]||FIXED_HOLIDAYS[md]||""}
function calendarExpMul(now){now=now||new Date();return(now.getDay()===0||now.getDay()===6||holidayName(now))?2:1}
function calendarExpText(now){now=now||new Date();let h=holidayName(now);
return h?"🎉 "+h+"經驗×2":(now.getDay()===0||now.getDay()===6)?"🎉 週休二日經驗×2":""}
/* 動態追趕機制・世界等級（Zhang 拍板）：開服日2026-12-22起世界等級每日+1（30起、上限90），
   落後世界等級的玩家經驗加成：差距20級以上+100%、差距10級+50%、差距5級+25%（線性），
   晚加入也能追大部隊；已達/超過世界等級無加成，不獎勵領先者再拉開。純前端以開服日推算，
   後端接上後改由伺服器世界等級為準（後端監控管理員暫停，等Zhang註冊C雲）。 */
const WORLD_OPEN_AT=new Date(2026,11,22).getTime();
function worldAgeDays(now){return Math.max(0,Math.floor(((now?now.getTime():Date.now())-WORLD_OPEN_AT)/86400000))}
function worldLevel(now){return clamp(30+worldAgeDays(now),30,90)}
function catchUpMul(lv,now){lv=lv==null?(S?S.lv:1):lv;let gap=worldLevel(now)-lv;return gap<=0?1:1+clamp(gap/20,0,1)}
function catchUpText(){let m=catchUpMul();return "🌐 世界等級 Lv"+worldLevel()+"（開服第"+(worldAgeDays()+1)+"天）"+(m>1?" · 追趕經驗+"+Math.round((m-1)*100)+"%":" · 已跟上大部隊")}
/* 覺醒節點（Zhang 拍板，不叫轉職、守無職業）：50一覺/70二覺/90三覺，外觀光環逐階升級＋解鎖新大招；
   新招進自動輪替（取最高已解鎖且已勾選者）與技能選單/技能頁，勾選規則同其他技能。 */
const AWAKEN_NODES=[
{lv:50,name:"一覺·破界",skill:"破界斬",icon:"🌟",color:"#facc15",mul:2.60,mix:{phys:.35,mag:.20,elem:.45},desc:"50級覺醒：金色破界光環＋新招破界斬（傷害×2.60）"},
{lv:70,name:"二覺·共鳴",skill:"世界共鳴",icon:"💫",color:"#38bdf8",mul:3.10,mix:{phys:.25,mag:.30,elem:.45},desc:"70級覺醒：藍色世界共鳴光環＋新招世界共鳴（傷害×3.10）"},
{lv:90,name:"三覺·演化",skill:"演化終焉",icon:"🌌",color:"#e879f9",mul:3.70,mix:{phys:.20,mag:.30,elem:.50},desc:"90級覺醒：紫色演化光環＋新招演化終焉（傷害×3.70）"}];
function awakenNodeOf(skill){return AWAKEN_NODES.find(n=>n.skill===skill)||null}
function awakenStage(lv){lv=lv==null?(S?S.lv:1):lv;return AWAKEN_NODES.filter(n=>lv>=n.lv).length}
function awakenNodeText(){let st=awakenStage(),next=AWAKEN_NODES[st];return (st?"🌟 "+AWAKEN_NODES[st-1].name+"（外觀光環＋"+AWAKEN_NODES[st-1].skill+"）":"🌱 未覺醒（50級一覺）")+(next?" · 下一節點 Lv"+next.lv+" "+next.name+"「"+next.skill+"」":" · 三覺完成")}
function bestAwakenSkill(){let list=AWAKEN_NODES.filter(n=>S&&S.lv>=n.lv&&skillEnabled(n.skill));return list.length?list[list.length-1].skill:null}
/* 放置型D方案（Zhang 拍板，模擬：放置型一個月50級）：50級前離線全獲取比例1.0（與在線每殺相同）、
   離線經驗比例1.8（相對在線基礎每殺經驗）；50級後全部回0.5。逐分鐘以預估等級判定，跨50當下切回。 */
function offlineGainRatio(lv){return (lv==null?(S?S.lv:1):lv)<50?1.0:.5}
function offlineExpRatio(lv){return (lv==null?(S?S.lv:1):lv)<50?1.8:.5}
function offlineRatioText(){return S&&S.lv<50?"離線D方案：50級前全獲取×1.0、經驗×1.8（50級後回減半）":"離線所有獲取減半（已過50級）"}
/* 錨點面板（模擬表）：[等級,Zhang型,全力型]；10級前Zhang型錨、10級後全力型錨 */
const ANCHOR_PANEL=[[1,34,44],[5,58,80],[10,121,167],[15,173,238],[20,202,278],[24,218,301],[30,280,386],[40,374,516],[50,463,639]];
function anchorPanel(lv){lv=Math.max(1,lv||1);let idx=lv<10?1:2;
if(lv>=50)return ANCHOR_PANEL[8][2]+(lv-50)*12.3;
for(let i=0;i<ANCHOR_PANEL.length-1;i++){let a=ANCHOR_PANEL[i],b=ANCHOR_PANEL[i+1];
if(lv>=a[0]&&lv<=b[0])return a[idx]+(b[idx]-a[idx])*(lv-a[0])/(b[0]-a[0])}
return ANCHOR_PANEL[0][idx]}
/* 怪血=錨點面板×總有效傷害率×目標下數；精英×1.55、變異×1.18、物種體型/世界線/反演化再乘（spawn處） */
function monsterBaseHp(lv,type){let t=tierOf(type);return anchorPanel(lv)*t.eff*t.hits}
function monsterDefenses(lv,type){let t=tierOf(type),P=60+11*lv;return{physDef:t.physCoef*P,magDef:t.magCoef*P}}
function playerMainElem(){let best="fire",bv=-1;Object.entries(S.elem||{}).forEach(([k,v])=>{if(v>bv){bv=v;best=k}});return best}
/* 屬性防禦：打怪物主屬性吃全額防禦、副屬性+10%、其他屬性-10%（最低0） */
function elemDefRate(m,skillElem){let t=tierOf(m.tier||currentTierType()),main=skillElem||playerMainElem(); /* 屬性系技能以該系屬性判定：打主屬性全額防禦、副屬性+10%、其他-10%（弱點） */
return clamp(t.elemDef+(main===m.elem?0:main===m.sub?.10:-.10),0,.60)}
/* 破甲穿透（Zhang 收防爆點A，治60級後固定雙防破防門檻）：熔金烈焰（金火融合）+15%、
   武器+30解鎖突破詞綴+10%、+50再+15%，總上限40%；無視比例固定防禦——物防全額比例、魔防半額比例。
   裝備邊際遞減與屬性遞減封頂後，靠穿透而非堆面板過防禦牆。 */
function pierceParts(st){st=st||S;let fusion=((st.fusions||[]).includes("熔金烈焰"))?.15:0,w=(st.equip&&st.equip.weapon)||0,equip=(w>=30?.10:0)+(w>=50?.15:0);return{fusion,equip,total:clamp(fusion+equip,0,.40)}}
function pierceRate(st){return pierceParts(st).total}
function pierceText(){let p=pierceParts();return `🗡️破甲穿透 ${Math.round(p.total*100)}%（熔金烈焰${p.fusion?"+15%":"未融合"}、武器+30${S.equip.weapon>=30?"+10%":"未解鎖"}、+50${S.equip.weapon>=50?"+15%":"未解鎖"}；無視物防${Math.round(p.total*100)}%／魔防${Math.round(p.total*50)}%）`}
/* 中高階技能（Zhang 2026-12-23 拍板）：技能階級綁怪物等級——初階打1–15級怪學、中階16–30級、高階31–50級，
   學習進度門檻10/25/50（權重×成長倍率×智力學習速度，離線減半），中階須先學初階、高階須先學中階（進度可先累積）。
   傷害倍率初階×1.35／中階×1.70／高階×2.15，組成以屬性段為主（50/55/60%）；自動戰鬥輪替加入最佳屬性系技能，
   優先選目標弱點屬性（非主/副屬性，屬防-10%），同階比屬性累積。技能變強同步進戰力比（avgSkillMulFactor），
   遇強則強怪跟著變厚部分抵銷——打得較快但挑戰區間不破。 */
const SKILL_TIERS=[
{name:"初階",lvMin:1,lvMax:15,need:10,mul:1.35,mix:{phys:.25,mag:.25,elem:.50}},
{name:"中階",lvMin:16,lvMax:30,need:25,mul:1.70,mix:{phys:.20,mag:.25,elem:.55}},
{name:"高階",lvMin:31,lvMax:100,need:50,mul:2.15,mix:{phys:.15,mag:.25,elem:.60}}];
function skillTierOfMonsterLv(lv){return lv<=15?0:lv<=30?1:2}
function elemSkillName(elem,tierIdx){return ELEMS[elem]+"系"+SKILL_TIERS[tierIdx].name}
function parseElemSkill(skill){if(!skill||typeof skill!=="string")return null;
for(let tier=0;tier<3;tier++)for(let elem of Object.keys(ELEMS))if(skill===elemSkillName(elem,tier))return{elem,tier};
return null}
function skillLearnProgress(elem,tierIdx){if(!S)return 0;return tierIdx===0?((S.learn&&S.learn[elem])||0):((S.learnTier&&S.learnTier[elem+":"+tierIdx])||0)}
function gainSkillLearn(elem,tierIdx,gain,source){if(!S||!(gain>0))return null;
if(!S.learn)S.learn={};if(!S.learnTier)S.learnTier={};
if(tierIdx===0)S.learn[elem]=(S.learn[elem]||0)+gain;else S.learnTier[elem+":"+tierIdx]=(S.learnTier[elem+":"+tierIdx]||0)+gain;
let name=elemSkillName(elem,tierIdx),tier=SKILL_TIERS[tierIdx];
if(S.skills[name])return null;
if(tierIdx>0&&!S.skills[elemSkillName(elem,tierIdx-1)])return null; /* 進度先累積，學會前一階後下一次擊殺即解鎖 */
if(skillLearnProgress(elem,tierIdx)>=tier.need){S.skills[name]=1;
log((source||"打怪")+"學會技能："+name+"（打"+tier.lvMin+"–"+tier.lvMax+"級"+ELEMS[elem]+"屬性怪學習進度滿"+tier.need+"，傷害×"+tier.mul+"，屬性段"+Math.round(tier.mix.elem*100)+"%）");
celebrate("✨ 學會"+name+"！");return name}
return null}
function learnedElemSkills(){if(!S)return[];return Object.keys(S.skills||{}).map(k=>{let p=parseElemSkill(k);return p?{name:k,elem:p.elem,tier:p.tier}:null}).filter(Boolean)}
/* 技能勾選型（Zhang 2026-12-23 定案）：打勾才能釋放，沒打勾不能釋放——自動輪替、最佳屬性系、手動按鈕全算；預設全打勾，舊存檔相容 */
function skillEnabled(name){return !S||!S.skillOn||S.skillOn[name]!==false}
function setSkillOn(name,on){if(!S)return;if(!S.skillOn)S.skillOn={};S.skillOn[name]=!!on;if(typeof window!=="undefined")window._skillMenuFor=null;log((on?"☑ ":"☐ ")+name+(on?" 已打勾：可以釋放":" 取消勾選：不能釋放（自動輪替與手動都不放）"));save()}
function bestElemSkillFor(m){let list=learnedElemSkills().filter(s=>skillEnabled(s.name));if(!list.length)return null;
let weak=s=>!m?0:(s.elem===m.elem?2:s.elem===m.sub?1:0); /* 弱點屬性優先：屬防-10% */
list.sort((a,b)=>b.tier-a.tier||weak(a)-weak(b)||((S.elem[b.elem]||0)-(S.elem[a.elem]||0)));
return list[0]}
function rotationSkills(m){let base=["重擊","重矢","能量球","盾擊"].filter(skillEnabled),best=bestElemSkillFor(m),awk=bestAwakenSkill();let rot=base.concat(best?[best.name]:[]).concat(awk?[awk]:[]);return rot.length?rot:["普通攻擊"]} /* 全部沒打勾：只剩普通攻擊，技能一招不放 */
function skillMulOf(skill){let p=parseElemSkill(skill);if(p)return SKILL_TIERS[p.tier].mul;let an=awakenNodeOf(skill);if(an)return an.mul;return (SKILL_MIX[skill]||{mul:1}).mul}
function avgSkillMulFactor(){let rot=rotationSkills(null);if(rot.length<=4)return 1;
let avg=rot.reduce((a,sk)=>a+skillMulOf(sk),0)/rot.length;return avg/.95} /* 基礎四招平均倍率0.95為基準 */
/* 一下傷害：物理/魔法/屬性三段組成依技能不同，物防魔防固定值扣段（先扣破甲穿透）、屬性防禦扣屬性段、反演化減傷扣總額 */
const SKILL_MIX={"普通攻擊":{phys:.55,mag:.25,elem:.20,mul:.85},"重擊":{phys:.70,mag:.10,elem:.20,mul:1.05},"重矢":{phys:.60,mag:.20,elem:.20,mul:1.05},"能量球":{phys:.10,mag:.70,elem:.20,mul:1.0},"盾擊":{phys:.60,mag:.20,elem:.20,mul:.70}};
function damagePartsVsMonster(m,skill,roll){let es=parseElemSkill(skill);
let an=awakenNodeOf(skill);let mix=es?SKILL_TIERS[es.tier].mix:an?an.mix:(SKILL_MIX[skill]||{phys:.55,mag:.25,elem:.20,mul:1}),a=atk();
let mul=(es?SKILL_TIERS[es.tier].mul:an?an.mul:mix.mul)*(skill==="能量球"?magicMul():skill==="重矢"?1+Math.max(0,effStat(2)-10)*.005:1);
let k=mul*(roll==null?1.025:roll)*(1-(m.defRed||0));
let bd=typeof activeBossDebuff==="function"?activeBossDebuff():null,md=typeof activeMonsterDebuff==="function"?activeMonsterDebuff():null,elemDown=Math.max(bd?bd.elemDown:0,md?md.elemDown:0);
let pierce=pierceRate();let phys=Math.max(1,a*mix.phys-(m.physDef||0)*(1-pierce))*k,mag=Math.max(1,a*mix.mag-(m.magDef||0)*(1-pierce/2))*k,el=Math.max(0,a*mix.elem*(1-elemDefRate(m,es?es.elem:null))*(1-elemDown))*k; /* 全怪物A案/王降屬性傷害取較強者：屬性段再扣（降攻擊已含在atk()） */
return{phys,mag,elem:el,total:Math.max(1,phys+mag+el)}}
function damageVsMonster(m,skill,roll){return damagePartsVsMonster(m,skill,roll).total}
function expectedPlayerDamage(m){let rot=rotationSkills(m);let avg=rot.reduce((a,sk)=>a+damageVsMonster(m,sk,1.025),0)/Math.max(1,rot.length);return avg*(1+extraStrikeChance()*.6)} /* 含技能輪替與連擊期望值，給怪物血量下限用 */
/* 爆擊（Zhang 2026-12-23 拍板）：全怪通用、浮動區間（無法判定用浮動，判定標準標明）——
   一般怪爆擊率5%（精英+3%、變異+2%，上限10%），每隻怪出生時爆擊倍率×1.5–2.2浮動、傷害再乘0.85–1.15浮動，
   所以爆擊傷害不固定，可能大於固定補血量（補血能判定用固定區間）；護盾先擋一層。
   王滿血不爆擊、血條過半（≤50%）才隨機爆擊：日王8%／週王10%／月王12%／年王15%，倍率×1.6–2.3浮動。
   王血過半回血後若回到半血以上，爆擊暫停、再被打過半才恢復——垂死反撲，不是全程碾壓。 */
function monsterCritRate(m){if(!m)return 0;
if(m.isBoss){if(m.hp>m.max*.5)return 0;return{day:.08,week:.10,month:.12,year:.15}[m.bossTier]||.08}
return clamp(.05+(m.elite?.03:0)+(m.mutant?.02:0)+(m.rank==="bigBoss"?.04:m.rank==="miniBoss"?.025:0),0,.14)}
function rollMonsterCrit(m){let rate=monsterCritRate(m);
return rate>0&&Math.random()<rate?{crit:true,rate,mul:m.critMul||rnd(1.5,2.2)}:{crit:false,rate,mul:1}}
function monsterCritText(m){if(!m)return"";
if(m.isBoss){let r={day:.08,week:.10,month:.12,year:.15}[m.bossTier]||.08;
return "💥血過半爆擊"+Math.round(r*100)+"%×"+(m.critMul||1.9).toFixed(1)+(m.hp>m.max*.5?"（未過半不爆）":"（已過半，會爆！）")}
return "💥爆擊"+Math.round(monsterCritRate(m)*100)+"%×"+(m.critMul||1.85).toFixed(1)}
/* 傷害跳字拆三段（Zhang 追加同意）：物理白／魔法紫／屬性橘，上下錯開不疊字 */
function addDamageFloats(m,parts,prefix){prefix=prefix||"";
addFloat(m.x,m.y-.8,prefix+"⚔️物理-"+Math.round(parts.phys),"#ffffff");
addFloat(m.x,m.y-1.25,prefix+"🔮魔法-"+Math.round(parts.mag),"#c4b5fd");
addFloat(m.x,m.y-1.7,prefix+"🌈屬性-"+Math.round(parts.elem),"#fdba74")}
/* ===== 遇強則強、遇弱則弱全部適用（Zhang 2026-12-23 拍板）：大小怪物與大小王 =====
   挑戰區間（Challenge Window）：怪物依玩家戰力即時縮放，但彈性係數<1——
   強玩家怪變強、仍打得比別人快（不秒殺）；弱玩家怪變弱、仍打得贏（不打不贏）。
   戰力比=面板攻擊÷同等級Zhang型錨點面板（24級錨218，Zhang實測型比值≈1，維持初級4下/中級8下/高級12下量級）；
   血量縮放=比值^0.68（夾0.32~3.0），傷害縮放=比值^0.45（夾0.55~1.7），防禦縮放=血量縮放^0.5。
   以玩家等級為基準而非怪物等級：越級打高段圖怪血仍高，縮放不開越級刷怪後門；低段圖碾壓由狩獵壓制/權重衰減管。 */
function zhangAnchorPanel(lv){lv=Math.max(1,lv||1);
if(lv>=50)return ANCHOR_PANEL[8][1]+(lv-50)*8.9;
for(let i=0;i<ANCHOR_PANEL.length-1;i++){let a=ANCHOR_PANEL[i],b=ANCHOR_PANEL[i+1];
if(lv>=a[0]&&lv<=b[0])return a[1]+(b[1]-a[1])*(lv-a[0])/(b[0]-a[0])}
return ANCHOR_PANEL[0][1]}
function playerPowerRatio(){return clamp(atk()*Math.pow(avgSkillMulFactor(),.35)/Math.max(1,zhangAnchorPanel(S?S.lv:1)),.05,20)} /* 技能倍率部分進戰力比（0.35次方）：怪同步變厚抵銷一部分，學中/高階仍打得較快、不秒殺 */
function autoScale(){return clamp(Math.pow(playerPowerRatio(),.68),.32,3)}
function autoScaleDmg(){return clamp(Math.pow(playerPowerRatio(),.45),.55,1.7)}
function autoScaleDef(){return clamp(Math.sqrt(autoScale()),.7,1.6)}
function autoScaleText(sc){sc=sc==null?autoScale():sc;
return sc>1.08?"⚖️ 遇強則強 怪×"+sc.toFixed(2):sc<.92?"⚖️ 遇弱則弱 怪×"+sc.toFixed(2):"⚖️ 挑戰區間 怪×"+sc.toFixed(2)}
/* 隨機反制適應（Zhang 2026-12-24 現在實裝）：遇強則強不只看攻擊，
   同時看防禦、生命+護盾、精神、敏捷的整體強弱；每隻怪出生時依玩家突出面
   隨機抽一種主要反制型，總強度有上限、不是全部一起變強。弱玩家強度趨近0，
   還可能抽到遲緩型。基準能判定用固定公式，抽到哪一型無法判定用浮動。 */
function adaptationProfile(){let lv=S?S.lv:1,off=playerPowerRatio();
let defR=def()/Math.max(1,35+lv*1.1),poolR=(S.maxhp+shieldMax())/Math.max(1,300+lv*14);
let spiritR=effStat(3)/Math.max(1,10+lv*.35),agiR=effStat(2)/Math.max(1,20+lv*.5);
let shieldR=shieldMax()/Math.max(1,S.maxhp*.35);
let survival=Math.pow(Math.max(.05,defR),.35)*Math.pow(Math.max(.05,poolR),.3)*Math.pow(Math.max(.05,spiritR),.2)*Math.pow(Math.max(.05,agiR),.15);
let overall=Math.pow(Math.max(.05,off),.55)*Math.pow(Math.max(.05,survival),.45);
let intensity=clamp((overall-.85)/1.1,0,1);
return{off,defR,poolR,spiritR,agiR,shieldR,survival,overall,intensity}}
const ADAPT_TYPES={none:{label:"未適應"},thick:{label:"厚血型"},guard:{label:"高防型"},striker:{label:"高傷型"},breaker:{label:"破盾型"},suppressor:{label:"降攻型"},purify:{label:"抗淨化型"},accurate:{label:"高命中型"},slow:{label:"遲緩型"}};
function rollMonsterAdaptation(elite,mutant){let p=adaptationProfile();
let ex=x=>Math.max(0,x-1);
let weights=[["none",(p.overall>=1.1||elite||mutant)?0:.55],["thick",.7+ex(p.off)*1.6],["guard",.7+ex(p.off)*1.8],["striker",.7+ex(p.defR)*2.2],["breaker",.7+ex(p.poolR)*2.4+ex(p.shieldR)*1.8],["suppressor",.7+ex(p.off)*1.7],["purify",.6+ex(p.spiritR)*2.4],["accurate",.6+ex(p.agiR)*2.2]];
if(p.overall<.9)weights.push(["slow",2.2+(.9-p.overall)*4]);
let total=weights.reduce((a,w)=>a+w[1],0),roll=Math.random()*total,key="none";
for(let w of weights){roll-=w[1];if(roll<=0){key=w[0];break}}
let power=key==="none"?0:clamp((p.intensity<=0?.12:.25+.75*p.intensity)*((elite||mutant)?1.15:1),0,1.15); /* 弱玩家反制只剩12%象徵強度，遲緩型才是主要適應 */
if(key==="slow")power=clamp((.9-p.overall)*1.4,.25,1);
return{key,label:ADAPT_TYPES[key].label,power:+power.toFixed(3),overall:+p.overall.toFixed(3),intensity:+p.intensity.toFixed(3)}}
function adaptationText(m){let a=m&&m.adapt;return a&&a.key!=="none"?"🧬適應·"+a.label+"（強度"+Math.round(a.power*100)+"%）":""}
/* 世界線慣性（Zhang：一個下午跑過重生/混沌/光太快）：
   腐敗/繁榮只決定「候選線」，候選須持續累積 8 小時遊戲時間（在線+離線）才正式切線；
   中途回到原線或改向其他線，累積歸零。一個人練功一天通常 0–1 次切線。 */
const WL_INERTIA_MIN=480;
function rawWorldline(st){st=st||S;if(st.corruption>=85)return"裂隙";if(st.corruption>=65)return"災厄";if(st.corruption>=45)return"混沌";if(st.prosperity<20)return"廢墟";if(st.corruption<=15&&st.prosperity>=55)return"光";return"重生"}
function worldline(){return S.wlLine||rawWorldline()}
/* 世界線對怪物的實際加成（Zhang 質疑查證：舊版只有腐敗微量加血/傷，六線本身無差別，玩家看不見）。
   每線固定表：怪物血量/傷害/精英比例/變異率(debuff)/掉落倍率全不同，強線獎勵同步提高；
   標籤、生態報告、狀態晶片都顯示同一份數字，說多少就是多少。 */
const WL_EFFECTS={
"光":{icon:"☀️",hp:.92,dmg:.90,elite:.12,mutant:.05,drop:1.15,desc:"淨化壓制：怪血-8% 傷-10%，掉落+15%"},
"重生":{icon:"🌱",hp:1,dmg:1,elite:.16,mutant:.12,drop:1.05,desc:"重建平衡：怪強度基準，掉落+5%"},
"廢墟":{icon:"🏚️",hp:1.05,dmg:1.08,elite:.14,mutant:.10,drop:1.20,desc:"遺物生態：怪血+5% 傷+8%，遺物掉落+20%"},
"混沌":{icon:"🌀",hp:1.10,dmg:1.12,elite:.20,mutant:.30,drop:1.25,desc:"隨機變異：怪血+10% 傷+12% 精英20% 變異30%，掉落+25%"},
"災厄":{icon:"🔥",hp:1.25,dmg:1.30,elite:.24,mutant:.35,drop:1.45,desc:"災厄強化：怪血+25% 傷+30% 精英24% 變異35%，掉落+45%"},
"裂隙":{icon:"🌌",hp:1.45,dmg:1.50,elite:.30,mutant:.50,drop:1.80,desc:"裂隙侵蝕：怪血+45% 傷+50% 精英30% 變異50%，掉落+80%"}};
function wlEffect(line){return WL_EFFECTS[line||worldline()]||WL_EFFECTS["重生"]}
function wlEffectText(line){let e=wlEffect(line);return e.icon+(line||worldline())+"之線生態："+e.desc}
/* 六世界線加成表（Zhang 2026-12-23 追加：各世界線加成等效果要列出來）：
   村莊頁與世界頁都顯示同一張表，數字直接讀 WL_EFFECTS（與實際刷怪/掉落同一份），
   目前所在線高亮、演化候選線標記；切線條件與8小時慣性一併列出。 */
const WL_CONDITIONS={"光":"腐敗≤15 且繁榮≥55","重生":"其他情況（基準線）","廢墟":"繁榮<20（腐敗<45）","混沌":"腐敗≥45","災厄":"腐敗≥65","裂隙":"腐敗≥85"};
/* 環境視覺演化/腐敗（Zhang 貼的 GPT 討論：讓玩家感覺到、不用數字）：
   繁榮-腐敗合成「環境氣氛」五階，符號呈現（🌸盛放/🌿生機/🍃平穩/🍂枯萎/🥀腐敗），
   render.js 依此改光影色彩、霧氣、花草枯樹、水塘清濁、村莊垃圾/燈火、NPC 表情；
   氣氛換階時日誌寫世界動態（村民抱怨水質、河邊魚少…），數字表仍保留給查加成。 */
function envMood(st){st=st||S;let cor=st?st.corruption:25,pros=st?st.prosperity:35,score=pros-cor;
 let tier=score>=40?4:score>=15?3:score>=-15?2:score>=-40?1:0;
 let M=[{icon:"🥀",label:"腐敗籠罩",desc:"霧氣瀰漫、天空灰暗泛紅，樹木枯萎、河水變髒，村民表情凝重，街上垃圾堆積"},
 {icon:"🍂",label:"枯萎蔓延",desc:"花草稀疏、枯藤盤繞，水塘開始混濁，NPC 話變少了"},
 {icon:"🍃",label:"平穩",desc:"森林與村落維持平衡，河水清澈，市集照常"},
 {icon:"🌿",label:"生機盎然",desc:"森林茂盛、野花遍野，房屋修繕、街道整潔，NPC 開朗友善"},
 {icon:"🌸",label:"盛放繁榮",desc:"陽光明亮色彩飽滿，豐收氣息，燈火通明、慶典將至"}][tier];
 return Object.assign({tier,score,cor,pros},M)}
function envMoodText(){let e=envMood();return e.icon+" 環境氣氛："+e.label+"——"+e.desc}
/* 六世界線表橫向捲動修復（Zhang 回報拉不到最後）：battleTick 每0.9秒 render 重建村莊/世界頁，
   表格 DOM 一換 scrollLeft 就歸零。保留各頁捲動位置，手指操作/慣性捲動期間暫停重建這兩頁。 */
let wlTableScrollPos={},wlTablePointerDown=false,wlTableScrollUntil=0,wlTableRestoreUntil=0;
function wlTableKey(el){let pg=el&&el.closest?el.closest(".page"):null;return pg?pg.id:"wlTable"}
function wlTableOnScroll(el){wlTableScrollPos[wlTableKey(el)]=el.scrollLeft;if(Date.now()>=wlTableRestoreUntil)wlTableScrollUntil=Date.now()+1400}
function wlTableOnPointer(el){wlTablePointerDown=true;wlTableScrollPos[wlTableKey(el)]=el.scrollLeft}
function wlTableBusy(){return wlTablePointerDown||Date.now()<wlTableScrollUntil}
function wlTableCapture(){document.querySelectorAll(".wlTableWrap").forEach(el=>{wlTableScrollPos[wlTableKey(el)]=el.scrollLeft})}
function wlTableRestore(){wlTableRestoreUntil=Date.now()+120;document.querySelectorAll(".wlTableWrap").forEach(el=>{let x=wlTableScrollPos[wlTableKey(el)]||0;if(x&&el.scrollLeft!==x)el.scrollLeft=x})}
if(typeof addEventListener==="function"){let wlEnd=()=>{if(wlTablePointerDown){wlTablePointerDown=false;wlTableScrollUntil=Date.now()+1400}};addEventListener("pointerup",wlEnd);addEventListener("pointercancel",wlEnd)}
function wlTableHtml(){let cur=S?worldline():"重生",cand=S?S.wlCandidate:"";
let rows=Object.entries(WL_EFFECTS).map(([name,e])=>`<tr class="${name===cur?"wlCur":""}"><td><b>${e.icon} ${name}之線</b>${name===cur?" 📍目前":name===cand?" ⏳演化中":""}</td><td>×${e.hp.toFixed(2)}</td><td>×${e.dmg.toFixed(2)}</td><td>${Math.round(e.elite*100)}%</td><td>${Math.round(e.mutant*100)}%</td><td>×${e.drop.toFixed(2)}</td><td>${WL_CONDITIONS[name]}</td><td>${e.desc}</td></tr>`).join("");
return `<div class="small">${envMoodText()}（感覺先行，數字查表）</div><h4>🌍 六世界線加成表（目前：${cur}之線，腐敗 ${S?S.corruption.toFixed(0):0}／繁榮 ${S?S.prosperity.toFixed(0):0}${cand?`，正往${cand}之線演化 ${(S.wlCandidateMin/60).toFixed(1)}/8 小時`:""}）</h4><div class="small">↔️ 左右滑動看完整加成表（可拉到最後「效果」欄）</div><div class="wlTableWrap" style="overflow-x:auto;overflow-y:hidden;max-width:100%;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;overscroll-behavior-x:contain" onscroll="wlTableOnScroll(this)" onpointerdown="wlTableOnPointer(this)"><table class="wlTable" style="width:max-content;min-width:780px;max-width:none"><thead><tr><th>世界線</th><th>怪血</th><th>怪傷</th><th>精英率</th><th>變異率</th><th>掉落</th><th>切線條件</th><th>效果</th></tr></thead><tbody>${rows}</tbody></table></div><div class="small">強線怪更強、掉落同步提高（經驗/幣/材料都吃掉落倍率）；候選線須持續累積 8 小時遊戲時間才正式切線，世界有慣性，不會一個下午跑完三條線。</div>`}
/* 加成表常駐渲染（Zhang 回報拉不到最後會彈回最前）：表格放村莊/世界頁的常駐容器，
   內容簽章沒變就完全不碰 DOM——battleTick 每0.9秒 render 也不重建，
   手指橫捲/慣性捲動不被打斷、不彈回。簽章變了且不在操作中才重建並還原捲動位置。 */
let wlTableSig={};
function wlTableSignature(){return [S?worldline():"",S?S.wlCandidate:"",S?Math.round(S.corruption):0,S?Math.round(S.prosperity):0,envMood().tier].join("|")}
function renderWlTables(){if(typeof document==="undefined"||!S)return;let sig=wlTableSignature();
[["villageWl","page-village"],["worldWl","page-world"]].forEach(([id,key])=>{let el=document.getElementById(id);if(!el)return;
if(wlTableSig[key]===sig&&el.querySelector(".wlTableWrap"))return; /* 內容沒變：DOM 不動，捲動位置原生保留 */
if(wlTableBusy()&&el.querySelector(".wlTableWrap"))return; /* 操作/慣性捲動中：延後重建 */
let wrap=el.querySelector(".wlTableWrap");if(wrap)wlTableScrollPos[key]=wrap.scrollLeft;
el.innerHTML=wlTableHtml();wlTableSig[key]=sig;
let x=wlTableScrollPos[key]||0,nw=el.querySelector(".wlTableWrap");
if(nw&&x){nw.scrollLeft=x;if(typeof requestAnimationFrame==="function")requestAnimationFrame(()=>{if(nw.isConnected)nw.scrollLeft=x})}})}
function updateWorldline(minutes){if(!S)return;let _em=envMood();if(S.envTier!==undefined&&S.envTier!==_em.tier){log(_em.icon+" 世界動態：環境氣氛變為「"+_em.label+"」——"+_em.desc);if(_em.tier<S.envTier)log("村民抱怨水質變差，河邊的魚也少了……");else log("村民說最近風裡有花香，市集也熱鬧起來。")}S.envTier=_em.tier;
if(!S.wlLine)S.wlLine=rawWorldline();let raw=rawWorldline();
if(raw===S.wlLine){S.wlCandidate="";S.wlCandidateMin=0;return}
if(S.wlCandidate!==raw){S.wlCandidate=raw;S.wlCandidateMin=0;return}
S.wlCandidateMin+=Math.max(0,minutes||0);
if(S.wlCandidateMin>=WL_INERTIA_MIN){let from=S.wlLine;S.wlLine=raw;S.wlCandidate="";S.wlCandidateMin=0;
S.chronicle.push(new Date().toDateString()+" 世界線 "+from+"→"+raw);log("🌍 世界線演化完成："+from+"之線 → "+raw+"之線（候選持續 8 小時才切線，世界有慣性）")}}
