/* 地圖、戰鬥、日王、離線、村莊、交易所與傳送門 */
function openWorldMap(){if(!S)return;renderWorldMap();$("worldMap").classList.remove("hidden");beep(620,.07,"triangle",.03)}
function closeWorldMap(){$("worldMap").classList.add("hidden")}
function renderWorldMap(){let c=$("wmCanvas");c.querySelectorAll(".wmRow").forEach(e=>e.remove());
{let vrow=document.createElement("div");vrow.className="wmRow";
let vband=document.createElement("div");vband.className="wmBand";vband.textContent="主世界";vrow.appendChild(vband);
let vbtn=document.createElement("button");let inVillage=currentPlace()==="village";
vbtn.className="wmNode field"+(inVillage?" current":"");
vbtn.innerHTML=`🏠 諸天中樞村莊<small>房屋 · 村民 · 廣場 · 傳送門${inVillage?"<br>📍 目前地點":"<br>回村休息／用傳送門去預設世界"}</small>`;
vbtn.title="回諸天中樞村莊";vbtn.onclick=()=>{closeWorldMap();goVillage()};vrow.appendChild(vbtn);c.appendChild(vrow)}
/* 基本屬性預設世界（金木水火土日月黑闇暗光＋星砂）：點選直接傳送，聲望各世界獨立 */
for(let wi=0;wi<PRESET_WORLDS.length;wi+=4){let wrow=document.createElement("div");wrow.className="wmRow";wrow.style.gridTemplateColumns="56px repeat(4,minmax(0,1fr))";
let wband=document.createElement("div");wband.className="wmBand";wband.textContent=wi===0?"基本屬性世界":"預設世界";wrow.appendChild(wband);
PRESET_WORLDS.slice(wi,wi+4).forEach(w=>{let wbtn=document.createElement("button");let cur=S.inWorld&&S.worldId===w.id;
wbtn.className="wmNode cave"+(cur?" current":"");
wbtn.innerHTML=`${w.icon} ${w.name}<small>${ELEMS[w.elem]}屬性 · 聲望 ${worldRepOf(w.id)}${cur?"<br>📍 目前世界":"<br>特產："+w.special.replace("諸天特產·","")}</small>`;
wbtn.title="傳送前往"+w.name;wbtn.onclick=()=>{closeWorldMap();enterWorld(w.id)};wrow.appendChild(wbtn)});c.appendChild(wrow)}
MAP_BANDS.forEach((b,bi)=>{let lo=MAPS[bi*3].lvMin,hi=MAPS[bi*3].lvMax,row=document.createElement("div");row.className="wmRow";
let band=document.createElement("div");band.className="wmBand";band.textContent=lo+"–"+hi+"級";row.appendChild(band);
["field","cave","tower"].forEach((type,ti)=>{let m=MAPS[bi*3+ti],locked=S.lv<m.lvMin,btn=document.createElement("button");
btn.className="wmNode "+type+((currentPlace()==="training"&&S.map===m.id)?" current":"")+(locked?" locked":"");
btn.innerHTML=`${locked?"🔒":MAP_TYPE[type].icon} ${m.name}<small>${MAP_TYPE[type].label} · ${tierOf(type).label}（全力型約${tierOf(type).hits}下） · ${ELEMS[m.elem]}屬性<br>傷${Math.round(m.dmgMul*100)}% · 掉${Math.round(m.rewardMul*tierOf(type).reward*100)}% · 成長${Math.round(m.rewardMul*growthTierMul(type)*100)}%${locked?"<br>🔒 Lv"+m.lvMin+" 解鎖":((currentPlace()==="training"&&S.map===m.id)?"<br>📍 目前地點":"")}</small>`;
btn.title=locked?("需要 Lv"+m.lvMin+" 解鎖"):("前往"+m.name);btn.onclick=()=>{if(locked){toast("🔒 需要 Lv"+m.lvMin+" 才能前往"+m.name);beep(180,.12,"square",.04);return}closeWorldMap();setMap(m.id)};row.appendChild(btn)});c.appendChild(row)})}
function setMap(i){if(!S||!MAPS[i])return;abandonBossIfAny("換地圖");if(S.lv<MAPS[i].lvMin){toast("🔒 需要 Lv"+MAPS[i].lvMin+" 才能前往"+MAPS[i].name);return}let wasPlace=currentPlace();S.inWorld=false;S.atVillage=false;S.map=i;S.mapElem=MAPS[i].elem;if(wasPlace==="world")log("🌀 已離開"+curWorld().name+"，前往練功地圖");else if(wasPlace==="village")log("🏠 離開諸天中樞村莊，前往練功地圖");monsters=[];dying=[];log("前往"+MAPS[i].name+"（"+MAPS[i].lvMin+"–"+MAPS[i].lvMax+"級"+MAP_TYPE[MAPS[i].type].label+"·"+tierOf(MAPS[i].type).label+"，主屬性 "+ELEMS[S.mapElem]+"，傷"+Math.round(MAPS[i].dmgMul*100)+"%、掉"+Math.round(MAPS[i].rewardMul*tierOf(MAPS[i].type).reward*100)+"%、成長"+Math.round(MAPS[i].rewardMul*growthTierMul(MAPS[i].type)*100)+"%"+"，全力型約"+tierOf(MAPS[i].type).hits+"下）");monsters=[];spawn();save()}
/* 預設世界怪池對應屬性（Zhang 拍板基本屬性世界都預設）：星砂保留光/混沌池；
   基本屬性世界以該屬性主屬性怪為主（加倍權重）、副屬性為該屬性的怪混入。
   居民委託擊殺屬性只出世界主屬性（星砂出池內屬性），保證委託打得到、解得完。 */
function worldPool(){let w=curWorld();
if(w.id==="star")return MONSTERS.filter(m=>["星砂小精靈","裂隙跳跳獸","混沌幼龍","星塔龍裔","諸天守門龍","虛空凝視者","奧術守衛","光羽天馬影","晨光史萊姆","聖光騎士影"].includes(m.name)||m.elem==="light"||m.elem==="chaos");
let main=MONSTERS.filter(m=>m.elem===w.elem),sub=MONSTERS.filter(m=>m.elem!==w.elem&&m.sub===w.elem);
return[...main,...main,...sub]}
function worldQuestElems(){let w=curWorld();return w.id==="star"?[...new Set(worldPool().map(m=>m.elem))]:[w.elem]}
function spawn(){let mp=MAPS[S.map]||MAPS[0];let pool;
if(currentPlace()==="village"){monsters=[];shadows=[{x:-4.7,y:2.6,name:"村民·阿婆",style:0},{x:4.5,y:1.4,name:"影子隊友·小滿",style:1},{x:2.8,y:3.9,name:"影子商人·阿衡",style:2},{x:-1.6,y:3.2,name:"村民·阿木",style:1},{x:1.8,y:-2.6,name:"村莊守衛",style:2},{x:-3.4,y:-.6,name:"影子旅人",style:0}];return}
if(S.inWorld){pool=worldPool()}else{
pool=MONSTERS.filter(m=>(m.minLv||1)<=mp.lvMax&&(m.habitat===mp.type||m.habitat==="all")&&(m.elem===mp.elem||m.sub===mp.elem||Math.random()<.35));
if(pool.length<5)pool=MONSTERS.filter(m=>(m.minLv||1)<=mp.lvMax&&(m.habitat===mp.type||m.habitat==="all"))}
let slots=[[-3.6,-1.8],[-1.2,-3.1],[1.5,-2.4],[3.8,-.8],[-2.4,1.2],[.6,.4],[3.2,2.2],[-4.2,3.4]];
/* 進行中的擊殺委託保底：場上至少 2 隻委託屬性怪，委託一定打得到、解得完 */
let questElem=(S.inWorld&&S.repQuest&&S.repQuest.active&&S.repQuest.active.type==="kill")?S.repQuest.active.elem:null;
let questPool=questElem?pool.filter(m=>m.elem===questElem):[];
let wle=wlEffect(),wlName=worldline();
/* 小王／大王獨立生態＋行為反演化（Zhang 2026-12-24 實裝）：世界線越危險、腐敗與反演化壓力越高，
   小王大王與分裂/衝鋒/遠程行為越常出現；場上同時最多一隻小王、一隻大王。 */
function rollEcologyRank(){let danger=clamp((wle.elite-.12)*2+(S.corruption||0)/250+evoPressure()*.35,0,.16);
 if(!monsters.some(m=>m.rank==="bigBoss")&&Math.random()<.004+danger*.06)return"bigBoss";
 if(!monsters.some(m=>m.rank==="miniBoss")&&Math.random()<.020+danger*.28)return"miniBoss";return"normal"}
function rollBehavior(adapt,rank){let p=evoPressure(),w=[["normal",58],["split",11+p*14+(adapt.key==="thick"||adapt.key==="guard"?8:0)],["charge",13+p*12+(adapt.key==="striker"||adapt.key==="accurate"?8:0)],["ranged",13+p*12+(adapt.key==="suppressor"||adapt.key==="purify"?8:0)]];
 if(rank!=="normal")w[0][1]=18;let total=w.reduce((a,x)=>a+x[1],0),r=Math.random()*total;
 for(let x of w){r-=x[1];if(r<=0)return x[0]}return"normal"}
while(monsters.length<6){let sp=(questPool.length&&monsters.filter(m=>m.elem===questElem).length<2)?questPool[ri(0,questPool.length-1)]:pool[ri(0,pool.length-1)],slot=slots[(monsters.length+ri(0,2))%slots.length],lv=clamp(mp.lvMin+ri(0,Math.max(1,mp.lvMax-mp.lvMin-1)),mp.lvMin,mp.lvMax),elite=Math.random()<wle.elite,mutant=Math.random()<wle.mutant,rank=rollEcologyRank(),rankHp=rank==="bigBoss"?6.5:rank==="miniBoss"?3.2:1,rankDmg=rank==="bigBoss"?1.65:rank==="miniBoss"?1.35:1,rankDef=rank==="bigBoss"?1.45:rank==="miniBoss"?1.25:1;if(rank!=="normal")elite=true;
let tierType=S.inWorld?"cave":mp.type,combatLv=lv+3,defs=monsterDefenses(combatLv,tierType),adapt=rollMonsterAdaptation(elite,mutant),behavior=rollBehavior(adapt,rank); /* 表定lv不變，戰鬥能力以lv+3計算 */
/* 遇強則強遇弱則弱（全部適用）：小怪/精英/變異依玩家戰力即時縮放血量/防禦/傷害 */
let sc=autoScale(),scDmg=autoScaleDmg(),scDef=autoScaleDef();
defs={physDef:defs.physDef*rankDef*scDef*(adapt.key==="guard"?1+.35*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1),magDef:defs.magDef*rankDef*scDef*(adapt.key==="guard"?1+.35*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1)};
/* A案怪血：錨點面板×有效傷害率×3/6/9下，精英×1.55變異×1.18，世界線與反演化變厚再乘，再乘遇強則強縮放 */
let max=Math.round(monsterBaseHp(combatLv,tierType)*wle.hp*rankHp*(elite&&rank==="normal"?1.55:1)*(mutant?1.18:1)*sp.scale*evoHpMul()*sc*(adapt.key==="thick"?1+.22*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1));
/* 預期下數下限（Zhang 2026-12-24 實測三千血怪三下打死）：怪血至少撐住初3/中6/高9下期望傷害，
   精英/小王/大王再乘階級倍率；破玩家防禦增幅不影響玩家傷害，問題在技能+連擊未完全進血量縮放。 */
let _hypo={tier:tierType,elem:sp.elem,sub:sp.sub,physDef:defs.physDef,magDef:defs.magDef,defRed:clamp(evoDefRed()+(adapt.key==="guard"?.06*adapt.power:0),0,.35)};
let _floor=Math.round(expectedPlayerDamage(_hypo)*tierOf(tierType).hits*rankHp*(elite&&rank==="normal"?1.55:1)*(mutant?1.18:1));
if(adapt.key!=="slow")max=Math.max(max,_floor);
monsters.push({x:slot[0]+rnd(-.55,.55),y:slot[1]+rnd(-.45,.45),tx:slot[0]+rnd(-1.1,1.1),ty:slot[1]+rnd(-.9,.9),hp:max,max,elem:sp.elem,sub:sp.sub,lv,combatLv,tier:tierType,physDef:defs.physDef,magDef:defs.magDef,name:(rank==="bigBoss"?"大王·":rank==="miniBoss"?"小王·":"")+(mutant?"變異·":"")+(S.inWorld&&!sp.name.startsWith("星砂")?curWorld().prefix+"·":"")+sp.name,shape:sp.shape,asset:sp.asset,color:sp.color,belly:sp.belly,scale:sp.scale*rnd(.9,1.12)*(mutant?1.08:1)*(rank==="bigBoss"?1.45:rank==="miniBoss"?1.25:1),elite,mutant,rank,behavior,shieldVal:0,actionCd:ri(4,10),buffCd:ri(8,16),splitDone:false,wl:wlName,defRed:clamp(evoDefRed()+(adapt.key==="guard"?.06*adapt.power:0),0,.35),evoP:evoPressure(),debuff:true,healed:false,adapt,critMul:rnd(1.5,2.2),scaleMul:sc, /* 每隻怪爆擊倍率浮動 */scaleDmg:scDmg,dmgMul:mp.dmgMul*wle.dmg*rankDmg*(elite&&rank==="normal"?1.25:1)*(mutant?1.15:1)*scDmg*(adapt.key==="striker"?1+.22*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1),rewardMul:mp.rewardMul*wle.drop*(rank==="bigBoss"?5:rank==="miniBoss"?2.6:1),dropMul:wle.drop*(rank==="bigBoss"?3:rank==="miniBoss"?1.8:1),labelDy:(monsters.length%3)*10})}
shadows=S.inWorld?[{x:-4.7,y:2.6,name:curWorld().resident,style:0},{x:4.5,y:1.4,name:"影子隊友·小滿",style:1},{x:2.8,y:3.9,name:curWorld().merchant,style:2}]:[{x:-4.7,y:2.6,name:"影子商人·阿衡",style:0},{x:4.5,y:1.4,name:"影子隊友·小滿",style:1},{x:2.8,y:3.9,name:"影子旅人",style:2}]}
function gainExp(n,online){if(online!==false)session.exp+=n;S.exp+=n;while(S.exp>=expNeed(S.lv)){S.exp-=expNeed(S.lv);S.lv++;S.free+=2;recalcMaxHp(false);S.hp=S.maxhp;S.shieldVal=shieldMax();burst(heroPos.x,heroPos.y,"#fde68a",26);fx.push({kind:"ring",x:heroPos.x,y:heroPos.y,t0:Date.now(),color:"#fde68a"});heroAnim.victoryAt=Date.now();celebrate("🎉 升級 Lv"+S.lv+"！");beep(880,.18,"triangle",.07);setTimeout(()=>beep(1175,.22,"triangle",.07),130);log("升級！Lv"+S.lv+"，自由點+2（行為成長為主、自由點為輔）");
AWAKEN_NODES.forEach(n=>{if(S.lv>=n.lv&&!(S.awakenNodes||[]).includes(n.lv)){if(!S.awakenNodes)S.awakenNodes=[];S.awakenNodes.push(n.lv);if(!S.skills[n.skill])S.skills[n.skill]=1;log("🌟 覺醒節點：Lv"+n.lv+" "+n.name+"！外觀光環升級，解鎖新大招「"+n.skill+"」（傷害×"+n.mul+"，技能頁可勾選釋放）");S.chronicle.push("Lv"+n.lv+" "+n.name+"覺醒，解鎖"+n.skill);celebrate(n.icon+" "+n.name+"覺醒！新招"+n.skill);burst(heroPos.x,heroPos.y,n.color,42)}});
if(S.lv>=10&&!S.graduated){S.graduated=true;S.seed={fire:S.trial.fire/2,ice:S.trial.ice/2};S.elem.fire+=S.seed.fire;S.elem.ice+=S.seed.ice;S.genTier=2;log("10級新手畢業：試用屬性保留一半成種子，市場開放，生成權限升至二階。編年史已記錄。");S.chronicle.push("脫離新手期");celebrate("🎓 新手畢業！市場與編輯器開放");burst(heroPos.x,heroPos.y,"#4ade80",40)}}}
/* 揮刀經驗（Zhang 2026-12-23：怪物沒有總經驗，每下給經驗）：
   每下經驗＝舊版整隻經驗÷該區預期下數（初3/中6/高9），打幾下領幾下——
   遇強則強怪變厚打12下就領12下、成長後打9下領9下但打得快，單位時間拉平。
   精英/變異更厚自然領更多下；連擊算0.6下；計入下數上限=預期×精英變異係數×3，
   防故意弱打刷經驗。王維持勝利獎勵（不吃揮刀經驗）。離線以預期下數結算，節奏不變。 */
