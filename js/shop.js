/* 商城（Zhang 定案：只賣外觀與練級道具，遊戲幣購買、無真現金）
   外觀買了實際換上：人物光環/配件、武器特效顏色、稱號顯示在頭頂。
   練級道具限時加成、不疊加同類、價格隨等級走，後期不會變免費。
   Zhang 定案：離線掛機不吃加倍、加倍時間離線停止（只扣線上時間）；
   每種加倍每日最多吃 4 次（2 小時），加倍是衝刺選擇、不是常駐。 */
const SHOP_COSMETICS=[
 /* 人物外觀 */
 {id:"outfit-novice",cat:"outfit",icon:"🧣",name:"新手披風",price:0,color:"#dc2626",desc:"開局披風，免費。"},
 {id:"outfit-fox",cat:"outfit",icon:"🦊",name:"火尾狐耳披風",price:3000,color:"#f97316",desc:"狐耳＋橘色光環，戰鬥畫面看得到。"},
 {id:"outfit-frost",cat:"outfit",icon:"❄️",name:"極寒之焰斗篷",price:8000,color:"#38bdf8",desc:"冰藍光環＋雪花環繞。"},
 {id:"outfit-angel",cat:"outfit",icon:"🪽",name:"光之線羽翼",price:18000,color:"#fde68a",desc:"金色羽翼＋光環，光之線的象徵。"},
 {id:"outfit-void",cat:"outfit",icon:"🌌",name:"虛空裂隙披風",price:40000,color:"#a855f7",desc:"紫色裂隙光環＋星塵，頂階外觀，要存一陣子。"},
 /* 武器特效 */
 {id:"fx-none",cat:"fx",icon:"⚔️",name:"原色特效",price:0,color:"#38bdf8",color2:"#c084fc",desc:"技能原色，免費。"},
 {id:"fx-flame",cat:"fx",icon:"🔥",name:"烈焰斬擊",price:2500,color:"#f97316",color2:"#ef4444",desc:"重擊/盾擊/能量球變火焰色。"},
 {id:"fx-thunder",cat:"fx",icon:"⚡",name:"極寒之雷特效",price:7000,color:"#facc15",color2:"#7dd3fc",desc:"金黃雷光＋冰藍能量球。"},
 {id:"fx-chaos",cat:"fx",icon:"🌀",name:"混沌虹光",price:15000,color:"#e879f9",color2:"#22d3ee",desc:"粉紫混沌光，斬擊帶虹色殘影。"},
 {id:"fx-void",cat:"fx",icon:"🕳️",name:"虛空吞噬特效",price:35000,color:"#7c3aed",color2:"#111827",desc:"深紫虛空斬，頂階特效。"},
 /* 稱號 */
 {id:"title-none",cat:"title",icon:"🏷️",name:"無稱號",price:0,desc:"不顯示稱號，免費。"},
 {id:"title-guardian",cat:"title",icon:"🏡",name:"守村人",price:2000,desc:"稱號顯示在人物頭頂。"},
 {id:"title-evolver",cat:"title",icon:"🧬",name:"演化者",price:6000,desc:"世界也是作者，你是演化者。"},
 {id:"title-bossfriend",cat:"title",icon:"👑",name:"日王的老朋友",price:12000,desc:"又是你們來打我——打久了就是老朋友。"},
 {id:"title-zhutian",cat:"title",icon:"🌌",name:"諸天中樞之主",price:25000,desc:"頂階稱號，頭頂金字。"}
];
const SHOP_BOOSTS=[
 {id:"exp50",icon:"✨",name:"經驗加成 +50%（30分鐘）",kind:"exp",mul:1.5,mins:30,pricePerLv:600,desc:"在線擊殺經驗×1.5，離線停表不吃。價格隨等級走（600×等級），同類不疊加、再買延長，每日上限4次。"},
 {id:"exp100",icon:"🌟",name:"經驗加成 +100%（30分鐘）",kind:"exp",mul:2,mins:30,pricePerLv:1500,desc:"在線擊殺經驗×2，離線停表不吃。與 +50% 同類不疊加取較高、共用每日上限4次。"},
 {id:"elem50",icon:"🌈",name:"屬性累積 +50%（30分鐘）",kind:"elem",mul:1.5,mins:30,pricePerLv:500,desc:"在線打怪屬性累積×1.5，離線停表不吃，每日上限4次。"},
 {id:"equip50",icon:"🗡️",name:"裝備成長 +50%（30分鐘）",kind:"equip",mul:1.5,mins:30,pricePerLv:500,desc:"在線裝備擊殺成長進度×1.5，離線停表不吃，每日上限4次。"}
];
const SHOP_CAT_LABEL={outfit:"🧑 人物外觀",fx:"⚔️ 武器特效",title:"🏷️ 稱號"};
const BOOST_DAILY_CAP=4; /* 每種加倍每日最多吃 4 次×30分=2小時 */
function defaultShop(){return{owned:["outfit-novice","fx-none","title-none"],equipped:{outfit:"outfit-novice",fx:"fx-none",title:"title-none"},boosts:{exp:{mul:1,remainSec:0},elem:{mul:1,remainSec:0},equip:{mul:1,remainSec:0}},boostDay:"",boostUsed:{exp:0,elem:0,equip:0}}}
function ensureShop(){if(!S.shop||typeof S.shop!=="object")S.shop=defaultShop();
let d=defaultShop();if(!Array.isArray(S.shop.owned))S.shop.owned=d.owned;
d.owned.forEach(id=>{if(!S.shop.owned.includes(id))S.shop.owned.push(id)});
S.shop.equipped=Object.assign({},d.equipped,S.shop.equipped);
S.shop.boosts=S.shop.boosts||{};["exp","elem","equip"].forEach(k=>{let b=S.shop.boosts[k];
if(!b||!(b.mul>=1))b=S.shop.boosts[k]={mul:1,remainSec:0};
/* 舊存檔 until 牆鐘時間 → 剩餘秒數：以存檔時刻 S.last 為基準換算，
   離線那段不扣（加倍離線停止），回來還剩多少就是多少。 */
if(!(b.remainSec>=0)){let base=S.last||Date.now();b.remainSec=b.until>base?Math.min(7200,(b.until-base)/1000):0}
delete b.until;if(b.remainSec<=0){b.remainSec=0;b.mul=1}});
if(!S.shop.boostUsed||typeof S.shop.boostUsed!=="object")S.shop.boostUsed={exp:0,elem:0,equip:0};
["exp","elem","equip"].forEach(k=>{if(!(S.shop.boostUsed[k]>=0))S.shop.boostUsed[k]=0});
if(typeof S.shop.boostDay!=="string")S.shop.boostDay="";
return S.shop}
function boostDayReset(){ensureShop();let today=new Date().toDateString();
if(S.shop.boostDay!==today){S.shop.boostDay=today;S.shop.boostUsed={exp:0,elem:0,equip:0}}
return S.shop.boostUsed}
let boostTickAt=0;
/* 加倍只扣線上時間：戰鬥 tick 呼叫，頁面隱藏不扣；手動模式也是線上遊玩、收益吃加倍，照扣。離線結算完全不碰。 */
function tickBoosts(){if(!S)return;let now=Date.now();
if(!boostTickAt||(typeof document!=="undefined"&&document.hidden)){boostTickAt=now;return}
let dt=Math.min(5,(now-boostTickAt)/1000);boostTickAt=now;if(dt<=0)return;ensureShop();
["exp","elem","equip"].forEach(k=>{let b=S.shop.boosts[k];if(b.remainSec>0){b.remainSec=Math.max(0,b.remainSec-dt);if(b.remainSec<=0)b.mul=1}})}
function shopItem(id){return SHOP_COSMETICS.find(x=>x.id===id)}
function equippedItem(cat){if(!S)return null;ensureShop();return shopItem(S.shop.equipped[cat])}
function boostMul(kind){if(!S)return 1;ensureShop();let b=S.shop.boosts[kind];return b&&b.remainSec>0?b.mul:1}
function boostRemainMin(kind){if(!S)return 0;ensureShop();return Math.max(0,Math.ceil(S.shop.boosts[kind].remainSec/60))}
function cosmeticPrice(it){return Math.round(it.price*(S?1-charismaDisc():1))} /* 魅力商人折扣 */
function boostPrice(b){return Math.round(b.pricePerLv*Math.max(1,S?S.lv:1)*(S?1-charismaDisc():1))}
function buyCosmetic(id){if(!S)return;ensureShop();let it=shopItem(id);if(!it)return;
if(S.shop.owned.includes(id)){equipCosmetic(id);return}
let price=cosmeticPrice(it);
if(S.coins<price){toast("遊戲幣不足："+it.name+" 需要 "+price+" 幣（現有 "+S.coins+"）");log("商城：遊戲幣不足，買不起"+it.name+"（"+price+"幣）");render();return}
S.coins-=price;S.shop.owned.push(id);if(!S.cosmetic.includes(it.name))S.cosmetic.push(it.name);
S.shop.equipped[it.cat]=id;
burst(heroPos.x,heroPos.y,it.color||"#fde68a",30);beep(1047,.18,"triangle",.07);
log("🛍️ 商城買入並換上："+it.icon+" "+it.name+"（-"+price+"幣"+(charismaDisc()>0?"，魅力折扣"+Math.round(charismaDisc()*100)+"%":"")+"，剩 "+S.coins+"）——回戰鬥畫面看得到");
toast("已換上 "+it.icon+" "+it.name);save()}
function equipCosmetic(id){if(!S)return;ensureShop();let it=shopItem(id);if(!it)return;
if(!S.shop.owned.includes(id)){buyCosmetic(id);return}
S.shop.equipped[it.cat]=id;burst(heroPos.x,heroPos.y,it.color||"#fde68a",18);
log("🛍️ 換上外觀："+it.icon+" "+it.name);toast("已換上 "+it.icon+" "+it.name);save()}
function buyBoost(id){if(!S)return;ensureShop();let b=SHOP_BOOSTS.find(x=>x.id===id);if(!b)return;
let used=boostDayReset(),price=boostPrice(b),cur=S.shop.boosts[b.kind];
if(used[b.kind]>=BOOST_DAILY_CAP){toast("今日"+b.name.split("（")[0]+"已吃滿 "+BOOST_DAILY_CAP+" 次（每日上限），明天再來");log("商城：今日加倍已達每日上限 "+BOOST_DAILY_CAP+" 次，不賣——加倍是衝刺、不是常駐");render();return}
if(S.coins<price){toast("遊戲幣不足："+b.name+" 需要 "+price+" 幣（現有 "+S.coins+"）");log("商城：遊戲幣不足，買不起"+b.name+"（"+price+"幣）");render();return}
if(cur.remainSec>=120*60){toast("同類加成剩餘已達上限 2 小時，先用完再買");return}
S.coins-=price;used[b.kind]++;
cur.mul=cur.remainSec>0?Math.max(cur.mul,b.mul):b.mul;
cur.remainSec=Math.min(cur.remainSec+b.mins*60,120*60);
burst(heroPos.x,heroPos.y,"#4ade80",24);beep(880,.15,"triangle",.06);
log("🛍️ 商城啟用練級道具："+b.icon+" "+b.name+"（-"+price+"幣，剩 "+S.coins+"，今日第 "+used[b.kind]+"/"+BOOST_DAILY_CAP+" 次；剩餘約 "+boostRemainMin(b.kind)+" 分鐘，只扣線上時間、離線停表不吃）");
toast(b.icon+" "+b.name+" 已啟用（今日 "+used[b.kind]+"/"+BOOST_DAILY_CAP+"）");save()}
function heroTitle(){let t=S&&equippedItem("title");return t&&t.id!=="title-none"?t.name:""}
function heroLabel(){let t=heroTitle();return (t?"【"+t+"】":"")+heroName()+" Lv"+(S?S.lv:1)}
function fxColors(){let f=S&&equippedItem("fx");return f?[f.color,f.color2||f.color]:["#38bdf8","#c084fc"]}
/* 人物外觀實際繪製：光環在身後、配件在身前（Canvas，圖檔載入與否都看得到） */
function drawHeroCosmetic(g,a,b,scale,t,behind){if(!S)return;
let awkStage=typeof awakenStage==="function"?awakenStage():0;
if(awkStage>0){let node=AWAKEN_NODES[awkStage-1],col=node.color,pulse=1+Math.sin(t/300)*.07,normal=visualMode()==="normal",cy=normal?-48:-24;
if(behind){g.save();let gr=g.createRadialGradient(a,b+cy*scale,4,a,b+cy*scale,(42+awkStage*10)*scale*pulse);gr.addColorStop(0,col+"44");gr.addColorStop(1,col+"00");g.fillStyle=gr;g.beginPath();g.arc(a,b+cy*scale,(42+awkStage*10)*scale*pulse,0,7);g.fill();
for(let r=0;r<awkStage;r++){g.strokeStyle=col;g.globalAlpha=.55-r*.12;g.lineWidth=2.5;g.beginPath();g.ellipse(a,b+27*scale,(24+r*7)*scale*pulse,(8+r*2.5)*scale*pulse,0,0,7);g.stroke()}g.globalAlpha=1;g.restore()}
else{g.save();g.translate(a,b+(normal?-36*scale:0));g.scale(scale,scale);g.fillStyle=col;g.font="13px sans-serif";g.textAlign="center";
for(let i=0;i<3+awkStage*2;i++){let ang=t/(650-awkStage*90)+i*6.28/(3+awkStage*2);g.globalAlpha=.75;g.fillText("✦",Math.cos(ang)*(30+awkStage*4),-28+Math.sin(ang)*(18+awkStage*3))}g.globalAlpha=1;g.restore()}}
let o=equippedItem("outfit");if(!o||o.id==="outfit-novice")return;
let col=o.color||"#a78bfa",pulse=1+Math.sin(t/320)*.06,normal=visualMode()==="normal",cy=normal?-48:-24;
if(behind){g.save();let gr=g.createRadialGradient(a,b+cy*scale,4,a,b+cy*scale,40*scale*pulse);
gr.addColorStop(0,col+"2b");gr.addColorStop(1,col+"00");g.fillStyle=gr;g.beginPath();g.arc(a,b+cy*scale,40*scale*pulse,0,7);g.fill();
g.strokeStyle=col;g.globalAlpha=.4;g.lineWidth=2;g.beginPath();g.ellipse(a,b+27*scale,24*scale*pulse,8*scale*pulse,0,0,7);g.stroke();g.globalAlpha=1;
if(o.id==="outfit-angel"){g.fillStyle="rgba(254,249,195,.92)";
[[-1,-1],[1,-1]].forEach(s=>{g.save();g.translate(a+s[0]*20*scale,b+(normal?-56:-30)*scale);g.rotate(s[0]*(-.5+Math.sin(t/260)*.08));
g.beginPath();g.ellipse(s[0]*17*scale,-8*scale,21*scale,9*scale,s[0]*-.55,0,7);g.fill();
g.beginPath();g.ellipse(s[0]*13*scale,3*scale,16*scale,7*scale,s[0]*-.35,0,7);g.fill();g.restore()})}
g.restore();return}
g.save();g.translate(a,b+(normal?-36*scale:0));g.scale(scale,scale);
if(o.id==="outfit-fox"){g.fillStyle="#f97316";
g.beginPath();g.moveTo(-13,-52);g.lineTo(-19,-74);g.lineTo(-2,-58);g.closePath();g.fill();
g.beginPath();g.moveTo(13,-52);g.lineTo(19,-74);g.lineTo(2,-58);g.closePath();g.fill();
g.fillStyle="#ffedd5";g.beginPath();g.moveTo(-12,-57);g.lineTo(-15,-68);g.lineTo(-6,-59);g.closePath();g.fill();
g.beginPath();g.moveTo(12,-57);g.lineTo(15,-68);g.lineTo(6,-59);g.closePath();g.fill()}
else if(o.id==="outfit-frost"){g.fillStyle="#e0f2fe";g.font="11px sans-serif";g.textAlign="center";g.globalAlpha=.85;
for(let i=0;i<5;i++){let ang=t/700+i*1.26;g.fillText("❄",Math.cos(ang)*26,-30+Math.sin(ang)*20)}g.globalAlpha=1}
else if(o.id==="outfit-angel"){g.strokeStyle="#facc15";g.lineWidth=3.5;
g.beginPath();g.ellipse(0,-66+Math.sin(t/300)*2,14,5,0,0,7);g.stroke()}
else if(o.id==="outfit-void"){g.fillStyle="#e9d5ff";g.font="12px sans-serif";g.textAlign="center";
for(let i=0;i<6;i++){let ang=-t/600+i*1.05;g.fillText("✦",Math.cos(ang)*38,-26+Math.sin(ang)*20)}}
g.restore()}
function renderShop(){let el=$("shop");if(!el||!S)return;ensureShop();
let incomeNote="目前遊戲幣 <b>"+S.coins+"</b>（Lv"+S.lv+"）。外觀是收藏、買了永久換上看得到；練級道具價格隨等級走、同類不疊加，後期也不會變免費。只收遊戲幣、無真現金、不賣戰力裝備。";
let html=`<div class="small">${incomeNote}</div>`;
["outfit","fx","title"].forEach(cat=>{
html+=`<h4>${SHOP_CAT_LABEL[cat]}</h4><div class="shopGrid">`+SHOP_COSMETICS.filter(x=>x.cat===cat).map(it=>{
let owned=S.shop.owned.includes(it.id),eq=S.shop.equipped[cat]===it.id,price=cosmeticPrice(it),afford=S.coins>=price;
return `<div class="shopCard${eq?" equipped":""}"><div class="shopIcon">${it.icon}</div><b>${it.name}</b>${eq?' <span class="good">穿戴中</span>':owned?' <span class="small">已擁有</span>':""}<br><span class="small">${it.desc}</span><br><button class="${eq?"alt":afford?"gold":"alt"}" onclick="${owned?"equipCosmetic":"buyCosmetic"}('${it.id}')">${eq?"穿戴中":owned?"換上":"🪙 "+price+" 幣買入並換上"+(charismaDisc()>0&&it.price?"（原價"+it.price+"，魅力折扣-"+Math.round(charismaDisc()*100)+"%）":"")+(afford?"":"（幣不足）")}</button></div>`}).join("")+"</div>"});
let usedToday=boostDayReset();if(charismaDisc()>0)html+=`<div class="small">💖 魅力折扣生效中：商城買價 -${Math.round(charismaDisc()*100)}%（魅力越高越便宜，上限 -15%；下面價格已折扣）</div>`;
html+=`<h4>🧪 練級道具（限時加成，只吃線上時間、離線停表；每種每日上限 ${BOOST_DAILY_CAP} 次）</h4><div class="small">今日已吃：經驗 ${usedToday.exp}/${BOOST_DAILY_CAP} · 屬性 ${usedToday.elem}/${BOOST_DAILY_CAP} · 裝備成長 ${usedToday.equip}/${BOOST_DAILY_CAP}。經驗難度倍率已把加倍算進去，全天吃滿也只是原本節奏。</div><div class="shopGrid">`+SHOP_BOOSTS.map(b=>{
let price=boostPrice(b),remain=boostRemainMin(b.kind),active=remain>0&&S.shop.boosts[b.kind].mul>=b.mul,afford=S.coins>=price;
return `<div class="shopCard${active?" equipped":""}"><div class="shopIcon">${b.icon}</div><b>${b.name}</b>${active?' <span class="good">生效中 剩'+remain+'分</span>':remain>0?' <span class="small">同類生效中 剩'+remain+'分</span>':""}<br><span class="small">${b.desc}</span><br><button class="${afford?"gold":"alt"}" onclick="buyBoost('${b.id}')">🪙 ${price} 幣購買並啟用${charismaDisc()>0?"（魅力折扣-"+Math.round(charismaDisc()*100)+"%）":""}${afford?"":"（幣不足）"}</button></div>`}).join("")+"</div>";
html+=`<div class="small">加成剩餘：經驗 ${boostRemainMin("exp")} 分（×${boostMul("exp")}）· 屬性 ${boostRemainMin("elem")} 分（×${boostMul("elem")}）· 裝備成長 ${boostRemainMin("equip")} 分（×${boostMul("equip")}）。離線結算不吃加成、加倍時間離線停止，回來剩多少就是多少。</div>`;
el.innerHTML=html}