function hitExpCap(m){return Math.ceil(tierOf(m.tier).hits*(m.rank==="bigBoss"?6.5:m.rank==="miniBoss"?3.2:m.elite?1.55:1)*(m.mutant?1.18:1)*3)}
function gainHitExp(m,frac){if(!m||m.isBoss||!S)return 0;frac=frac==null?1:frac;
 m.hitsTaken=(m.hitsTaken||0)+frac;if(m.hitsTaken>hitExpCap(m))return 0;
 let per=6*m.lv*(m.rewardMul||1)*growthTierMul(m.tier)/tierOf(m.tier).hits;
 let exp=per*boostMul("exp")*calendarExpMul()*catchUpMul()*expGainMul(S.lv)*(typeof eventExpMul==="function"?eventExpMul():1)*frac;
 m.hitExpTotal=(m.hitExpTotal||0)+exp;
 S.expCarry=(S.expCarry||0)+exp;let whole=Math.floor(S.expCarry);
 if(whole>0){S.expCarry-=whole;gainExp(whole)}
 if(frac>=1)addFloat(m.x,m.y+.95,"+"+Math.round(exp)+" 經驗","#fde68a");
 return exp}
function checkFusions(){let fresh=[];FUSION_RECIPES.forEach(f=>{if(S.elem[f[1]]>=f[2]&&S.elem[f[3]]>=f[4]&&!S.fusions.includes(f[0])){S.fusions.push(f[0]);S.fusion=f[0];fresh.push(f[0]);log("屬性疊加融合："+ELEMS[f[1]]+"＋"+ELEMS[f[3]]+" → "+f[0]+"（疊加不覆蓋）")}});return fresh}
/* 裝備成長共用（在線擊殺/離線結算同一套）：進度滿門檻就挑最低件隨機+1~3，可連升 */
function gainEquipProg(amount){S.equipProg+=Math.max(0,amount||0);let ups=[];
while(S.equipProg>=equipNeed()){S.equipProg-=equipNeed();let ks=EQUIP_KEYS,minEq=Math.min(...ks.map(x=>S.equip[x])),pool=ks.filter(x=>S.equip[x]===minEq),k=pool[ri(0,pool.length-1)],before=S.equip[k],up=ri(1,3);S.equip[k]+=up;let stB=equipStage(before),stA=equipStage(S.equip[k]),awaken=stA>stB?stA:0;if(awaken){if(!S.equipAwaken)S.equipAwaken={weapon:0,armor:0,shield:0,acc:0};S.equipAwaken[k]=Math.max(S.equipAwaken[k]||0,stA)}ups.push({k,up,awaken,from:awaken?equipAwakenName(k,before):"",name:awaken?equipAwakenName(k):""})}
return ups}
function spawnSplitOffspring(m){if(!m||m.behavior!=="split"||m.splitDone||m.offspring||monsters.length>=9)return 0;m.splitDone=true;let made=0;
 for(let i=0;i<2&&monsters.length<9;i++){let max=Math.max(20,Math.round(m.max*.32)),c={...m,x:clamp(m.x+(i?.65:-.65),-5.2,5.2),y:clamp(m.y+(i?.35:-.35),-4.2,4.2),tx:m.x+rnd(-1.5,1.5),ty:m.y+rnd(-1.2,1.2),hp:max,max,name:"分裂體·"+m.name.replace(/^(大王·|小王·|變異·)/,""),scale:m.scale*.72,elite:false,mutant:false,rank:"normal",behavior:"normal",offspring:true,shieldVal:0,healed:true,hitsTaken:0,hitExpTotal:0,lsHp:0,lsMp:0,rewardMul:(m.rewardMul||1)*.35,dropMul:(m.dropMul||1)*.5,dmgMul:(m.dmgMul||1)*.75};monsters.push(c);made++}
 if(made){addFloat(m.x,m.y-1,"🧬 分裂！+"+made+"隻分裂體","#f0abfc",{size:18,dur:1900,prio:true});log(m.name+"死亡分裂出"+made+"隻分裂體（血量32%、傷害75%、獎勵降低，分裂體不再分裂）")}return made}
function kill(m){spawnSplitOffspring(m);if(typeof featureOnKill==="function")featureOnKill(m);gainEvo(1); /* 殺怪累積反演化壓力，怪族群被打急了就演化變厚 */dying.push({...m,deathAt:Date.now()});if(dying.length>6)dying.shift();if(m.elite)heroAnim.victoryAt=Date.now();S.kills++;burst(m.x,m.y,m.elite?"#facc15":"#fca5a5",m.elite?30:16);beep(m.elite?330:440,.09,"square",.03);let weight=clamp(1+(m.lv-S.lv)*.25,.05,2)+(m.rank==="bigBoss"?2.2:m.rank==="miniBoss"?1.2:m.elite?.5:0);let fast=S.kills%20===0;
let tm=rewardTierMul(m.tier),gm=growthTierMul(m.tier); /* 掉落跟下數走（幣/材料）；成長拿掉階級疊乘（高級×1） */
let coins=Math.round(rnd(3,8)*m.lv*(m.rewardMul||1)*tm*(fast?.5:1)),mat=ELEM_MAT[m.elem]||"木材";
let matN=Math.floor(tm)+(Math.random()<(tm%1)?1:0);
S.coins+=coins;session.coins+=coins;session.kills++;session.mats[mat]=(session.mats[mat]||0)+matN;
S.bag[mat]=(S.bag[mat]||0)+matN;let extraMat=(m.dropMul>1&&Math.random()<Math.min(.8,m.dropMul-1))?1:0;if(extraMat){S.bag[mat]+=extraMat;session.mats[mat]+=extraMat;addFloat(m.x,m.y+1.1,(m.wl||"")+"之線掉落 "+mat+"+"+extraMat,"#fde68a")}let elemW=weight*boostMul("elem")*gm*evoElemMul(m.evoP); /* 高壓紅利：壓力越高元素累積越快，滿壓翻倍 */let wood=Math.floor(.4*tm)+(Math.random()<((.4*tm)%1)?1:0);S.bag["木材"]+=wood;if(wood)session.mats["木材"]=(session.mats["木材"]||0)+wood;
addFloat(m.x,m.y,"+"+coins+" 幣","#fbbf24");addFloat(m.x,m.y+.6,mat+"+"+matN,"#4ade80");S.elem[m.elem]=(S.elem[m.elem]||0)+elemW;if(m.sub)S.elem[m.sub]=(S.elem[m.sub]||0)+elemW*.35;
let sk=["重擊","重矢","能量球","盾擊"][ri(0,3)];S.skills[sk]=(S.skills[sk]||0)+gm;
gainSkillLearn(m.elem,skillTierOfMonsterLv(m.lv),Math.sqrt(weight)*gm*learnMul(),"打怪"); /* 技能階級綁怪物等級：初1–15/中16–30/高31–50；學習權重取平方根，越級打低段怪學得慢但不被權重地板壓死 */
gainBehavior(gm); /* 行為成長：打怪升六項，成長倍率同步（已拿掉階級疊乘） */
gainEquipProg(weight*boostMul("equip")*gm).forEach(u=>{log("裝備靠擊殺成長："+EQUIP_LABEL[u.k]+" +"+u.up+"（不用武防卷，不失敗不爆裝；門檻隨強化陡升）");
if(u.awaken){log("✦ 裝備覺醒進階：「"+u.from+"」→「"+u.name+"」（"+EQUIP_LABEL[u.k]+"+"+S.equip[u.k]+"，覺醒"+u.awaken+"階，該件加成+"+Math.round((awakenMul(S.equip[u.k])-1)*100)+"%）");
celebrate("✦ 裝備覺醒！"+u.name);burst(heroPos.x,heroPos.y,ELEM_COLOR[playerMainElem()]||"#fde68a",36);fx.push({kind:"ring",x:heroPos.x,y:heroPos.y,t0:Date.now(),color:ELEM_COLOR[playerMainElem()]||"#fde68a"});beep(1046,.25,"triangle",.08);setTimeout(()=>beep(1318,.3,"triangle",.07),150);
if(S.chronicle)S.chronicle.push(new Date().toDateString()+" 裝備覺醒 "+u.name)}});
let coreChance=evoCoreChance(m.evoP);if(coreChance>0&&Math.random()<coreChance){S.bag["演化核心"]=(S.bag["演化核心"]||0)+1;session.mats["演化核心"]=(session.mats["演化核心"]||0)+1;addFloat(m.x,m.y+1.4,"💎演化核心+1（高壓紅利）","#f0abfc");log("🔥 反演化高壓紅利：怪族群壓力"+Math.round((m.evoP||0)*100)+"%掉落稀有演化核心+1（元素累積×"+evoElemMul(m.evoP).toFixed(2)+"）")}
checkFusions();
if(S.auto&&S.auto.autoSell&&S.graduated){Object.keys(S.bag).filter(k=>k!=="演化核心").forEach(k=>{let excess=S.bag[k]-(S.auto.keep||0); /* 演化核心稀有，不自動上架 */if(excess>0){let gain=excess*price(k);S.bag[k]-=excess;S.coins+=gain;session.coins+=gain;addFloat(m.x,m.y+1.2,"自動上架 "+k+"×"+excess+" +"+gain+"幣","#38bdf8") }})}
log("擊敗"+m.name+"（揮刀"+Math.round(m.hitsTaken||0)+"下、揮刀經驗+"+Math.round(m.hitExpTotal||0)+"、🩸吸血+"+Math.round(m.lsHp||0)+" 🔷吸魔+"+Math.round(m.lsMp||0)+"，怪物無總經驗），遊戲幣+"+coins+"、"+mat+"+"+matN+"、"+ELEMS[m.elem]+"屬性累積+"+elemW.toFixed(1)+(evoBonusRate(m.evoP)>0?"（🔥高壓紅利元素×"+evoElemMul(m.evoP).toFixed(2)+"）":"")+(fast?"（狩獵壓制：殺太快掉落衰減）":""));
if(S.kills%100===0)S.corruption=clamp(S.corruption+.02,0,100);
if(S.kills%25===0){if(!S.announced){let ek=Object.keys(ELEMS);S.tomorrowElem=ek[(ek.indexOf(S.mapElem)+ri(1,ek.length-1))%ek.length];S.announced=true;S.announceDay=new Date().toDateString();log("世界公告：今天打太兇，明天地圖開始演化，主屬性可能翻轉為"+ELEMS[S.tomorrowElem]+"。公告歸公告，王不一定出公告的招。")}}
let rq=S.repQuest;if(rq&&rq.active&&rq.active.type==="kill"&&S.inWorld&&m.elem===rq.active.elem&&rq.active.progress<rq.active.need){rq.active.progress++;if(rq.active.progress>=rq.active.need)log("📜 居民委託完成條件達成：回世界頁交付領聲望")}
if(S.inWorld&&Math.random()<Math.min(.9,.3*tm)){let sp=curWorld().special;S.special[sp]=(S.special[sp]||0)+1;log(curWorld().name+"特產「"+sp.replace("諸天特產·","")+"」+1，可帶回諸天中樞")}}
/* 輔助補血：舊版固定+25且只在受傷分支觸發，塔怪一擊約60，
   血被打到1再補回26循環卡住（Zhang 截圖 HP 一直26）。
   改為每 tick 檢查門檻、治療量隨 maxhp 與精神成長、3 tick 冷卻，
   保證能把血拉回門檻之上，HP 球數字會真的動。 */
/* 吸血吸魔（Zhang 2026-12-23 定案）：揮刀傷害一成吸血、一成吸魔，浮動區間跟傷害走
   （揮刀10傷害吸1HP/1MP、200傷害吸20/20；補血固定、吸取浮動，照能判定固定/無法判定浮動原則）。
   實際回復不超過缺口；技能施放消耗魔力（近戰1/重矢3/能量球與屬性系5/覺醒8），
   魔力不足仍可施放（不鎖招），吸魔把魔力補回來。離線同式期望值。 */
const LIFE_STEAL_RATE=.10,LIFE_STEAL_CHANCE=.40; /* Zhang 2026-12-24：不要刀刀吸，40%觸發、觸發時吸血吸魔各10% */
/* 怪物強度上調（Zhang 2026-12-23：吸血溢出轉護盾變無失血打怪，怪物強度上調）：
   怪傷係數 1.7→2.4、反擊率 30%→38%、精英怪傷+25%（原只有變異+15%）；
   Zhang 型 Lv27 塔怪模擬：單下反擊約57→90、期望傷害約15→30/tick，
   吸血約25/tick 跟不上，血條會動、補血門檻與護盾重新有意義。
   王傷不動（週/月/年王勝率已校準）；離線 danger 同式同步。 */
const MON_DMG_COEF=2.4,MON_COUNTER=.38;
function skillMpCost(skill){if(!skill||skill==="重擊"||skill==="盾擊")return 1;if(skill==="重矢")return 3;if(skill==="能量球"||parseElemSkill(skill))return 5;return 8}
function spendMp(skill){if(!S)return;if(S.mp==null)S.mp=mpMax();S.mp=clamp(S.mp-skillMpCost(skill),0,mpMax())}
function gainLifeSteal(dmg,m){if(!S||!(dmg>0)||Math.random()>=LIFE_STEAL_CHANCE)return{hp:0,mp:0,shield:0,triggered:false};
if(S.mp==null)S.mp=mpMax();
let raw=dmg*LIFE_STEAL_RATE,hpGain=Math.min(raw,Math.max(0,S.maxhp-S.hp)),mpGain=Math.min(raw,Math.max(0,mpMax()-S.mp));
S.hp+=hpGain;S.mp+=mpGain;
/* 滿血溢出轉護盾（Zhang 回報沒感覺：護盾先擋傷、血常滿，吸血被缺口上限吃掉完全看不到）；
   滿魔溢出不硬塞，跳字明講實際入帳，累計統計在人物頁/本次統計看得到 */
let overflow=raw-hpGain,shGain=0;
if(overflow>0){let shMax=shieldMax();S.shieldVal=clamp(S.shieldVal||0,0,shMax);shGain=Math.min(overflow,Math.max(0,shMax-S.shieldVal));S.shieldVal+=shGain}
if(typeof session!=="undefined"){session.lsHp=(session.lsHp||0)+hpGain;session.lsMp=(session.lsMp||0)+mpGain;session.lsShield=(session.lsShield||0)+shGain}
if(m){m.lsHp=(m.lsHp||0)+hpGain+shGain;m.lsMp=(m.lsMp||0)+mpGain}
let parts=[];if(Math.round(hpGain)>=1)parts.push("🩸吸血+"+Math.round(hpGain));
if(Math.round(shGain)>=1)parts.push("🩸吸血溢出→護盾+"+Math.round(shGain));
if(Math.round(mpGain)>=1)parts.push("🔷吸魔+"+Math.round(mpGain));
if(!parts.length&&Math.round(raw)>=1)parts.push("🩸吸血+"+Math.round(raw)+"（血盾魔全滿）");
if(parts.length)addFloat(heroPos.x,heroPos.y-.55,parts.join(" "),"#fda4af",{size:18,dur:1900,prio:true});
return{hp:hpGain,mp:mpGain,shield:shGain,raw}}
/* 智慧補血門檻（Zhang 2026-12-24）：手動百分比是偏好中心，系統依等級、最大血量、
   補血量、護盾剩餘、目標階級/行為、怪物增幅、debuff、腐敗、反演化壓力與最近承傷微調，
   限制40%–70%；普通怪不亂早補，大王/衝鋒/破盾增幅時提早補。 */
let recentHeroDamageEma=0,lastRecentDamageTick=-999;
function smartHealThreshold(){let manual=((S.auto&&S.auto.healPct)||50)/100;
 if(!S.auto||S.auto.smartHeal===false)return{pct:manual,manual,smart:false,danger:0};
 let t=typeof heroTargetMonster==="function"?heroTargetMonster():null,danger=0;
 if(t){danger+=t.isBoss?.08:t.rank==="bigBoss"?.10:t.rank==="miniBoss"?.07:(t.elite||t.mutant)?.04:0;
  danger+=t.behavior==="charge"?.04:t.behavior==="ranged"?.02:0}
 if(typeof monsterBuff!=="undefined"&&monsterBuff&&["attack","pierce","break"].includes(monsterBuff.key))danger+=.05;
 if(typeof activeMonsterDebuff==="function"&&activeMonsterDebuff())danger+=.03;
 danger+=(S.corruption||0)/100*.03+evoPressure()*.03;
 let levelAdj=clamp((S.lv-30)/500,-.03,.06);
 let healRatio=healAmount()/Math.max(1,S.maxhp),healAdj=healRatio>.35?-.03:healRatio<.18?.04:0;
 let shieldRatio=shieldMax()>0?clamp((S.shieldVal||0)/shieldMax(),0,1):0,shieldAdj=-(shieldRatio-.5)*.06;
 let recentAdj=tickN-lastRecentDamageTick<=12?clamp(recentHeroDamageEma/Math.max(1,S.maxhp),0,.25)*.25:0;
 let pct=clamp(manual+levelAdj+danger+healAdj+shieldAdj+recentAdj,.40,.70);
 return{pct,manual,smart:true,danger,levelAdj,healAdj,shieldAdj,recentAdj}}
function smartHealText(){let h=smartHealThreshold();return h.smart?"智慧門檻"+Math.round(h.pct*100)+"%（偏好"+Math.round(h.manual*100)+"%）":"手動門檻"+Math.round(h.pct*100)+"%"}
function autoHeal(){let h=smartHealThreshold(),pct=h.pct;let emergency=S.hp<=S.maxhp*.20||(S.hp<=S.maxhp*.35&&recentHeroDamageEma>0&&S.hp<=recentHeroDamageEma*1.5); /* 緊急保命：低血或下一擊可能致命時無視補血冷卻 */
if(S.hp>=S.maxhp*pct&&!emergency)return;if(tickN-lastHealTick<3&&!emergency)return;
lastHealTick=tickN;let amt=healAmount(),before=S.hp;
S.hp=Math.min(S.maxhp,S.hp+amt);amt=Math.round(S.hp-before);
if(typeof session!=="undefined"){session.healTotal=(session.healTotal||0)+amt;session.healCasts=(session.healCasts||0)+1}addFloat(heroPos.x,heroPos.y,"💚+"+amt+" "+(emergency?"緊急保命補血":"補血（"+(h.smart?"智慧":"")+"門檻"+Math.round(pct*100)+"%）"),"#4ade80",{size:18,dur:1900,prio:true});
fx.push({kind:"ring",x:heroPos.x,y:heroPos.y,t0:Date.now(),color:"#4ade80"});
if(tickN-lastHealLogTick>=20){lastHealLogTick=tickN;log("輔助技能自動補血 +"+amt+"（"+smartHealText()+"，Lv"+S.lv+"血量"+S.maxhp+"補血量"+healAmount()+"，無藥水、無卷軸）")}}
/* 真護盾：與補血分開的輔助技能。護盾值低於門檻（預設上限50%）自動施放，
   每次補上限15%+精神×2、20 tick冷卻；傷害先扣護盾，護盾破了才傷血。 */
function autoShield(){let max=shieldMax(),pct=((S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50)/100;
S.shieldVal=clamp(S.shieldVal||0,0,max);let emergency=S.hp<=S.maxhp*.25&&S.shieldVal<max*.25; /* 緊急保命開盾：低血且盾薄時無視護盾冷卻 */
if(S.shieldVal>=max*pct&&!emergency)return;if(tickN-lastShieldTick<20&&!emergency)return;
lastShieldTick=tickN;let amt=shieldAmount(),before=S.shieldVal;
S.shieldVal=Math.min(max,S.shieldVal+amt);amt=Math.round(S.shieldVal-before);if(amt<=0)return;
addFloat(heroPos.x,heroPos.y,"+"+amt+" 護盾","#38bdf8");
fx.push({kind:"ring",x:heroPos.x,y:heroPos.y,t0:Date.now(),color:"#38bdf8"});
if(tickN-lastShieldLogTick>=20){lastShieldLogTick=tickN;log("輔助技能自動護盾 +"+amt+"（護盾 "+Math.round(S.shieldVal)+"/"+max+"，門檻 "+Math.round(pct*100)+"%，傷害先扣護盾）")}}
function autoSupport(){autoShield();autoHeal();if(typeof featureSupport==="function")featureSupport()}
/* 全怪物A案（Zhang 2026-12-24 批次處理）：表定等級/血量/掉落照練功區，普通怪傷害以高一級計算；
   小怪降攻10%/降三防15%/降屬性傷害15%/破盾15%/血過半回血10%一次；
   精英或變異降攻15%/降三防20%/降屬性傷害20%/破盾25%/血過半回血15%一次。
   護盾仍擋全部傷害類型，破盾只讓一部分穿過護盾；吸血一成不砍。 */
const MONSTER_A_NORMAL={label:"小怪",atkDown:.10,defDown:.15,elemDown:.15,shieldBreak:.15,healPct:.10,cast:.12};
const MONSTER_A_STRONG={label:"精英／變異",atkDown:.15,defDown:.20,elemDown:.20,shieldBreak:.25,healPct:.15,cast:.18};
const MONSTER_A_MINI={label:"小王",atkDown:.18,defDown:.24,elemDown:.24,shieldBreak:.30,healPct:.18,cast:.22};
const MONSTER_A_BIG={label:"大王",atkDown:.22,defDown:.28,elemDown:.28,shieldBreak:.35,healPct:.22,cast:.26};
let lastMonsterDebuffLogTick=-999;
function monsterAProfile(m){return m&&m.rank==="bigBoss"?MONSTER_A_BIG:m&&m.rank==="miniBoss"?MONSTER_A_MINI:m&&(m.elite||m.mutant)?MONSTER_A_STRONG:MONSTER_A_NORMAL}
function activeMonsterDebuff(){return S&&S.monsterDebuff&&S.monsterDebuff.remain>0?S.monsterDebuff:null}
function tickMonsterDebuff(){let d=activeMonsterDebuff();if(!d)return;d.remain--;if(d.remain<=0){S.monsterDebuff=null;if(tickN-lastMonsterDebuffLogTick>=20){lastMonsterDebuffLogTick=tickN;log("☠️ 怪物降攻／降三防／降屬性傷害結束，面板恢復")}}}
function castMonsterDebuff(m){let p=monsterAProfile(m),a=m.adapt||{key:"none",power:0};
let cleanse=clamp(cleanseChance()-(a.key==="purify"?.25*a.power:0),.05,.95);
if(Math.random()<cleanse){if(tickN-lastMonsterDebuffLogTick>=20){lastMonsterDebuffLogTick=tickN;log(m.name+"施放降攻／降三防／降屬性傷害；輔助技能自動淨化成功（精神"+effStat(3).toFixed(0)+"，有效淨化率"+Math.round(cleanse*100)+"%"+(a.key==="purify"?"，抗淨化型已降低淨化率":"")+"）")}return false}
S.monsterDebuff={remain:8,atkDown:clamp(p.atkDown+(a.key==="suppressor"?.08*a.power:0),0,.35),defDown:p.defDown,elemDown:p.elemDown,shieldBreak:p.shieldBreak,label:p.label};
addFloat(heroPos.x,heroPos.y,"☠️ 降攻降三防降屬性","#f87171");
if(tickN-lastMonsterDebuffLogTick>=20){lastMonsterDebuffLogTick=tickN;log(m.name+"降攻"+Math.round(p.atkDown*100)+"%／降三防"+Math.round(p.defDown*100)+"%／降屬性傷害"+Math.round(p.elemDown*100)+"%未淨化，持續8 tick（精神越高淨化率越高）")}
return true}
function monsterCheckHeal(m){if(!m||m.isBoss||m.healed||m.hp<=0||m.hp>m.max*.5)return false;let p=monsterAProfile(m);m.healed=true;
let before=m.hp,amt=Math.round(m.max*p.healPct);m.hp=Math.min(m.max,m.hp+amt);amt=Math.round(m.hp-before);
addFloat(m.x,m.y-.8,"💚 怪物回血+"+amt,"#4ade80");log(m.name+"血條過半回血"+Math.round(p.healPct*100)+"%（只觸發一次），血量"+Math.round(before)+"→"+Math.round(m.hp)+"/"+m.max);return true}
function monsterCounter(m,opts){opts=opts||{};let p=monsterAProfile(m),a=m.adapt||{key:"none",power:0};
if(!opts.charge&&!opts.ranged&&Math.random()<p.cast+(a.key==="suppressor"?.10*a.power:0)&&castMonsterDebuff(m))return; /* 淨化成功只解debuff，不取消怪物反擊 */
if(!opts.charge&&!opts.ranged&&Math.random()>=MON_COUNTER)return;
if(Math.random()<clamp(dodgeChance()-(a.key==="accurate"?.12*a.power:0),0,.25)){addFloat(heroPos.x,heroPos.y,"閃避！","#a7f3d0");return}
let md=activeMonsterDebuff(),defDown=md?md.defDown:0;
let buffAtk=monsterBuff&&monsterBuff.key==="attack"?1.12:1,buffPierce=monsterBuff&&monsterBuff.key==="pierce"?.75:1;
let hurt=Math.max(0,((((m.combatLv||m.lv+3))*MON_DMG_COEF+S.corruption*.05)*(m.dmgMul||1)*buffAtk*(opts.charge?1.35:opts.ranged?.70:1))-def()*.4*buffPierce)*rnd(.85,1.15); /* 戰鬥能力等級+3；降三防只降低面板防禦一次，不再額外放大承傷 */
let cr=rollMonsterCrit(m);if(cr.crit){hurt*=cr.mul;addFloat(heroPos.x,heroPos.y,"💥爆擊 -"+Math.round(hurt),"#f87171");shakeUntil=Date.now()+250;beep(140,.15,"square",.05)}
if(monsterBuff&&monsterBuff.key==="pierce")addFloat(heroPos.x,heroPos.y-.75,"🗡️怪物破你的防 -"+Math.round(hurt),"#fb7185",{size:16,dur:1400,prio:true});
damageHero(hurt,clamp(p.shieldBreak+(a.key==="breaker"?.18*a.power:0)+(monsterBuff&&monsterBuff.key==="break"?.10:0)+(opts.charge?.10:0),0,.55))}
function damageHero(hurt,shieldBreak){hurt=Math.max(0,hurt);recentHeroDamageEma=recentHeroDamageEma*.65+hurt*.35;lastRecentDamageTick=tickN;let rate=clamp(shieldBreak||0,0,.55),pierce=hurt*rate,rest=hurt-pierce;
let shieldBefore=S.shieldVal||0,absorbed=Math.min(shieldBefore,rest);
S.shieldVal=shieldBefore-absorbed;let hpDmg=pierce+(rest-absorbed);
if(absorbed>0)addFloat(heroPos.x,heroPos.y,"護盾吸收 "+Math.round(absorbed),"#38bdf8");
if(pierce>=1&&shieldBefore>0)addFloat(heroPos.x,heroPos.y-.45,"🛡️破盾 -"+Math.round(pierce),"#fb7185");
if(hpDmg>0){S.hp=Math.max(1,S.hp-hpDmg);heroAnim.hurtAt=Date.now()}
return{absorbed,hpDmg,pierce}}

/* 怪物群體增幅技能（Zhang 2026-12-24）：精英/小王/大王會給全場怪物施放一種增幅，
   攻擊、破防、破盾、護盾、補血、回血六種；同一時間一種主要增幅，不無限疊乘。 */
let monsterBuff=null,lastMonsterBuffTick=-999,lastMonsterBuffLogTick=-999;
const MONSTER_BUFFS={attack:{label:"攻擊增幅",icon:"⚔️",desc:"全場怪物傷害+12%"},pierce:{label:"破玩家防禦增幅",icon:"🗡️",desc:"怪物打玩家時無視玩家25%防禦減傷（不是怪物被破防）"},break:{label:"破盾增幅",icon:"🛡️",desc:"全場怪物破盾+10%"},shield:{label:"護盾增幅",icon:"🔷",desc:"全場怪物獲得10%最大生命護盾"},heal:{label:"補血增幅",icon:"💚",desc:"全場怪物立即回復6%最大生命"},regen:{label:"回血增幅",icon:"🌿",desc:"全場怪物每tick回復0.8%最大生命，持續10 tick"}};
function monsterBuffText(){return monsterBuff&&monsterBuff.remain>0?MONSTER_BUFFS[monsterBuff.key].icon+" 怪物"+MONSTER_BUFFS[monsterBuff.key].label+"（剩"+monsterBuff.remain+" tick）":""}
function castMonsterGroupBuff(caster,forcedKey){let alive=monsters.filter(m=>m.hp>0&&!m.isBoss);if(!alive.length)return null;
 let hurtRatio=alive.reduce((a,m)=>a+(1-m.hp/m.max),0)/alive.length,keys=[];
 if(hurtRatio>.28)keys.push("heal","regen","shield");if((S.shieldVal||0)>shieldMax()*.45)keys.push("break","break");
 if(def()>75)keys.push("pierce","attack");keys.push("attack","shield","regen","pierce","break","heal");
 let key=forcedKey||keys[ri(0,keys.length-1)],B=MONSTER_BUFFS[key];
 if(key==="shield")alive.forEach(m=>{m.shieldVal=Math.min(m.max*.16,(m.shieldVal||0)+m.max*.10)});
 if(key==="heal")alive.forEach(m=>{m.hp=Math.min(m.max,m.hp+m.max*.06)});
 monsterBuff=key==="heal"?null:{key,remain:key==="regen"?10:12,caster:caster?caster.name:"怪物"};
 lastMonsterBuffTick=tickN;addFloat(caster?caster.x:heroPos.x,caster?caster.y-1:heroPos.y-1,B.icon+" "+B.label+"！","#f0abfc",{size:18,dur:2000,prio:true});
 if(tickN-lastMonsterBuffLogTick>=12){lastMonsterBuffLogTick=tickN;log((caster?caster.name:"怪物")+"施放群體增幅「"+B.label+"」："+B.desc+(monsterBuff?"，持續"+monsterBuff.remain+" tick":""))}
 return key}
function maybeCastMonsterBuff(){if(currentPlace()==="village"||tickN-lastMonsterBuffTick<16)return;
 let caster=monsters.find(m=>m.hp>0&&(m.rank==="bigBoss"||m.rank==="miniBoss"))||monsters.find(m=>m.hp>0&&(m.elite||m.mutant));
 if(!caster)return;let cd=caster.rank&&caster.rank!=="normal"?20:28;if(tickN-lastMonsterBuffTick<cd)return;castMonsterGroupBuff(caster)}
function tickMonsterBuffs(){if(!monsterBuff)return;
 if(monsterBuff.key==="regen")monsters.forEach(m=>{if(m.hp>0&&!m.isBoss)m.hp=Math.min(m.max,m.hp+m.max*.008)});
 monsterBuff.remain--;if(monsterBuff.remain<=0){log("怪物群體增幅「"+MONSTER_BUFFS[monsterBuff.key].label+"」結束");monsterBuff=null}}
function applyDamageToMonster(m,total){let shield=Math.max(0,m.shieldVal||0),absorbed=Math.min(shield,total);m.shieldVal=shield-absorbed;let hpDmg=total-absorbed;m.hp-=hpDmg;
 if(absorbed>=1)addFloat(m.x,m.y-1.55,"🔷怪物護盾吸收"+Math.round(absorbed),"#7dd3fc");return{absorbed,hpDmg}}
/* 行為反演化：分裂死亡生小怪；衝鋒拉近距離爆發一擊；遠程保持距離射擊。
   非目標怪的行為有全場冷卻，不會六隻一起圍毆。 */
let lastBehaviorTick=-999;
function monsterBehaviorTick(target){monsters.forEach(m=>{if(m.actionCd>0)m.actionCd--});
 if(currentPlace()==="village"||tickN-lastBehaviorTick<10)return;
 let actor=monsters.find(m=>m.hp>0&&!m.isBoss&&m.actionCd<=0&&((m.behavior==="charge"&&heroDistTo(m)>=1.8&&heroDistTo(m)<=5.2)||(m.behavior==="ranged"&&heroDistTo(m)<=4.4)));
 if(!actor)return;lastBehaviorTick=tickN;
 if(actor.behavior==="charge"){actor.actionCd=18;let dx=heroPos.x-actor.x,dy=heroPos.y-actor.y,d=Math.hypot(dx,dy)||1;
  actor.x=heroPos.x-dx/d*.95;actor.y=heroPos.y-dy/d*.95;actor.tx=actor.x;actor.ty=actor.y;
  addFloat(actor.x,actor.y-1,"💨 衝鋒！","#fb923c",{size:18,dur:1600,prio:true});fx.push({kind:"ring",x:actor.x,y:actor.y,t0:Date.now(),color:"#fb923c"});
  log(actor.name+"衝鋒拉近距離，下一擊傷害提高並額外破盾");monsterCounter(actor,{charge:true})}
 else if(actor.behavior==="ranged"){actor.actionCd=12;fx.push({kind:"重矢",x:actor.x,y:actor.y,tx:heroPos.x,ty:heroPos.y,t0:Date.now(),color:ELEM_COLOR[actor.elem]});
  addFloat(actor.x,actor.y-1,"🏹 遠程攻擊","#fde68a");monsterCounter(actor,{ranged:true})}}
/* 手動模式 tick（暫停放置，Zhang 2026-12-23 定義）：主角不自動出手，
   玩家自己搖桿/點地圖移動、按攻擊/技能打怪；怪物照常巡邏走動（updateMovement），
   靠近時照自動模式同機率反擊/debuff（不能站著免費農），輔助補血/護盾照常，
   王照常反擊/降攻降防降屬性/血過半回血，被王打到瀕死一樣算打輸。
   按「繼續放置」才回自動打怪。 */
function manualBattleTick(){
tickBoosts();tickN++;tickMonsterDebuff();tickMonsterBuffs();decayEvo(.015);
if(currentPlace()==="village"){
if(S.hp<S.maxhp)S.hp=Math.min(S.maxhp,S.hp+Math.max(1,S.maxhp*.01));S.shieldVal=Math.min(shieldMax(),(S.shieldVal||0)+Math.max(1,shieldMax()*.02));
updateWorldline(.015);if(tickN%10===0)save();else render();return}
monsters.filter(x=>x.hp<=0).forEach(x=>{if(x.isBoss)bossResolve(x,true);else{kill(x);monsters=monsters.filter(y=>y!==x)}}); /* 手動打死的先結算（heroTargetMonster 會跳過 hp<=0，不掃會留屍體） */
let m=heroTargetMonster();if(!m){spawn();render();return}
if(m.hp>0&&m.isBoss&&heroDistTo(m)<=RANGED_RANGE){bossCheckHeal(m);if(m.hp>0)bossRetaliate(m)}
else if(m.hp>0&&!m.isBoss){if(heroDistTo(m)<=RANGED_RANGE)monsterCounter(m);monsterBehaviorTick(m);maybeCastMonsterBuff()} /* 手動模式怪物行為/增幅每tick推進，與自動模式一致 */
autoSupport();
if(m.isBoss&&m.hp>0&&S.hp<=1&&(S.shieldVal||0)<=0)bossResolve(m,false);
else if(m.hp<=0){if(m.isBoss)bossResolve(m,true);else{kill(m);monsters=monsters.filter(x=>x!==m);heroTarget=null;spawn()}}
updateWorldline(.015);
if(tickN%10===0)save();else render()}
function battleTick(){if(!S){if(typeof tickBoosts==="function")tickBoosts();return}
if(pendingOffline||(typeof document!=="undefined"&&document.hidden))return; /* 標題未進入/頁面隱藏時不打怪不存檔，離線間隔保留給結算 */
try{let _ts=document.getElementById("titleScreen");if(_ts&&!_ts.classList.contains("hidden"))return}catch(e){}
if(paused){manualBattleTick();return} /* 暫停放置=手動打怪；繼續放置=自動打怪 */
tickBoosts();tickN++;tickMonsterDebuff();tickMonsterBuffs();decayEvo(.015); /* 反演化壓力隨時間衰減（每tick 0.015分鐘） */
if(currentPlace()==="village"){/* 村莊休息：無怪、緩慢回血回魔，演化照常推進；要打怪去地圖選單選練功圖 */
if(S.hp<S.maxhp)S.hp=Math.min(S.maxhp,S.hp+Math.max(1,S.maxhp*.01));S.shieldVal=Math.min(shieldMax(),(S.shieldVal||0)+Math.max(1,shieldMax()*.02));
updateWorldline(.015);if(tickN%10===0)save();else render();return}if(S.auto&&S.auto.autoBoss&&S.lastBossDay!==new Date().toDateString())fightBoss();
if(currentPlace()==="training"&&S.announced&&S.announceDay&&S.announceDay!==new Date().toDateString()){S.mapElem=S.tomorrowElem;S.announced=false;S.announceDay="";monsters=[];spawn();log("地圖演化完成：主屬性翻轉為"+ELEMS[S.mapElem]+"，新怪物遷入。公告說中了方向，王的修飾屬性仍不劇透。")}
/* 移動由 updateMovement 每幀推進（自動巡邏走近目標），戰鬥 tick 只結算戰鬥；
   距離不夠就不出手——先走過去，走近才揮刀，不再定點隔空打（Zhang 回報） */
let m=heroTargetMonster();if(!m){spawn();return}
let counter=S.skills["重擊"]>40?"怪物反演化：防禦升高、速度下降":"";
let rot=rotationSkills(m),skill=rot[tickN%rot.length]; /* 輪替加入最佳屬性系技能（弱點屬性優先） */
if(heroDistTo(m)>skillRange(skill)){autoSupport();updateWorldline(.015);render();return}
let esCast=parseElemSkill(skill);
if(skill==="能量球"||skill==="重矢"||esCast)heroAnim.castAt=Date.now();else heroAnim.atkAt=Date.now();heroAnim.skill=skill;m.hitAt=Date.now();
if(esCast)S.skills[skill]=(S.skills[skill]||0)+1; /* 屬性系技能使用次數 */
fx.push({kind:skill,x:heroPos.x,y:heroPos.y,tx:m.x,ty:m.y,t0:Date.now(),color:esCast?ELEM_COLOR[esCast.elem]:null});beep(esCast?620+esCast.tier*220:skill==="能量球"?980:skill==="重矢"?740:220,.07,skill==="重擊"||skill==="盾擊"?"square":"sine",.025);
spendMp(skill);let parts=damagePartsVsMonster(m,skill,rnd(.8,1.25));applyDamageToMonster(m,parts.total);gainHitExp(m,1);gainLifeSteal(parts.total,m); /* 物防/魔防/屬性防禦/反演化減傷全扣；揮刀經驗每下入帳 */addDamageFloats(m,parts);
if(m.hp>0&&Math.random()<extraStrikeChance()){let p2=damagePartsVsMonster(m,skill,rnd(.8,1.25));p2={phys:p2.phys*.6,mag:p2.mag*.6,elem:p2.elem*.6,total:p2.total*.6};applyDamageToMonster(m,p2.total);gainHitExp(m,.6);gainLifeSteal(p2.total,m);addDamageFloats(m,p2,"連擊")} /* 敏捷攻速連擊 */
if(m.isBoss){bossCheckHeal(m);if(m.hp>0)bossRetaliate(m)} /* 王每tick反擊；血過半先觸發回血 */
else{monsterCheckHeal(m);if(m.hp>0){monsterCounter(m);monsterBehaviorTick(m);maybeCastMonsterBuff()}}
autoSupport();
if(m.isBoss&&m.hp>0&&S.hp<=1&&(S.shieldVal||0)<=0){bossResolve(m,false)} /* 被王打到瀕死=打輸，不無限拖 */
else if(m.hp<=0){if(m.isBoss)bossResolve(m,true);else{kill(m);monsters=monsters.filter(x=>x!==m);heroTarget=null;spawn()}}
updateWorldline(.015); /* 每 tick 0.9 秒 = 0.015 分鐘，累積世界線慣性 */
if(tickN%100===0){S.corruption=clamp(S.corruption+(Math.random()<.5?.02:-.01),0,100);S.prosperity=clamp(S.prosperity+clamp(S.buildings.farm*.01-.005,-.01,.0125)*prosperityMul(),0,100)}
if(tickN%10===0){if(counter)log(counter);save()}else render()}
/* ===== 王戰實體化（Zhang 2026-12-23 拍板：遇強則強遇弱則弱全部適用大小怪物與大小王）=====
   日王保留勝負階梯；週王/月王/年王做成真的能打：場上實體王、血條、反擊、台詞，
   強度累積日王勝敗階梯（週=本週最高階梯與勝敗、月=月累積、年=年累積，年王是這一年的鏡子）。
   王血依玩家實際每下傷害×目標下數縮放（強玩家王更厚、弱玩家王更薄，挑戰區間不秒殺不打不贏）；
   王傷依玩家生命/護盾/防禦縮放；被打到瀕死=打輸，階梯降、王下次弱一點。 */
/* 週/月/年王 debuff＋回血（Zhang 2026-12-23 拍板）：王每20 tick對玩家釋放降攻擊/降防禦/降屬性
   （持續20 tick，自動淨化可抵抗但王debuff抗淨化：有效淨化率=(淨化率-50%)×0.6、上限30%），
   血條過半（≤50%）觸發一次回血。日王不吃這套（每日王維持原節奏）。
   基礎王傷/下數/階梯次方同步校準（實際battleTick模擬Lv59全力型攻擊1009，900同結果王血依傷害縮放）：
   連勝累積（週滿階梯/月累積31/年累積封頂）勝率週約55%、月約56%（攻擊900同約56%）、年約52%；
   勝敗各半（王隨敗場變弱）週約99%、月約93%、年約88%——月/年不再100%必勝，連勝也不必輸。 */
const BOSS_TIERS={
day:{label:"日王",icon:"👑",hits:30,dmgPct:.045,scale:1.3,period:"今天",next:"明天",coins:120,expK:12,atkDown:0,defDown:0,elemDown:0,healPct:0},
week:{label:"週王",icon:"👑",hits:70,dmgPct:.115,scale:1.42,period:"本週",next:"下週",coins:600,expK:30,atkDown:.25,defDown:.30,elemDown:.30,healPct:.25},
month:{label:"月王",icon:"👑",hits:85,dmgPct:.117,scale:1.52,period:"本月",next:"下個月",coins:2500,expK:90,atkDown:.30,defDown:.35,elemDown:.35,healPct:.30},
year:{label:"年王",icon:"👑",hits:130,dmgPct:.104,scale:1.65,period:"今年",next:"明年",coins:10000,expK:300,atkDown:.35,defDown:.40,elemDown:.40,healPct:.40}};
const BOSS_DEBUFF_PERIOD=20,BOSS_DEBUFF_DURATION=20;
function activeBossDebuff(){let b=typeof monsters!=="undefined"?monsters.find(m=>m.isBoss&&m.hp>0&&m.bossDebuffActive):null;
if(!b)return null;let B=BOSS_TIERS[b.bossTier];if(!B||!B.atkDown)return null;
return{tier:b.bossTier,label:B.label,atkDown:clamp(B.atkDown+((b.adapt&&b.adapt.key==="suppressor")?.08*b.adapt.power:0),0,.45),defDown:B.defDown,elemDown:B.elemDown,remain:Math.max(0,(b.bossDebuffUntilTick||0)-(b.bossTicks||0))}}
function bossDebuffText(){let bd=activeBossDebuff(),md=activeMonsterDebuff(),parts=[];
if(bd)parts.push("☠️ "+bd.label+"降攻"+Math.round(bd.atkDown*100)+"% 降防"+Math.round(bd.defDown*100)+"% 降屬性"+Math.round(bd.elemDown*100)+"%（剩"+bd.remain+" tick）");
if(md)parts.push("☠️ 怪物A案降攻"+Math.round(md.atkDown*100)+"% 降三防"+Math.round(md.defDown*100)+"% 降屬性傷害"+Math.round(md.elemDown*100)+"%（剩"+md.remain+" tick）");
return parts.join(" ")}
function bossCastDebuff(m){let B=BOSS_TIERS[m.bossTier]||BOSS_TIERS.day;if(!B.atkDown)return;
let resist=clamp((cleanseChance()-.5)*.6-((m.adapt&&m.adapt.key==="purify")?.15*m.adapt.power:0),0,.30); /* 王debuff抗淨化，抗淨化型再降低有效淨化 */
if(Math.random()<resist){m.bossDebuffActive=false;
addFloat(heroPos.x,heroPos.y,"淨化抵抗！","#a7f3d0");
log(B.label+"釋放降攻擊/降防禦/降屬性，輔助技能自動淨化抵抗成功（精神"+effStat(3).toFixed(0)+"，有效淨化率"+Math.round(resist*100)+"%）；王"+BOSS_DEBUFF_PERIOD+" tick後再釋放");return}
m.bossDebuffActive=true;m.bossDebuffUntilTick=(m.bossTicks||0)+BOSS_DEBUFF_DURATION;
addFloat(heroPos.x,heroPos.y,"☠️ 降攻降防降屬性","#f87171");
bossBubble(B.icon+" "+B.label+"：你的攻擊、防禦、屬性，都給我降下來！",2600);
log(B.label+"對玩家釋放降攻擊"+Math.round(B.atkDown*100)+"%、降防禦"+Math.round(B.defDown*100)+"%、降屬性"+Math.round(B.elemDown*100)+"%（持續"+BOSS_DEBUFF_DURATION+" tick，面板攻擊/防禦同步下降，屬性段傷害再扣）")}
function bossCheckHeal(m){let B=BOSS_TIERS[m.bossTier]||BOSS_TIERS.day;
if(!B.healPct||m.bossHealed||m.hp<=0||m.hp>m.max*.5)return false;
m.bossHealed=true;let amt=Math.round(m.max*B.healPct),before=m.hp;m.hp=Math.min(m.max,m.hp+amt);amt=Math.round(m.hp-before);
addFloat(m.x,m.y-.8,"💚 王回血+"+amt,"#4ade80");
bossBubble(B.icon+" "+B.label+"：血過半了，我先回一口，你慢慢打。",3000);
log(B.label+"血條過半觸發回血機制：回復"+amt+"（上限"+Math.round(B.healPct*100)+"%，只觸發一次），血量"+Math.round(before)+"→"+Math.round(m.hp)+"/"+m.max);
beep(523,.2,"sine",.05);return true}
function isoWeekKey(d){d=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));let day=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-day);let y0=new Date(Date.UTC(d.getUTCFullYear(),0,1));return d.getUTCFullYear()+"-W"+String(Math.ceil(((d-y0)/86400000+1)/7)).padStart(2,"0")}
function bossKeys(now){now=now||new Date();return{week:isoWeekKey(now),month:now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0"),year:String(now.getFullYear())}}
function ensureBossCycles(){if(!S)return;if(!S.bossCycle)S.bossCycle={weekKey:"",monthKey:"",yearKey:"",weekDone:"",monthDone:"",yearDone:"",weekDoneDate:"",monthDoneDate:"",yearDoneDate:"",weekLadder:0,monthLadder:0,yearLadder:0};["weekDoneDate","monthDoneDate","yearDoneDate"].forEach(k=>{if(S.bossCycle[k]===undefined)S.bossCycle[k]=""});
if(!S.bossTierStats)S.bossTierStats={week:{wins:0,losses:0},month:{wins:0,losses:0},year:{wins:0,losses:0}};
let k=bossKeys(),c=S.bossCycle;
if(c.weekKey&&c.weekKey!==k.week){S.week={wins:0,losses:0,maxLadder:S.bossLadder}} /* 新的一週：週累積歸零，最高階梯從目前階梯起算 */
if(c.monthKey&&c.monthKey!==k.month)S.monthAcc=0;
if(c.yearKey&&c.yearKey!==k.year)S.yearAcc=0;
c.weekKey=k.week;c.monthKey=k.month;c.yearKey=k.year;return k}
function bossDoneKey(tier){let k=ensureBossCycles();return tier==="day"?new Date().toDateString():k[tier]}
function bossAlreadyDone(tier){ensureBossCycles();return tier==="day"?S.lastBossDay===bossDoneKey(tier):S.bossCycle[tier+"Done"]===bossDoneKey(tier)}

/* 王挑戰時序（Zhang 2026-12-23 定案）：週王第七天（週日）日王打完後才能點；
   月王當月最後一天、且本月週王打完後才能點；年王最後一個月最後一日
   （動態判定當月最後一天，不寫死 12/31，12 月只有 30 日時 12/30 即年底）
   依序連打四王：日王→週王→月王→年王（年底最後一日週王不受第七天限制，但須當日日王先打完，
   且就算本週週日已打過週王，年底連打仍可再打一次當日週王）。
   「打完」含勝敗（階梯照勝負走）；王還在場上未打完不算。 */
function bossDateKey(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function monthLastDay(now){return new Date(now.getFullYear(),now.getMonth()+1,0).getDate()} /* 當月最後一天動態判定（28/29/30/31 皆可，不寫死） */
function isMonthEndDay(now){return now.getDate()===monthLastDay(now)}
function isYearEndDay(now){return now.getMonth()===11&&isMonthEndDay(now)} /* 最後一個月最後一日：12 月 30 日曆法下 12/30 即年底連打日 */
function bossGate(tier,now){now=now||new Date();ensureBossCycles();let c=S.bossCycle,act=activeBoss(),today=bossDateKey(now);
if(tier==="day")return bossAlreadyDone("day")?{open:false,short:"已挑戰",reason:"今日日王已挑戰，明天再來"}:{open:true,short:"",reason:"可挑戰"};
/* 年底最後一日連打四王：週王當日專屬開放（打完當日週王者視為已挑戰，進月王） */
if(tier==="week"&&isYearEndDay(now)){
if(c.weekDoneDate===today)return{open:false,short:"已挑戰",reason:"年底連打週王已打完，接著打月王"};
if(S.lastBossDay!==now.toDateString())return{open:false,short:"先打日王",reason:"年底最後一日依序連打四王：日王→週王→月王→年王，先打完今日日王"};
if(act&&act.bossTier==="day")return{open:false,short:"日王未打完",reason:"日王還在場上，打完後週王才能點"};
return{open:true,short:"年底連打",reason:"年底連打四王：日王已打完，週王可挑戰"}}
if(bossAlreadyDone(tier))return{open:false,short:"已挑戰",reason:BOSS_TIERS[tier].period+BOSS_TIERS[tier].label+"已挑戰，"+BOSS_TIERS[tier].next+"再來"};
if(tier==="week"){let dow=now.getDay()||7; /* 週一=1 … 週日=7（第七天） */
if(dow!==7)return{open:false,short:"第七天開放",reason:"週王第七天（週日）日王打完後才能點，今天是第"+dow+"天"};
if(S.lastBossDay!==now.toDateString())return{open:false,short:"先打日王",reason:"週王要第七天日王打完後才能點，先打完今日日王"};
if(act&&act.bossTier==="day")return{open:false,short:"日王未打完",reason:"日王還在場上，打完後週王才能點"};
return{open:true,short:"",reason:"第七天日王已打完，週王可挑戰"}}
if(tier==="month"){let last=monthLastDay(now);
if(!isMonthEndDay(now))return{open:false,short:"月底開放",reason:"月王當月最後一天（"+(now.getMonth()+1)+"/"+last+"）週王打完後才能點"};
if(isYearEndDay(now)){ /* 年底連打：月王須當日週王打完後 */
if(c.weekDoneDate!==today)return{open:false,short:"先打週王",reason:"年底連打四王：日王→週王→月王→年王，先打完今日週王"};
if(act&&act.bossTier==="week")return{open:false,short:"週王未打完",reason:"週王還在場上，打完後月王才能點"};
return{open:true,short:"年底連打",reason:"年底連打四王：週王已打完，月王可挑戰"}}
let ym=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
let prevSun=new Date(now);prevSun.setDate(now.getDate()-(now.getDay()%7)); /* 本月最後一個週日 */
let weekDone=(c.weekDoneDate&&c.weekDoneDate.startsWith(ym))||(!c.weekDoneDate&&c.weekDone&&c.weekDone===isoWeekKey(prevSun));
if(!weekDone)return{open:false,short:"先打週王",reason:"月王要當月最後一天週王打完後才能點，本月週王尚未打完"};
if(act&&act.bossTier==="week")return{open:false,short:"週王未打完",reason:"週王還在場上，打完後月王才能點"};
return{open:true,short:"",reason:"當月最後一天且週王已打完，月王可挑戰"}}
/* year */
if(!isYearEndDay(now))return{open:false,short:"年底開放",reason:"年王最後一個月最後一日（12/"+monthLastDay(new Date(now.getFullYear(),11,1))+"，動態判定不寫死）依序連打四王：日王→週王→月王→年王"};
if(!(c.monthDoneDate===today||(!c.monthDoneDate&&c.monthDone===bossKeys(now).month)))return{open:false,short:"先打月王",reason:"年底連打四王：日王→週王→月王→年王，先打完今日月王"};
if(act&&act.bossTier==="month")return{open:false,short:"月王未打完",reason:"月王還在場上，打完後年王才能點"};
return{open:true,short:"年底連打",reason:"年底連打四王：月王已打完，年王可挑戰"}}
/* 打王選單（Zhang 2026-12-23 定案）：日王到年王排一排選單，每王說明什麼日期打、現在能不能打、強度多少 */
function bossDateDesc(tier,now){now=now||new Date();let sun=new Date(now);sun.setDate(now.getDate()+((7-(now.getDay()||7))%7));
let fmt=d=>(d.getMonth()+1)+"/"+d.getDate();
if(tier==="day")return "📅 每天可挑戰一次（今天 "+fmt(now)+"）· 勝階梯升、明天強一點；敗階梯降、明天弱一點";
if(tier==="week")return "📅 每七天一次：第七天（週日 "+fmt(sun)+"）日王打完後才能打 · 強度累積本週日王勝敗";
if(tier==="month")return "📅 每個月最後一天（本月 "+(now.getMonth()+1)+"/"+monthLastDay(now)+"，動態判定）週王打完後才能打 · 強度累積整月勝敗";
return "📅 最後一個月最後一天（12/"+monthLastDay(new Date(now.getFullYear(),11,1))+"，動態判定）月王打完後才能打 · 年底依序連打四王：日王→週王→月王→年王 · 年王是這一年的鏡子"}
function renderBossMenu(){let el=typeof document!=="undefined"&&document.getElementById("bossMenuBody");if(!el||!S)return;
el.innerHTML=["day","week","month","year"].map(t=>{let g=bossGate(t),B=BOSS_TIERS[t];
return `<div style="border:1px solid ${g.open?"#b45309":"#334155"};border-radius:12px;padding:10px;margin:8px 0;${g.open?"":"opacity:.75"}"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${g.open?"👑":"🔒"} ${B.label}</b><span class="small">強度×${bossLadderFactor(t).toFixed(2)}</span></div><div class="small" style="margin:4px 0">${bossDateDesc(t)}</div><div class="small">${g.open?"✅ "+g.reason:"🔒 "+g.reason}</div><button class="gold" style="width:100%;margin-top:6px;${g.open?"":"filter:grayscale(.85)"}" onclick="fightBossFromMenu('${t}')">${g.open?"👑 挑戰"+B.label:"🔒 "+(g.short||"未開放")}</button></div>`}).join("")}
function openBossMenu(){if(!S)return;renderBossMenu();let el=document.getElementById("bossMenu");if(el){el.classList.remove("hidden");el.style.display="flex"}}
function closeBossMenu(){let el=document.getElementById("bossMenu");if(el){el.classList.add("hidden");el.style.display="none"}}
function fightBossFromMenu(tier){let g=bossGate(tier);if(!g.open){toast("🔒 "+g.reason);log("🔒 "+g.reason);renderBossMenu();return}closeBossMenu();fightBoss(tier)}
function updateBossButtons(){if(!S||typeof document==="undefined")return;let hint=document.getElementById("bossMenuHint");
if(hint){let open=["day","week","month","year"].filter(t=>bossGate(t).open);hint.textContent=open.length?open.map(t=>BOSS_TIERS[t].label+"可打").join("·"):"今日已打完"}
let menu=document.getElementById("bossMenu");if(menu&&!menu.classList.contains("hidden"))renderBossMenu()}
function bossLadderFactor(tier){ensureBossCycles();
if(tier==="day")return clamp(1+S.bossLadder*.06+S.corruption/500,.7,2.2);
if(tier==="week")return clamp(1+S.week.maxLadder*.05+(S.week.wins-S.week.losses)*.03+S.bossCycle.weekLadder*.06,.75,2.4);
if(tier==="month")return clamp(1+clamp(S.monthAcc,-20,60)*.015+S.bossCycle.monthLadder*.07,.75,2.6);
return clamp(1+clamp(S.yearAcc,-30,120)*.01+S.bossCycle.yearLadder*.08,.7,3)}
function bossStatusText(){ensureBossCycles();let f=t=>{let g=bossGate(t);return g.open?("可挑戰·強度×"+bossLadderFactor(t).toFixed(2)):("🔒"+g.reason)};
return "👑 日王階梯"+S.bossLadder+"（勝"+S.bossWins+"/敗"+S.bossLosses+"，"+f("day")+"）｜週王"+f("week")+"（本週勝"+S.week.wins+"敗"+S.week.losses+"最高階梯"+S.week.maxLadder+"）｜月王"+f("month")+"（月累積"+S.monthAcc+"）｜年王"+f("year")+"（年累積"+S.yearAcc+"，年王是這一年的鏡子）"}
function activeBoss(){return monsters.find(m=>m.isBoss&&m.hp>0)||null}
function fightBoss(tier){tier=BOSS_TIERS[tier]?tier:"day";if(!S)return;let B=BOSS_TIERS[tier];ensureBossCycles();
if(currentPlace()==="village"){toast("🏠 村莊裡沒有"+B.label+"，先去地圖選單選練功地圖");log(B.label+"在練功地圖等你：先離開村莊前往野外／洞穴／塔再挑戰");render();return}
if(activeBoss()){toast("👑 "+activeBoss().name+"還在場上，先打完這一場");return}
let yearEndChain=tier==="week"&&isYearEndDay(new Date())&&S.bossCycle.weekDoneDate!==bossDateKey(new Date());
if(bossAlreadyDone(tier)&&!yearEndChain){log(B.period+B.label+"已挑戰；"+B.next+"再來，王記得你。");toast(B.period+B.label+"已挑戰，"+B.next+"再來");render();return}
let gate=bossGate(tier);if(!gate.open){log("🔒 "+gate.reason);toast("🔒 "+gate.reason);render();return}
/* 開打即記次（防逃跑刷王）：打輸/逃跑都算，階梯降、王下次弱一點 */
if(tier==="day")S.lastBossDay=bossDoneKey(tier);else{S.bossCycle[tier+"Done"]=bossDoneKey(tier);S.bossCycle[tier+"DoneDate"]=bossDateKey(new Date())}
let lf=bossLadderFactor(tier),sc=autoScale(),defs0=monsterDefenses(S.lv,"tower"),scDef=autoScaleDef(),adapt=rollMonsterAdaptation(true,false);
let subKeys=Object.keys(ELEMS).filter(k=>k!==S.mapElem);
let boss={x:clamp(heroPos.x+2.6,-5,5),y:clamp(heroPos.y-1.2,-4,4),tx:heroPos.x+2.6,ty:heroPos.y-1.2,
elem:S.mapElem,sub:subKeys[ri(0,subKeys.length-1)],lv:S.lv,tier:currentTierType(),physDef:defs0.physDef*scDef*1.25*(adapt.key==="guard"?1+.35*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1),magDef:defs0.magDef*scDef*1.25*(adapt.key==="guard"?1+.35*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1),adapt,
name:B.label,shape:"dragon",asset:bossAsset(),color:"#b91c1c",belly:"#fecaca",scale:B.scale,elite:true,mutant:false,
wl:worldline(),defRed:clamp(evoDefRed()+(adapt.key==="guard"?.06*adapt.power:0),0,.35),evoP:evoPressure(),debuff:true,scaleMul:sc,scaleDmg:autoScaleDmg(),
dmgMul:1,rewardMul:1,dropMul:wlEffect().drop,labelDy:0,critMul:rnd(1.6,2.3),isBoss:true, /* 王爆擊倍率浮動，血過半才爆 */bossTier:tier,bossLadderF:lf,bossTicks:0,bossEnraged:false,bossDebuffActive:false,bossDebuffUntilTick:0,bossHealed:false};
/* 王血=玩家平均每下傷害×目標下數×階梯強度開根號：遇強則強（面板高王更厚）、遇弱則弱（面板低王更薄）。
   階梯倍率取0.35次方是實測校準：連勝累積 lf 可達2.2（週王滿階梯/年王年累積封頂），
   全額乘血+根號乘傷+固定狂暴門檻會讓連勝玩家必輸（挑戰區間破裂），取次方後強度仍隨勝敗走、但不打不贏。 */
let avgDmg=expectedPlayerDamage(boss); /* 王血依技能輪替＋連擊期望傷害縮放 */
boss.max=Math.max(50,Math.round(avgDmg*B.hits*Math.pow(Math.max(lf,.25),.35)*wlEffect().hp*(adapt.key==="thick"?1+.22*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1)));boss.hp=boss.max;
boss.bossEnrageTick=Math.round(B.hits*2.6*Math.sqrt(Math.max(lf,1))); /* 狂暴門檻隨階梯延後：連勝王更厚給更久，勝敗各半拖太久仍狂暴 */
 /* 王傷=玩家生命池比例×階梯強度0.15次方，防禦/閃避/護盾/補血都能減壓；弱玩家王傷同步變弱 */
boss.bossDmg=Math.max(1,(S.maxhp+shieldMax())*B.dmgPct*Math.pow(Math.max(lf,.25),.15)*clamp(1-def()/400,.55,1)*(adapt.key==="striker"?1+.22*adapt.power:adapt.key==="slow"?1-.12*adapt.power:1)); /* 王傷不吃autoScaleDmg：面板高王血已變厚，再放大王傷會懲罰強玩家勝率反低於弱玩家 */
monsters=[boss];dying=[];heroTarget=boss;
bossBubble(B.icon+" "+B.label+"：又是你們來打我。"+(sc>1.08?"你變強了，我也變強。":sc<.92?"你還弱，我收著打。":""),3400);
shakeUntil=Date.now()+450;beep(98,.5,"sawtooth",.09);burst(boss.x,boss.y,"#ef4444",36);
log(B.label+"登場（主屬性"+ELEMS[boss.elem]+"，副屬性 ?，血量"+boss.max+"，階梯強度×"+lf.toFixed(2)+"，"+autoScaleText(sc)+(B.atkDown?"，會釋放降攻擊"+Math.round(B.atkDown*100)+"%/降防禦"+Math.round(B.defDown*100)+"%/降屬性"+Math.round(B.elemDown*100)+"%，血過半回血"+Math.round(B.healPct*100)+"%":"")+"，"+monsterCritText(boss)+"）：「又是你們來打我。」公告歸公告，牠不一定出公告的招。");
celebrate(B.icon+" "+B.label+"登場！");save();render()}
function bossRetaliate(m){let B=BOSS_TIERS[m.bossTier]||BOSS_TIERS.day;m.bossTicks=(m.bossTicks||0)+1;
if(B.atkDown&&(m.bossTicks-1)%BOSS_DEBUFF_PERIOD===0)bossCastDebuff(m); /* 開打即釋放，之後每20 tick再釋放 */
if(m.bossDebuffActive&&m.bossTicks>=(m.bossDebuffUntilTick||0)){m.bossDebuffActive=false;log(B.label+"的降攻/降防/降屬性結束，面板恢復；王會再釋放")}
if(m.bossTicks%16===0){let lines=["我有"+ELEMS[m.elem]+"啊，只是帶"+ELEMS[m.sub]+"。","公告歸公告，我不一定出公告的招。","又是你們來打我，記性我可好得很。",autoScale()>1.08?"你變強了，我也變強。":"你還弱，我收著打。"];
bossBubble(B.icon+" "+B.label+"："+lines[(m.bossTicks/16-1)%lines.length],2600)}
if(m.bossTicks>(m.bossEnrageTick||B.hits*3)&&!m.bossEnraged){m.bossEnraged=true;bossBubble(B.icon+" "+B.label+"：拖太久了，我要認真了！",3000);log(B.label+"狂暴：拖太久，王傷害開始上升")}
if(Math.random()<clamp(dodgeChance()-((m.adapt&&m.adapt.key==="accurate")?.12*m.adapt.power:0),0,.25)){addFloat(heroPos.x,heroPos.y,"閃避！","#a7f3d0");return}
let enrage=m.bossEnraged?1+(m.bossTicks-(m.bossEnrageTick||B.hits*3))*.02:1;
let bd=activeBossDebuff(),hurt=m.bossDmg*rnd(.85,1.15)*enrage*(bd?1+bd.defDown:1); /* 降防禦生效中王傷同步放大 */
let cr=rollMonsterCrit(m); /* 王滿血不爆擊，血過半隨機爆擊（浮動倍率） */
if(cr.crit){hurt*=cr.mul;addFloat(heroPos.x,heroPos.y,"💥"+B.label+"爆擊 -"+Math.round(hurt),"#f87171");shakeUntil=Date.now()+350;beep(110,.2,"sawtooth",.07);
log("💥 "+B.label+"血過半爆擊！傷害 "+Math.round(hurt)+"（爆擊率"+Math.round(cr.rate*100)+"%、倍率×"+cr.mul.toFixed(1)+"浮動，補血固定區間可能補不回來，護盾先擋）")}
damageHero(hurt,clamp(({day:.20,week:.25,month:.30,year:.35}[m.bossTier]||.20)+((m.adapt&&m.adapt.key==="breaker")?.18*m.adapt.power:0),0,.50))}
function bossResolve(m,win){let tier=m.bossTier||"day",B=BOSS_TIERS[tier]||BOSS_TIERS.day,lf=m.bossLadderF||1;
m.bossDebuffActive=false;monsters=monsters.filter(x=>x!==m);heroTarget=null; /* 王戰結束debuff解除，面板恢復 */
if(win){dying.push({...m,hp:0,deathAt:Date.now()});heroAnim.victoryAt=Date.now();celebrate("🏆 擊敗"+B.label+"！");
let coins=Math.round((B.coins+S.lv*(tier==="day"?0:tier==="week"?30:tier==="month"?80:250)+Math.max(0,S.bossLadder)*(tier==="day"?20:0))*lf);
let exp=Math.round(6*S.lv*B.expK*lf*calendarExpMul()*expGainMul(S.lv)); /* 週末假日王經驗也×2 */S.coins+=coins;session.coins+=coins;
let mat=ELEM_MAT[m.elem]||"木材",matN=tier==="day"?2:tier==="week"?6:tier==="month"?15:40;S.bag[mat]=(S.bag[mat]||0)+matN;
S.elem[m.elem]=(S.elem[m.elem]||0)+B.expK*.2;gainBehavior(B.expK*.5);
gainEquipProg(B.expK*.5).forEach(u=>log("裝備靠擊殺成長："+({weapon:"武器",armor:"防具",shield:"盾牌",acc:"飾品"}[u.k])+" +"+u.up));
checkFusions();gainExp(Math.round(exp*catchUpMul())); /* 王經驗同吃動態追趕 */
if(tier==="day"){S.bossLadder=clamp(S.bossLadder+1,-5,20);S.bossWins++;S.week.wins++;S.week.maxLadder=Math.max(S.week.maxLadder,S.bossLadder);S.monthAcc++;S.yearAcc++;S.corruption=clamp(S.corruption-1,0,100);S.prosperity=clamp(S.prosperity+.5*prosperityMul(),0,100)}
else{S.bossTierStats[tier].wins++;S.bossCycle[tier+"Ladder"]=clamp(S.bossCycle[tier+"Ladder"]+1,-5,20);
S.corruption=clamp(S.corruption-(tier==="week"?3:tier==="month"?6:12),0,100);S.prosperity=clamp(S.prosperity+(tier==="week"?1.5:tier==="month"?3:6)*prosperityMul(),0,100)}
bossBubble(B.icon+" "+B.period+"你打贏，我"+B.next+"強一點！",3200);
log("打贏"+B.label+"！王說：「"+B.period+"你打贏，我"+B.next+"強一點」獎勵 遊戲幣+"+coins+"、經驗+"+exp+"、"+mat+"+"+matN+"；勝敗累積進週／月／年王。")}
else{heroAnim.deathAt=Date.now();S.hp=Math.max(1,Math.round(S.maxhp*.3));S.shieldVal=0;
if(tier==="day"){S.bossLadder=clamp(S.bossLadder-1,-5,20);S.bossLosses++;S.week.losses++;S.monthAcc--;S.yearAcc--;S.corruption=clamp(S.corruption+1,0,100)}
else{S.bossTierStats[tier].losses++;S.bossCycle[tier+"Ladder"]=clamp(S.bossCycle[tier+"Ladder"]-1,-5,20);
S.corruption=clamp(S.corruption+(tier==="week"?2:tier==="month"?4:8),0,100)}
bossBubble(B.icon+" "+B.period+"你打輸，我"+B.next+"弱一點。",3200);
log("打輸"+B.label+"。王說：「"+B.period+"你打輸，我"+B.next+"弱一點」；我有"+ELEMS[m.elem]+"啊，只是帶"+ELEMS[m.sub]+"。")}
S.chronicle.push(new Date().toDateString()+" "+B.label+(win?"勝":"敗"));spawn();save();render()}
function abandonBossIfAny(reason){let b=activeBoss();if(!b)return;log("🏃 "+reason+"離開王戰：視同打輸，"+(BOSS_TIERS[b.bossTier]||BOSS_TIERS.day).label+"階梯降，下次弱一點");bossResolve(b,false)}
function offline(){let hrs=clamp((Date.now()-S.last)/3600000,0,12);if(hrs<.05){pendingOffline=false;return}pendingOffline=false; /* 先解除保留，結算後 save 才把 last 更新到現在，防重複結算 */
if(currentPlace()==="village"){decayEvo(hrs*60);S.hp=S.maxhp;S.shieldVal=shieldMax();S.prosperity=clamp(S.prosperity+Math.min(2,hrs*.2)*prosperityMul(),0,100);updateWorldline(hrs*60);
log("離線結算：你在諸天中樞村莊休息約"+hrs.toFixed(1)+"小時，生命全滿、繁榮微升；村莊不打怪，要掛機收益先去練功地圖。");
$("offlineBody").innerHTML=`你不在的 <b>${hrs.toFixed(1)} 小時</b>，角色在諸天中樞村莊休息：生命全滿、村民守著村莊、世界照樣演化。<br>🌍 生態報告：${wlEffectText()}、腐敗 ${S.corruption.toFixed(0)}、繁榮 ${S.prosperity.toFixed(0)}。<br><span class="small">村莊是休息與傳送的地方；要離線掛機收益，離開前先去地圖選單選一張練功地圖。</span>`;
$("offlineModal").classList.remove("hidden");save();return}
let totalMins=Math.floor(hrs*60),mins=totalMins,m=MAPS[S.map],avgLv=(m.lvMin+m.lvMax)/2,wle=wlEffect();
let weight=clamp(1+(avgLv-S.lv)*.25,.05,2)+wle.elite*.5; /* 與在線擊殺權重同式（精英期望值） */
let hp=S.hp,shield=clamp(S.shieldVal||0,0,shieldMax()),kFloat=0,coins=0,exp=0,retreat=false,healCasts=0,shieldCasts=0,shieldAbsorbed=0,healTotal=0,lsTotal=0;
let elemGain=0,equipGain=0,learnGain=0,matGain=0,woodGain=0,specialGain=0,coreGain=0,equipUps=[];
/* 離線同擊殺率、所有獲取減半（Zhang 2026-12-23 拍板）：
   擊殺率用在線同模型估（攻擊/怪血含反演化變厚→擊殺秒數，上限20隻/分=炎塔實測量級），
   不再舊版每分鐘0.3~2隻；經驗/遊戲幣/材料/屬性/裝備進度/技能學習一律在線一半，
   不吃商城加倍（加倍離線停表）。輔助補血/護盾維持與在線同頻率子步模擬。 */
let tierType=currentTierType(),tm=rewardTierMul(tierType),gm=growthTierMul(tierType),defs0=monsterDefenses(avgLv+3,tierType),defs={physDef:defs0.physDef*autoScaleDef(),magDef:defs0.magDef*autoScaleDef()}; /* 離線同遇強則強縮放；掉落tm、成長gm（拿掉階級疊乘） */
function offlineKpm(){let hypo={tier:tierType,elem:S.mapElem,sub:null,physDef:defs.physDef,magDef:defs.magDef,defRed:evoDefRed()};
let mobHp=Math.max(monsterBaseHp(avgLv+3,tierType)*wle.hp*(1+wle.elite*.55+wle.mutant*.18)*evoHpMul()*autoScale(),expectedPlayerDamage(hypo)*tierOf(tierType).hits*(1+wle.elite*.55+wle.mutant*.18));
let _orot=rotationSkills(hypo),_oavg=_orot.reduce((a,sk)=>a+damageVsMonster(hypo,sk,1.025),0)/_orot.length;let hits=Math.max(1,mobHp/Math.max(1,_oavg)); /* 離線擊殺率含中/高階技能平均傷害 */
let ap=adaptationProfile(),adaptMul=ap.overall<.9?1.04:1-.06*ap.intensity;return clamp(60/(2+.9*hits/(1+extraStrikeChance()*.6))*.89*.93*adaptMul,.3,tierType==='tower'?7:tierType==='cave'?10:15)} /* A案+隨機反制適應離線期望值 */ /* 走位2秒＋分級擊殺率上限，離線不比在線快 */
let healPct=(typeof smartHealThreshold==="function"?smartHealThreshold().pct:((S.auto&&S.auto.healPct)||50)/100),shieldPct=((S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50)/100;
let projLv=S.lv,projExp=S.exp;function offlineProjLv(){while(projExp>=expNeed(projLv)){projExp-=expNeed(projLv);projLv++}return projLv}
for(let i=0;i<totalMins&&!retreat;i++){let kk=offlineKpm()*(0.85+Math.random()*.3);kFloat+=kk;
let _plv=offlineProjLv(),aR=offlineGainRatio(_plv),eR=offlineExpRatio(_plv); /* D方案：50級前全獲取1.0/經驗1.8，跨50逐分鐘切回減半 */
coins+=kk*rnd(3,8)*avgLv*m.rewardMul*wle.drop*tm*aR;
let _expGain=kk*6*eR*avgLv*m.rewardMul*wle.drop*gm*catchUpMul(_plv)*expGainMul(_plv); /* 揮刀經驗離線以預期下數結算，節奏與D方案模擬不變 */exp+=_expGain;projExp+=_expGain; /* 不吃商城/日曆加倍；動態追趕同適用 */
let eg=kk*weight*1.35*aR*gm*evoElemMul();coreGain+=kk*evoCoreChance(); /* 離線高壓紅利同式：元素倍率＋演化核心期望值 */lg=kk*Math.sqrt(weight)*aR*gm*learnMul();elemGain+=eg;learnGain+=lg;equipGain+=kk*weight*aR*gm;
S.elem[S.mapElem]+=eg; /* 屬性逐分鐘入帳，攻擊力隨離線累積成長、擊殺率跟著變（同在線）；技能學習結算後依怪等級階級入帳 */
matGain+=kk*aR*tm;woodGain+=kk*.4*aR*tm;if(S.inWorld)specialGain+=kk*.3*aR*tm;
gainBehavior(kk*gm*aR);
equipUps=equipUps.concat(gainEquipProg(kk*weight*aR*gm));
gainEvo(kk);decayEvo(1); /* 離線殺怪同樣累積反演化壓力、同時衰減 */
let healAmt=healAmount(),shieldAmt=shieldAmount();
let _ap=adaptationProfile(),danger=Math.max(0,(((avgLv+3)*MON_DMG_COEF+S.corruption*.05)*m.dmgMul*wle.dmg*autoScaleDmg()*(1+wle.elite*.25+wle.mutant*.15)*1.075*1.09*(_ap.overall<.9?.94:1+.10*_ap.intensity))-def()*.4*.925) /* 戰鬥能力+3級＋A案＋隨機反制適應期望值 */*(1+Math.max(0,m.lvMin-S.lv-5)*.15)*(1-dodgeChance())*1.05; /* 全怪爆擊期望值（平均爆擊率約6%×倍率約1.85） */ /* 敏捷閃避期望值 */ /* 越級離線掛機危險放大，撐不住仍撤退 */
let _mobHp=monsterBaseHp(avgLv,tierType)*wle.hp*(1+wle.elite*.55+wle.mutant*.18)*evoHpMul()*autoScale(),lsPerMin=kk*_mobHp*LIFE_STEAL_RATE*LIFE_STEAL_CHANCE; /* 離線吸血期望值：40%觸發×一成吸血 */
for(let s=0;s<20;s++){let _ls=Math.min(lsPerMin/20,Math.max(0,S.maxhp-hp));hp+=_ls;lsTotal+=_ls;let hurt=danger*1.1, /* 反擊率38%離線同步 */pierce=hurt*(.15+.05*_ap.intensity),rest=hurt-pierce,absorbed=Math.min(shield,rest);shield-=absorbed;shieldAbsorbed+=absorbed;hp-=pierce+(rest-absorbed); /* A案破盾15%期望值 */
if(s%7===0&&shield<shieldMax()*shieldPct){shield=Math.min(shieldMax(),shield+shieldAmt);shieldCasts++}
if(hp<S.maxhp*healPct){let _b=hp;hp=Math.min(S.maxhp,hp+healAmt);healTotal+=hp-_b;healCasts++}
if(hp<=1){retreat=true;mins=i+1;break}}}
if(retreat)decayEvo(totalMins-mins); /* 撤退後剩餘離線時間壓力自然衰減 */
let k=Math.floor(kFloat);coins=Math.round(coins);exp=Math.round(exp);
let mat=ELEM_MAT[S.mapElem]||"木材",matN=Math.floor(matGain),woodN=Math.floor(woodGain),specialN=Math.floor(specialGain);
S.hp=retreat?Math.round(S.maxhp*.3):Math.max(1,Math.round(hp));S.mp=mpMax(); /* 離線吸魔補滿 */S.shieldVal=retreat?0:Math.round(shield);if(retreat){S.inWorld=false;S.atVillage=true;monsters=[];dying=[];spawn()}
S.coins+=coins;S.kills+=k; /* 屬性/學習已逐分鐘入帳，不重複加 */
gainSkillLearn(S.mapElem,skillTierOfMonsterLv(Math.round(avgLv)),learnGain,"離線打怪"); /* 離線學習減半已含在learnGain，階級依地圖平均怪等級 */
["重擊","重矢","能量球","盾擊"].forEach(sk=>S.skills[sk]=(S.skills[sk]||0)+Math.floor(k/4*gm*offlineGainRatio())); /* 基礎招熟練依D方案比例均分 */
let coreN=Math.floor(coreGain)+(Math.random()<(coreGain%1)?1:0);if(coreN)S.bag["演化核心"]=(S.bag["演化核心"]||0)+coreN;
if(matN)S.bag[mat]=(S.bag[mat]||0)+matN;if(woodN)S.bag["木材"]=(S.bag["木材"]||0)+woodN;
if(specialN){let sp=curWorld().special;S.special[sp]=(S.special[sp]||0)+specialN}
checkFusions();
S.corruption=clamp(S.corruption+Math.min(1.2,hrs*.1),0,100);updateWorldline(hrs*60);
let eff10=mins>0?Math.round(exp/mins*10):0,coin10=mins>0?Math.round(coins/mins*10):0;
let awakenUps=equipUps.filter(u=>u.awaken);awakenUps.forEach(u=>{if(S.chronicle)S.chronicle.push(new Date().toDateString()+" 裝備覺醒 "+u.name)});
let upText=(equipUps.length?"裝備升級 "+equipUps.length+" 次（"+equipUps.slice(-4).map(u=>EQUIP_LABEL[u.k]+"+"+u.up).join("、")+(equipUps.length>4?"…":"")+"）":"裝備未升級")+(awakenUps.length?"；✦裝備覺醒進階 "+awakenUps.map(u=>"「"+u.from+"」→「"+u.name+"」").join("、"):"");
if(!S.offHist)S.offHist=[];S.offHist.unshift({t:new Date().toLocaleString(),hrs:+hrs.toFixed(1),kills:k,coins,exp,retreat});S.offHist=S.offHist.slice(0,5);
log("離線結算（擊殺率同在線、"+offlineRatioText()+"、不吃商城/日曆加倍、逐分鐘模擬上限12小時）：約"+hrs.toFixed(1)+"小時、擊殺"+k+"、遊戲幣+"+coins+"、經驗+"+exp+"、"+ELEMS[S.mapElem]+"屬性+"+elemGain.toFixed(1)+"、裝備進度+"+equipGain.toFixed(1)+"（"+upText+"）、技能學習+"+learnGain.toFixed(1)+ "、"+mat+"+"+matN+(coreN?"、💎演化核心+"+coreN+"（高壓紅利）":"")+"、吸血約+"+Math.round(lsTotal)+"、輔助補血與護盾與在線同頻率運作"+(retreat?"；撐不住撤退回村，只結算到撤退前":"")+"。生態報告：演化不分日夜，腐敗上升有上限。");gainExp(exp,false);
$("offlineBody").innerHTML=`你不在的 <b>${hrs.toFixed(1)} 小時</b>，世界照樣演化（擊殺率同在線、${offlineRatioText()}、不吃商城/日曆加倍）：<br>⚔️ 擊殺 ${k}　🪙 遊戲幣 +${coins}　✨ 經驗 +${exp}<br>🌈 ${ELEMS[S.mapElem]}屬性累積 +${elemGain.toFixed(1)}　🗡️ 裝備進度 +${equipGain.toFixed(1)}（${upText}）<br>✨ 技能學習 +${learnGain.toFixed(1)}　🎒 ${mat} +${matN}${coreN?"　💎演化核心 +"+coreN+"（高壓紅利）":""}${woodN?"、木材 +"+woodN:""}${specialN?"、"+curWorld().special.replace("諸天特產·","")+"特產 +"+specialN:""}<br>🕊️ 輔助補血與🛡️護盾與在線同頻率運作（剩護盾 ${Math.round(S.shieldVal)}/${shieldMax()}）${evoText()?"　"+evoText():""}<br>📊 平均效率：經驗 ${eff10}／10分、遊戲幣 ${coin10}／10分${retreat?'<br><span class="warn">⚠️ 這張地圖撐不住，角色撤退回村，收益只結算到撤退前。先把裝備與補血門檻調好再掛。</span>':""}<br>🌍 生態報告：${wlEffectText()}、腐敗 ${S.corruption.toFixed(0)}（離線上升有上限）、繁榮 ${S.prosperity.toFixed(0)}、地圖主屬性 ${ELEMS[S.mapElem]}${S.announced?"、公告：明天可能翻轉為"+ELEMS[S.tomorrowElem]:""}。<br><span class="small">王記得你，村民也守了一夜。回來先看這張，再決定今天怎麼打。</span>`;
$("offlineModal").classList.remove("hidden");save()}
function build(k){if(typeof buildFeature==="function"){buildFeature(k);return}toast("🏡 村莊建設系統載入中")}
function price(mat,mode){let base={"木材":5,"火晶":18,"冰晶":20,"毒囊":22,"雷核":30,"風羽":16,"水珠":15,"土核":14,"金砂":28,"木心":17,"光塵":34,"日晶":38,"月華":36,"暗影碎片":32,"闇晶":42,"黑魂":44,"混沌碎片":48,"演化核心":300}[mat]||10;let seed=new Date().getDate()+mat.length*7,p=base*(0.8+((seed*37)%50)/100)*(typeof featureSupplyMul==="function"?featureSupplyMul(mat,mode):1);
/* 魅力：商人買價折扣、賣價加成 */if(S&&mode==="buy")p*=1-charismaDisc();else if(S&&mode==="sell")p*=1+charismaDisc()/2;
return Math.max(1,Math.round(p))}
function trade(mat,buy){if(!S)return;if(!S.graduated){log("市場尚未開放：先打後商，10級新手畢業後開放。");render();return}
let p=price(mat,buy?"buy":"sell");if(buy){if(S.coins<p)return log("遊戲幣不足");S.coins-=p;S.bag[mat]++}else{if(!S.bag[mat])return log("沒有可賣材料");S.bag[mat]--;S.coins+=p}
log((buy?"買入":"賣出")+mat+"，影子交易所成交 "+p+" 幣（系統補貨錨定，商人無法囤貨壟斷"+(charismaDisc()>0?"；魅力"+effStat(5).toFixed(0)+"商人優惠"+Math.round(charismaDisc()*100)+"%":"")+"）");save()}
let teleportFlashUntil=0,teleportBanner="";
function teleportFx(banner,color){teleportFlashUntil=Date.now()+900;teleportBanner=banner;
heroPos.x=PORTAL.x+1.2;heroPos.y=PORTAL.y+1.2;patrol.x=heroPos.x;patrol.y=heroPos.y;stopHeroMotion()
burst(PORTAL.x,PORTAL.y,color,40);burst(heroPos.x,heroPos.y,"#c084fc",30);
fx.push({kind:"ring",x:PORTAL.x,y:PORTAL.y,t0:Date.now(),color});
fx.push({kind:"ring",x:heroPos.x,y:heroPos.y,t0:Date.now()+150,color:"#c084fc"})}
/* 回諸天中樞村莊：房屋、村民、廣場、傳送門；不是練功地圖（Zhang 定案） */
function goVillage(){if(!S)return;
if(currentPlace()==="village"){toast("🏠 已在諸天中樞村莊");return}
abandonBossIfAny("回村莊");
let fromWorld=S.inWorld;S.inWorld=false;S.atVillage=true;monsters=[];dying=[];spawn();
document.body.dataset.world="village";teleportFx("🏠 諸天中樞村莊","#7dd3fc");
celebrate("🏠 回到諸天中樞村莊");
let msg=fromWorld?"🌀 已帶著白名單特產回到諸天中樞村莊：房屋、村民、廣場都在這裡。點傳送門可再前往"+selectedWorld().name+"，點地圖選單選預設世界或練功地圖。":"🏠 已回到諸天中樞村莊休息。點傳送門前往"+selectedWorld().name+"，點地圖選單選預設世界或練功地圖打怪。";
log(msg);toast(msg);save();render();draw()}
/* 傳送門連村莊↔預設世界（基本屬性十一界＋星砂）；世界頁/地圖選單可直接選世界傳送。
   聲望與居民委託各世界獨立：切換時把目前世界的存回 worldRep/worldRepQuest，再載入目標世界的。 */
function stashWorldState(){if(!S.worldRep)S.worldRep={};if(!S.worldRepQuest)S.worldRepQuest={};
S.worldRep[S.worldId]=S.rep||0;S.worldRepQuest[S.worldId]=S.repQuest}
function enterWorld(id){if(!S)return;
if(!id){if(currentPlace()==="world"){goVillage();return}id=S.selectedWorldId||S.worldId||"star"}
let w=presetWorld(id);
if(currentPlace()==="world"&&S.worldId===w.id){goVillage();return}
abandonBossIfAny("傳送離開");
stashWorldState();S.worldId=w.id;S.selectedWorldId=w.id;
S.rep=(S.worldRep&&S.worldRep[w.id])||0;
S.repQuest=(S.worldRepQuest&&S.worldRepQuest[w.id])||{day:"",done:0,active:null,offer:null,cooldownUntil:0,completed:0};
S.inWorld=true;S.atVillage=false;S.mapElem=w.elem;monsters=[];dying=[];spawn();
document.body.dataset.world=w.id;teleportFx(w.icon+" "+w.name,ELEM_COLOR[w.elem]||"#facc15");
celebrate(w.icon+" 傳送完成："+w.name);
let msg=w.icon+" 已傳送進預設世界「"+w.name+"」："+w.desc+"，特產"+w.special.replace("諸天特產·","")+"、聲望獨立計算（目前 "+S.rep+"）。再點傳送門回諸天中樞村莊。";
if(typeof recordDex==="function")recordDex("worlds",w.name);log(msg);toast(msg);save();render();draw()}
function randomPresetWorld(){if(!S)return;let pool=PRESET_WORLDS.filter(w=>!(S.inWorld&&w.id===S.worldId));
enterWorld(pool[ri(0,pool.length-1)].id)}
function usePortal(){if(!S){toast("先建立人物，再使用諸天中樞傳送門");return}
burst(PORTAL.x,PORTAL.y,"#c084fc",26);burst(heroPos.x,heroPos.y,"#7dd3fc",18);
fx.push({kind:"ring",x:PORTAL.x,y:PORTAL.y,t0:Date.now(),color:"#c084fc"});
beep(523,.12,"sine",.05);setTimeout(()=>beep(784,.14,"sine",.05),110);setTimeout(()=>beep(1047,.2,"triangle",.06),230);
if(currentPlace()==="training")goVillage();else enterWorld()}
/* 居民委託制聲望（Zhang：點幫助居民直接給聲望可刷，改任務制）：
   交材料／擊殺指定屬性怪／花遊戲幣修繕，完成才給聲望；
   完成後冷卻 30 分鐘、每日上限（聲望解鎖提高），放棄冷卻 10 分鐘防刷委託。 */
const REP_COOLDOWN_MS=30*60000,REP_ABANDON_MS=10*60000;
function repDailyCap(){return S.rep>=400?10:S.rep>=100?7:5}
function repReward(){return (S.rep>=400?20:S.rep>=100?15:10)+repBonus()} /* 魅力聲望加成 */
function repDiscount(){return S.rep>=200?.8:1}
function ensureRepQuest(){if(!S.repQuest)S.repQuest={day:"",done:0,active:null,offer:null,cooldownUntil:0,completed:0};
let today=new Date().toDateString(),q=S.repQuest;
if(q.day!==today){q.day=today;q.done=0;if(q.cooldownUntil<Date.now())q.cooldownUntil=0}
/* 修復舊委託：擊殺屬性不在本世界怪池就換成本世界屬性，進度保留，不用放棄等冷卻 */
[q.active,q.offer].forEach(c=>{if(c&&c.type==="kill"&&!worldQuestElems().includes(c.elem)){let oldElem=ELEMS[c.elem]||c.elem,eks=worldQuestElems();c.elem=eks[((q.completed||0)+(q.done||0))%eks.length];c.title="居民委託：驅逐"+ELEMS[c.elem]+"屬性怪物";c.desc="在"+curWorld().name+"擊殺指定屬性怪物（接取後計算），保護居民聚落。";log("📜 委託更正："+curWorld().name+"沒有"+oldElem+"屬性怪物，委託改為驅逐"+ELEMS[c.elem]+"屬性怪物，進度保留。")}})
if(!q.active&&!q.offer&&q.done<repDailyCap()&&Date.now()>=q.cooldownUntil)q.offer=genCommission();
return q}
function genCommission(){let seed=[...new Date().toDateString()].reduce((a,c)=>a+c.charCodeAt(0),0)+(S.repQuest.done||0)*7+(S.repQuest.completed||0)*13;
let type=["mat","kill","coins"][seed%3],lv=S.lv||1,disc=repDiscount();
let w=curWorld();
if(type==="mat"){let mats=Object.values(ELEM_MAT),mat=seed%2?ELEM_MAT[w.elem]:mats[seed%mats.length]; /* 一半出本世界屬性材料 */
return{type,mat,need:Math.max(1,Math.round((3+Math.floor(lv/5))*disc)),progress:0,title:"居民委託：收集"+mat,desc:w.name+"居民需要材料修補結界，交付材料換取信任。"}}
if(type==="kill"){let eks=worldQuestElems(),elem=eks[seed%eks.length];/* 只出本世界怪池有的屬性，委託保證可完成 */
return{type,elem,need:8+Math.floor(lv/3),progress:0,title:"居民委託：驅逐"+ELEMS[elem]+"屬性怪物",desc:"在"+w.name+"擊殺指定屬性怪物（接取後計算），保護居民聚落。"}}
return{type,need:Math.round((100+lv*20)*disc),progress:0,title:"居民委託：出資修繕聚落",desc:"花遊戲幣修繕"+w.name+"的房屋與傳送陣基座。"}}
function commissionText(c){if(!c)return"";
if(c.type==="mat")return c.title+" ×"+c.need+"（背包現有 "+(S.bag[c.mat]||0)+"）";
if(c.type==="kill")return c.title+" "+Math.min(c.progress||0,c.need)+"/"+c.need+" 隻";
return c.title+"："+c.need+" 遊戲幣（現有 "+S.coins+"）"}
function acceptCommission(){if(!S)return;let q=ensureRepQuest();
if(!S.inWorld){toast("先傳送進預設世界「"+curWorld().name+"」，才能接居民委託");log("居民委託需在預設世界接取：先用傳送門或世界頁進入"+curWorld().name);save();return}
if(q.active){toast("已有進行中的委託，先完成或放棄");return}
if(q.done>=repDailyCap()){toast("今日委託已達上限 "+repDailyCap()+" 件，明天再來");return}
if(Date.now()<q.cooldownUntil){toast("居民委託冷卻中，還要 "+Math.ceil((q.cooldownUntil-Date.now())/60000)+" 分鐘");return}
if(!q.offer)q.offer=genCommission();
q.active=q.offer;q.offer=null;if(q.active.type==="kill"){monsters=[];dying=[];spawn()}log("📜 接取"+commissionText(q.active)+"（完成獎勵聲望+"+repReward()+"）");toast("已接取委託："+q.active.title);save()}
function completeCommission(){if(!S)return;let q=ensureRepQuest(),c=q.active;
if(!c){toast("沒有進行中的委託");return}
if(!S.inWorld){toast("回"+curWorld().name+"交付委託");return}
if(c.type==="mat"){if((S.bag[c.mat]||0)<c.need){toast("材料不足："+c.mat+" 需要 "+c.need+"，現有 "+(S.bag[c.mat]||0));log("委託交付失敗："+c.mat+"不足，不給聲望");save();return}S.bag[c.mat]-=c.need}
else if(c.type==="coins"){if(S.coins<c.need){toast("遊戲幣不足：需要 "+c.need);log("委託交付失敗：遊戲幣不足，不給聲望");save();return}S.coins-=c.need}
else if((c.progress||0)<c.need){toast("擊殺進度未滿："+(c.progress||0)+"/"+c.need);return}
let before=S.rep,gain=repReward();S.rep+=gain;if(S.worldRep)S.worldRep[S.worldId]=S.rep;S.stats[5]+=0.1;q.done++;q.completed=(q.completed||0)+1;q.active=null;q.cooldownUntil=Date.now()+REP_COOLDOWN_MS;
let unlock=before<30&&S.rep>=30?"🎉 解鎖世界商店（聲望30）":before<100&&S.rep>=100?"🎉 解鎖勢力委託：每日上限7、獎勵聲望15（聲望100）":before<200&&S.rep>=200?"🎉 解鎖居民信任：委託與世界商店八折（聲望200）":before<400&&S.rep>=400?"🎉 解鎖世界貴賓：每日上限10、獎勵聲望20（聲望400）":"";
log("📜 委託完成："+curWorld().name+"聲望+"+gain+"（目前 "+S.rep+"，今日 "+q.done+"/"+repDailyCap()+"，下一件冷卻30分鐘）"+(unlock?" "+unlock:""));
toast("委託完成，聲望+"+gain+(unlock?" "+unlock:""));beep(880,.15,"triangle",.06);save()}
function abandonCommission(){if(!S)return;let q=ensureRepQuest();if(!q.active)return;
log("放棄委託「"+q.active.title+"」，冷卻10分鐘後才有新委託（防刷委託）");q.active=null;q.offer=null;q.cooldownUntil=Date.now()+REP_ABANDON_MS;save()}
function buyWorldShop(){if(!S)return;
let w=curWorld();
if(S.rep<30){toast(w.name+"世界商店需聲望30解鎖（目前 "+S.rep+"）");return}
if(!S.inWorld){toast("世界商店在"+w.name+"內，先傳送進入");return}
let cost=Math.round(200*repDiscount()*(1-charismaDisc()));
if(S.coins<cost){toast("遊戲幣不足："+w.special+"需要 "+cost+" 幣");return}
S.coins-=cost;S.special[w.special]=(S.special[w.special]||0)+1;
log("世界商店：以 "+cost+" 幣買入"+w.special+"×1（"+w.name+"聲望"+S.rep+(repDiscount()<1?"，居民信任八折":"")+"）");save()}
