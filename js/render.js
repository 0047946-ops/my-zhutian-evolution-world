/* Canvas 場景、人物、怪物與特效繪製 */
function iso(x,y){return [450+(x-y)*44,215+(x+y)*22]}
function hash(x,y){let h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
let currentScene="field";
function tile(g,x,y,fill){let[a,b]=iso(x,y);if(currentScene==="star"||currentScene==="preset"){g.beginPath();g.moveTo(a,b-22);g.lineTo(a+44,b);g.lineTo(a,b+22);g.lineTo(a-44,b);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=currentScene==="preset"?(ELEM_COLOR[curWorld().elem]||"#facc15"):"rgba(250,204,21,.55)";g.lineWidth=1.4;g.stroke();if(hash(x*7,y*3)>.72){g.fillStyle="rgba(253,224,71,.9)";g.beginPath();g.arc(a+hash(x,y)*24-12,b+hash(y,x)*12-6,1.8,0,7);g.fill()}return[a,b]}let tilePath=currentScene==="cave"?ASSET_PATHS.maps.tileCave:currentScene==="tower"?ASSET_PATHS.maps.tileTower:ASSET_PATHS.maps.tileField;
if(drawAsset(g,tilePath,a-44,b-22,88,44)){g.save();g.globalAlpha=.58;g.beginPath();g.moveTo(a,b-22);g.lineTo(a+44,b);g.lineTo(a,b+22);g.lineTo(a-44,b);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle="rgba(20,40,20,.18)";g.stroke();g.restore();return[a,b]}
g.beginPath();g.moveTo(a,b-22);g.lineTo(a+44,b);g.lineTo(a,b+22);g.lineTo(a-44,b);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle="rgba(20,40,20,.18)";g.stroke();return[a,b]}
function tree(g,a,b,s,t){g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(a,b+4,16*s,6*s,0,0,7);g.fill();g.fillStyle="#7c4a21";g.fillRect(a-3*s,b-16*s,6*s,18*s);
let sway=Math.sin(t/700+a)*1.5;[[0,-34,19],[-13,-24,14],[13,-24,14]].forEach(c=>{g.fillStyle="#2f7d32";g.beginPath();g.arc(a+(c[0]+sway)*s,b+c[1]*s,c[2]*s,0,7);g.fill();g.fillStyle="#43a047";g.beginPath();g.arc(a+(c[0]-4+sway)*s,b+(c[1]-5)*s,c[2]*.62*s,0,7);g.fill()})}
function rock(g,a,b,s){g.fillStyle="rgba(0,0,0,.2)";g.beginPath();g.ellipse(a,b+5,18*s,6*s,0,0,7);g.fill();g.fillStyle="#8d99ae";g.beginPath();g.moveTo(a-17*s,b+4*s);g.lineTo(a-8*s,b-13*s);g.lineTo(a+5*s,b-18*s);g.lineTo(a+17*s,b+3*s);g.closePath();g.fill();g.fillStyle="#b8c2d4";g.beginPath();g.moveTo(a-8*s,b-13*s);g.lineTo(a+5*s,b-18*s);g.lineTo(a+8*s,b-2*s);g.lineTo(a-3*s,b);g.closePath();g.fill()}
function house(g,a,b,s,roof,lit){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(a,b+16*s,34*s,10*s,0,0,7);g.fill();
g.fillStyle="#f3e2c7";g.beginPath();g.moveTo(a-26*s,b+14*s);g.lineTo(a-26*s,b-12*s);g.lineTo(a,b-2*s);g.lineTo(a+26*s,b-12*s);g.lineTo(a+26*s,b+14*s);g.lineTo(a,b+24*s);g.closePath();g.fill();
g.fillStyle="#e7cfab";g.beginPath();g.moveTo(a,b-2*s);g.lineTo(a+26*s,b-12*s);g.lineTo(a+26*s,b+14*s);g.lineTo(a,b+24*s);g.closePath();g.fill();
g.fillStyle=roof;g.beginPath();g.moveTo(a-32*s,b-10*s);g.lineTo(a,b-34*s);g.lineTo(a+32*s,b-10*s);g.lineTo(a,b+2*s);g.closePath();g.fill();
g.fillStyle="rgba(255,255,255,.25)";g.beginPath();g.moveTo(a-32*s,b-10*s);g.lineTo(a,b-34*s);g.lineTo(a,b+2*s);g.closePath();g.fill();
g.fillStyle="#7c4a21";g.fillRect(a-5*s,b+2*s,10*s,18*s);g.fillStyle=lit?"#fde68a":"#334155";g.fillRect(a-19*s,b-4*s,8*s,8*s);g.fillRect(a+11*s,b-4*s,8*s,8*s)}
function portalLabel(g,a,b,t){let label=S&&S.inWorld?"👆 回諸天中樞村莊":"👆 傳送："+(S?selectedWorld().name:"星砂玄幻界");
g.font="bold 13px sans-serif";let tw=g.measureText(label).width,bobY=Math.sin(t/300)*3;
g.fillStyle="rgba(76,29,149,.92)";g.beginPath();g.roundRect(a-tw/2-10,b+26+bobY,tw+20,24,12);g.fill();
g.strokeStyle="#d8b4fe";g.lineWidth=2;g.stroke();g.fillStyle="#fff";g.textAlign="center";g.fillText(label,a,b+43+bobY)}
function portal(g,a,b,t){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(a,b+18,30,9,0,0,7);g.fill();
for(let i=3;i>=0;i--){g.strokeStyle=["#7c3aed","#a78bfa","#38bdf8","#e0f2fe"][i];g.lineWidth=5-i;g.beginPath();g.ellipse(a,b-24,20-i*4,34-i*5,Math.sin(t/500)*.08,0,7);g.stroke()}
g.fillStyle="rgba(167,139,250,.35)";g.beginPath();g.ellipse(a,b-24,15,28,0,0,7);g.fill();
for(let i=0;i<6;i++){let ang=t/420+i*1.05;g.fillStyle="#e0f2fe";g.beginPath();g.arc(a+Math.cos(ang)*22,b-24+Math.sin(ang)*34,2.2,0,7);g.fill()}
let pulse=1+Math.sin(t/280)*.12;g.strokeStyle="rgba(216,180,254,.9)";g.lineWidth=3;g.beginPath();g.ellipse(a,b+18,38*pulse,12*pulse,0,0,7);g.stroke();
let label=S&&S.inWorld?"👆 回諸天中樞村莊":"👆 傳送："+(S?selectedWorld().name:"星砂玄幻界");
g.font="bold 13px sans-serif";let tw=g.measureText(label).width,bobY=Math.sin(t/300)*3;
g.fillStyle="rgba(76,29,149,.92)";g.beginPath();g.roundRect(a-tw/2-10,b+26+bobY,tw+20,24,12);g.fill();
g.strokeStyle="#d8b4fe";g.lineWidth=2;g.stroke();
g.fillStyle="#fff";g.textAlign="center";g.fillText(label,a,b+43+bobY)}
/* 怪物顯示尺寸：物種體型只保留小幅差異，避免大體型物種佔半屏。
   主角圖檔約 101px；小怪約 78–90px、精英約 92–106px、日王約 140px。 */
function monsterTier(m){if(m.isBoss||m.name==="日王"||m.tier==="boss"||m.boss)return 1.7;if(m.tier==="bigBoss"||m.bigBoss)return 1.45;if(m.tier==="miniBoss"||m.miniBoss)return 1.3;if(m.elite)return 1.18;return 1}
function monsterScale(m){let species=clamp(m.scale||1,.78,1.5),speciesFactor=.92+(species-.78)*.18,asset=.72*speciesFactor*monsterTier(m);return{asset,fallback:asset*1.28}}
/* 名稱牌＋血條最後一層繪製：避免被前方人物/怪物身體遮住，看起來像在腳下 */
let labelQueue=[];
function drawNamePlate(g,a,ly,label,hpRatio){
 ly=Math.max(ly,64); /* 不鑽到頂部 HUD 底下 */
 g.font="bold 11px sans-serif";let tw=g.measureText(label).width;
 g.fillStyle="rgba(2,6,23,.78)";g.beginPath();g.roundRect(a-tw/2-7,ly-14,tw+14,18,9);g.fill();
 g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=1;g.stroke();
 g.fillStyle="#fff";g.textAlign="center";g.fillText(label,a,ly);
 if(hpRatio!=null){let bw=56,bh=7,bx=a-bw/2,by=ly+6;
  g.fillStyle="rgba(2,6,23,.9)";g.beginPath();g.roundRect(bx-1,by-1,bw+2,bh+2,4);g.fill();
  g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=1.2;g.stroke();
  g.fillStyle="#3f1d1d";g.beginPath();g.roundRect(bx,by,bw,bh,3.5);g.fill();
  g.fillStyle=hpRatio>.35?"#4ade80":"#ef4444";
  if(hpRatio>0){g.beginPath();g.roundRect(bx,by,Math.max(4,bw*clamp(hpRatio,0,1)),bh,3.5);g.fill()}}
}
function queueNamePlate(a,ly,label,hpRatio){labelQueue.push({a,ly,label,hpRatio})}
function flushNamePlates(g){labelQueue.sort((p,q)=>p.ly-q.ly).forEach(n=>drawNamePlate(g,n.a,n.ly,n.label,n.hpRatio));labelQueue=[]}
/* 畫面站位分離：怪物巡邏座標不變，只調整繪製位置，避免彼此、主角與影子人物重疊遮擋。 */
function layoutMonsters(list){let pts=list.map((m,i)=>{let[a,b]=iso(m.x,m.y);return{m,i,a,b,r:96*monsterScale(m).asset/2,labelDy:0}});
let obstacles=[{a:iso(heroPos.x,heroPos.y)[0],b:iso(heroPos.x,heroPos.y)[1],r:42},...shadows.map(s=>{let[a,b]=iso(s.x,s.y);return{a,b,r:34}})];
for(let iter=0;iter<6;iter++){let moved=false;
pts.forEach((p,i)=>{obstacles.forEach(o=>{let dx=p.a-o.a,dy=(p.b-o.b)*1.55,d=Math.hypot(dx,dy),min=p.r+o.r;if(d<min){if(d<.01){dx=(i%2?1:-1);dy=.4;d=Math.hypot(dx,dy)}let push=(min-d)/d;p.a+=dx*push;p.b+=dy*push/1.55;moved=true}});
for(let j=i+1;j<pts.length;j++){let q=pts[j],dx=q.a-p.a,dy=(q.b-p.b)*1.55,d=Math.hypot(dx,dy),min=p.r+q.r+8;if(d<min){if(d<.01){dx=(j%2?1:-1);dy=.45;d=Math.hypot(dx,dy)}let push=(min-d)/d/2;p.a-=dx*push;p.b-=dy*push/1.55;q.a+=dx*push;q.b+=dy*push/1.55;moved=true}}
p.a=clamp(p.a,58,842);p.b=clamp(p.b,132,438)});
if(!moved)break}
/* 標籤錯層：中心接近時依序抬高，避免名稱與血條互相覆蓋。 */
[...pts].sort((p,q)=>p.a-q.a||p.b-q.b).forEach((p,i,arr)=>{let level=0;for(let j=0;j<i;j++){let q=arr[j];if(Math.abs(p.a-q.a)<145&&Math.abs((p.b-p.labelDy)-(q.b-q.labelDy))<46)level=Math.max(level,q.labelDy/20+1)}p.labelDy=Math.min(level,3)*22});
return pts.map(p=>{let da=p.a-450,db=p.b-215;return{...p.m,x:(da/44+db/22)/2,y:(db/22-da/44)/2,labelDy:p.labelDy}})}

/* 精靈動作幀系統（參考精靈圖表的動作分類，原創程序幀，不抄素材）：
   待機4幀/行走4幀/跑步5幀/攻擊6幀/施法5幀/受傷4幀/死亡5幀/勝利5幀。
   以幀序驅動位移、傾斜、擠壓伸展、擊退、倒地與透明度，讓單張原創圖檔也有動作幀節奏。 */
const SPRITE_FRAMES={idle:4,walk:4,run:5,attack:6,cast:5,hurt:4,death:5,victory:5};
function spriteFrame(state,t,seed,progress,phaseDist){
 let n=SPRITE_FRAMES[state]||4,rate={idle:260,walk:150,run:105,attack:55,cast:85,hurt:55,death:110,victory:130}[state]||150;
 let f=progress!=null?Math.min(n-1,Math.floor(progress*n)):Math.floor(t/rate+(seed||0))%n;
 let ph=f/Math.max(1,n-1),wave=Math.sin(f/n*Math.PI*2);
 if(phaseDist!=null&&(state==="walk"||state==="run")){ /* 行走相位依實際距離，連續不跳幀 */
   f=Math.floor(phaseDist*2.4)%n;wave=Math.sin(phaseDist*5.6)}
 let o={state,frame:f,frames:n,dx:0,dy:0,rot:0,sx:1,sy:1,alpha:1};
 if(state==="idle"){o.dy=-Math.abs(wave)*1.6;o.sy=1+wave*.012;o.sx=1-wave*.008}
 else if(state==="walk"){o.dy=-Math.abs(wave)*4.5;o.rot=wave*.045;o.sy=1+Math.abs(wave)*.02}
 else if(state==="run"){o.dy=-Math.abs(wave)*7;o.rot=.10+wave*.06;o.sx=1.03;o.sy=.98}
 else if(state==="attack"){let lunge=[0,-4,7,13,6,0][f]||0;o.dx=lunge;o.rot=[-.10,-.16,.08,.16,.05,0][f]||0;o.sx=1+Math.sin(ph*Math.PI)*.06;o.sy=1-Math.sin(ph*Math.PI)*.04;o.dy=-Math.sin(ph*Math.PI)*3}
 else if(state==="cast"){o.dy=-Math.sin(ph*Math.PI)*7;o.rot=wave*.03;o.sx=1+Math.sin(ph*Math.PI)*.04;o.sy=1+Math.sin(ph*Math.PI)*.05}
 else if(state==="hurt"){o.dx=[0,-9,-13,-5][f]||0;o.rot=[0,-.10,-.14,-.05][f]||0;o.sx=.96;o.sy=1.03}
 else if(state==="death"){o.rot=ph*1.35;o.dy=ph*10;o.alpha=1-ph*.75;o.sx=1+ph*.12;o.sy=1-ph*.18}
 else if(state==="victory"){o.dy=-Math.abs(Math.sin(f/n*Math.PI*2))*11;o.rot=wave*.07;o.sx=1.03;o.sy=1.04}
 return o}
function drawSpriteAura(g,a,b,w,h,state,t,scale){
 if(state==="cast"){let p=(t%425)/425;g.save();g.strokeStyle="rgba(250,204,21,.85)";g.lineWidth=3;
  g.beginPath();g.ellipse(a,b+24*scale,26*scale+p*16*scale,8*scale+p*5*scale,0,0,7);g.stroke();
  g.strokeStyle="rgba(253,224,71,.55)";g.beginPath();g.ellipse(a,b-28*scale,20*scale,42*scale,0,0,7);g.stroke();
  for(let i=0;i<7;i++){let ang=t/260+i*.9;g.fillStyle="#fde68a";g.beginPath();g.arc(a+Math.cos(ang)*24*scale,b-8*scale+Math.sin(ang)*30*scale,2.4,0,7);g.fill()}g.restore()}
 else if(state==="victory"){g.save();for(let i=0;i<9;i++){let ang=t/300+i*.7;g.fillStyle=i%2?"#facc15":"#7dd3fc";g.font="13px sans-serif";g.textAlign="center";g.fillText("✦",a+Math.cos(ang)*34*scale,b-52*scale+Math.sin(ang)*18*scale)}g.restore()}
 else if(state==="attack"){g.save();g.strokeStyle="rgba(255,255,255,.9)";g.lineWidth=4;g.lineCap="round";
  g.beginPath();g.arc(a+16*scale,b-34*scale,34*scale,-1.9,-.4);g.stroke();
  g.strokeStyle="rgba(125,211,252,.65)";g.lineWidth=2.5;g.beginPath();g.arc(a+16*scale,b-34*scale,42*scale,-1.8,-.5);g.stroke();g.restore()}}
function monster(g,m,t){let[a,b]=iso(m.x,m.y),ms=monsterScale(m),sc=ms.asset;
let moving=Math.hypot((m.tx||m.x)-m.x,(m.ty||m.y)-m.y)>.25,phase=t/115+(m.x+m.y)*2.4,bob=moving?Math.abs(Math.sin(phase))*4:Math.sin(t/340+m.x)*1.8;
let hit=m.hitAt&&t-m.hitAt<180,kind=m.shape||(m.name.includes("狐")?"fox":m.name.includes("狼")?"wolf":"beast");
let body=hit?"#ffffff":(m.color||"#7c3aed"),belly=m.belly||"#ede9fe",accent=ELEM_COLOR[m.elem]||"#facc15";
let monsterAsset=monsterAssetPath(m);
if(assetImage(monsterAsset)){
 let normal=visualMode()==="normal",w=(normal?86:100)*sc,h=(normal?112:100)*sc;
 let mState=m.deathAt?"death":hit?"hurt":moving?"walk":"idle";
 let mProg=m.deathAt?clamp((t-m.deathAt)/550,0,1):hit?clamp((t-m.hitAt)/220,0,1):null;
 let mf=spriteFrame(mState,t,(m.x*7+m.y*3),mProg,mState==="walk"?(m.walkDist||0):null);
 let facing=moving?(((m.tx-m.x)-(m.ty-m.y))>=0?1:-1):((heroPos.x-m.x)>=0?1:-1);
 g.fillStyle="rgba(0,0,0,.36)";g.beginPath();g.ellipse(a,b+25*sc,30*sc*(2-mf.sx)*.9,9*sc,0,0,7);g.fill();
 g.save();g.globalAlpha=mf.alpha;g.translate(a+mf.dx*sc*facing,b+30*sc+mf.dy*sc);g.rotate(mf.rot*facing);g.scale(facing*mf.sx,mf.sy);
 drawAsset(g,monsterAsset,-w/2,-h,w,h);g.restore();
 let x=a-w/2,y=b+30*sc-h-bob;
 if(hit){g.save();g.globalAlpha=.45;g.fillStyle="#fff";g.beginPath();g.ellipse(a,y+h*.55,w*.36,h*.38,0,0,7);g.fill();g.restore()}
 if(m.elite||m.rank||m.name==="日王"){g.fillStyle="#facc15";g.font=`${Math.round(18*sc)}px sans-serif`;g.textAlign="center";g.fillText("♛",a+w*.34,y+18*sc)}
 /* 血條緊貼名稱牌下方、頭頂上方空隙，最後一層繪製不被遮 */
 queueNamePlate(a,y-30-(m.labelDy||0),(m.mutant?"🧬":"")+m.name+" Lv"+m.lv+(m.adapt&&m.adapt.key!=="none"?" · 🧬"+m.adapt.label:"")+(m.behavior&&m.behavior!=="normal"?" · "+({split:"🧬分裂",charge:"💨衝鋒",ranged:"🏹遠程"}[m.behavior]||""):"")+(m.shieldVal>0?" 🔷"+Math.round(m.shieldVal):""),m.max?m.hp/m.max:1);return}
sc=ms.fallback;g.save();g.translate(a+(hit?rnd(-3,3):0),b-bob);g.scale(sc,sc*(visualMode()==="normal"?1.18:1));
g.fillStyle="rgba(0,0,0,.32)";g.beginPath();g.ellipse(0,23+bob,26,8,0,0,7);g.fill();
let leg=moving?Math.sin(phase)*7:0;
/* 尾巴/翅膀/背飾先畫，依物種分輪廓 */
if(kind==="fox"){let wag=Math.sin(t/150+m.x)*5;g.fillStyle=body;g.beginPath();g.moveTo(15,8);g.quadraticCurveTo(50,-24+wag,42,13);g.quadraticCurveTo(34,28,13,16);g.fill();g.fillStyle=accent;g.beginPath();g.arc(43,-5+wag*.4,9+Math.sin(t/95)*2,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(47,-9+wag*.4,4,0,7);g.fill()}
else if(kind==="wolf"){g.strokeStyle=body;g.lineWidth=8;g.lineCap="round";g.beginPath();g.moveTo(20,5);g.quadraticCurveTo(40,-8+Math.sin(t/170)*5,36,13);g.stroke();g.fillStyle=accent+"55";for(let i=0;i<5;i++){g.beginPath();g.arc(-24+i*12,-27+Math.sin(t/220+i)*4,8,0,7);g.fill()}}
else if(kind==="bird"||kind==="bat"||kind==="dragon"){let flap=Math.sin(t/130+m.x)*8;g.fillStyle=kind==="bat"?"#1e293b":accent;g.globalAlpha=.88;
g.beginPath();g.moveTo(-12,-8);g.quadraticCurveTo(-42,-30-flap,-46,-2);g.quadraticCurveTo(-32,2,-25,10);g.quadraticCurveTo(-17,2,-10,6);g.fill();
g.beginPath();g.moveTo(12,-8);g.quadraticCurveTo(42,-30-flap,46,-2);g.quadraticCurveTo(32,2,25,10);g.quadraticCurveTo(17,2,10,6);g.fill();g.globalAlpha=1;
if(kind==="dragon"){g.strokeStyle=body;g.lineWidth=7;g.beginPath();g.moveTo(18,12);g.quadraticCurveTo(42,18,48,2);g.stroke();g.fillStyle=accent;g.beginPath();g.moveTo(48,-5);g.lineTo(56,4);g.lineTo(44,7);g.fill()}}
else if(kind==="scorpion"){g.strokeStyle=body;g.lineWidth=6;g.lineCap="round";g.beginPath();g.moveTo(18,8);g.quadraticCurveTo(42,2,38,-24);g.stroke();g.fillStyle=accent;g.beginPath();g.moveTo(38,-34);g.lineTo(31,-19);g.lineTo(46,-20);g.fill()}
else if(kind==="snake"){g.strokeStyle=body;g.lineWidth=11;g.lineCap="round";g.beginPath();g.moveTo(-26,18);g.quadraticCurveTo(-4,4,18,17);g.quadraticCurveTo(34,25,24,10);g.stroke();g.strokeStyle=accent;g.lineWidth=3;g.beginPath();g.moveTo(-20,16);g.quadraticCurveTo(0,5,18,15);g.stroke()}
else if(kind==="spider"){g.strokeStyle="#1f2937";g.lineWidth=4;g.lineCap="round";for(let i=0;i<4;i++){let yy=-8+i*8,sw=Math.sin(phase+i)*3;g.beginPath();g.moveTo(-17,yy);g.lineTo(-34,yy-8+sw);g.lineTo(-40,yy+8);g.moveTo(17,yy);g.lineTo(34,yy-8-sw);g.lineTo(40,yy+8);g.stroke()}}
else if(kind==="plant"||kind==="mushroom"){g.strokeStyle="#365314";g.lineWidth=5;g.beginPath();g.moveTo(0,18);g.quadraticCurveTo(Math.sin(t/300)*4,2,0,-12);g.stroke()}
else if(kind==="ghost"){g.fillStyle=body+"cc";g.beginPath();g.moveTo(-20,18);g.quadraticCurveTo(-24,-24,0,-30);g.quadraticCurveTo(24,-24,20,18);g.lineTo(12,10);g.lineTo(4,19);g.lineTo(-4,10);g.lineTo(-12,19);g.closePath();g.fill()}
/* 腳 */
if(!["slime","snake","ghost","plant","mushroom"].includes(kind)){g.fillStyle=body;[[-15,leg],[-5,-leg],[7,-leg],[16,leg]].forEach(l=>{g.fillRect(l[0]-3,11,7,13+Math.max(0,l[1]*.35));g.fillStyle="#1f2937";g.fillRect(l[0]-4,22+Math.max(0,l[1]*.35),9,4);g.fillStyle=body})}
/* 身體 */
if(kind==="slime"){let sq=1+Math.sin(t/180+m.x)*.06;g.fillStyle=body;g.beginPath();g.ellipse(0,5,27*sq,21/sq,0,Math.PI,0);g.quadraticCurveTo(27,22,0,22);g.quadraticCurveTo(-27,22,-27,5);g.fill();g.fillStyle="rgba(255,255,255,.55)";g.beginPath();g.ellipse(-10,-8,8,5,-.5,0,7);g.fill()}
else if(kind==="golem"||kind==="knight"){g.fillStyle=body;g.beginPath();g.roundRect(-23,-18,46,40,9);g.fill();g.fillStyle="rgba(255,255,255,.28)";g.beginPath();g.roundRect(-23,-18,20,40,9);g.fill();g.strokeStyle=accent;g.lineWidth=3;g.beginPath();g.moveTo(-14,-2);g.lineTo(0,7);g.lineTo(14,-2);g.stroke();g.fillStyle=accent;g.beginPath();g.arc(0,-7,6,0,7);g.fill()}
else if(kind==="turtle"){g.fillStyle=body;g.beginPath();g.ellipse(0,4,29,22,0,0,7);g.fill();g.fillStyle=accent;g.beginPath();g.ellipse(0,1,20,15,0,0,7);g.fill();g.strokeStyle="rgba(0,0,0,.35)";g.lineWidth=2;g.beginPath();g.moveTo(-18,-4);g.lineTo(18,-4);g.moveTo(-12,10);g.lineTo(12,10);g.moveTo(0,-14);g.lineTo(0,14);g.stroke()}
else if(kind==="crab"){g.fillStyle=body;g.beginPath();g.ellipse(0,5,27,19,0,0,7);g.fill();g.fillStyle=accent;[[-31,-5],[31,-5]].forEach(c=>{g.beginPath();g.arc(c[0],c[1],12,0,7);g.fill();g.fillStyle=body;g.beginPath();g.moveTo(c[0],c[1]-12);g.lineTo(c[0]+(c[0]<0?-8:8),c[1]-20);g.lineTo(c[0]+(c[0]<0?5:-5),c[1]-7);g.fill();g.fillStyle=accent})}
else if(kind==="mushroom"){g.fillStyle="#fef3c7";g.beginPath();g.ellipse(0,8,15,16,0,0,7);g.fill();g.fillStyle=body;g.beginPath();g.ellipse(0,-12,30,17,0,Math.PI,0);g.quadraticCurveTo(0,-1,-30,-12);g.fill();g.fillStyle="#fff";[[-16,-18],[0,-25],[16,-17]].forEach(c=>{g.beginPath();g.arc(c[0],c[1],4.5,0,7);g.fill()})}
else if(kind==="plant"){g.fillStyle=body;for(let i=0;i<7;i++){let ang=i/7*6.28+Math.sin(t/500)*.08;g.beginPath();g.ellipse(Math.cos(ang)*17,-16+Math.sin(ang)*12,11,6,ang,0,7);g.fill()}g.fillStyle=accent;g.beginPath();g.arc(0,-16,13,0,7);g.fill()}
else if(kind!=="ghost"){g.fillStyle=body;g.beginPath();g.ellipse(0,3,26,21,0,0,7);g.fill();g.fillStyle=belly;g.beginPath();g.ellipse(0,11,14,11,0,0,7);g.fill();
g.fillStyle="rgba(255,255,255,.32)";g.beginPath();g.ellipse(-10,-7,9,6,-.5,0,7);g.fill()}
/* 頭部與五官 */
let hy=kind==="mushroom"?4:kind==="plant"?-16:-10;
if(["fox","wolf","beast","dragon"].includes(kind)){g.fillStyle=body;g.beginPath();g.moveTo(-16,hy-5);g.lineTo(-24,hy-29);g.lineTo(-3,hy-15);g.moveTo(16,hy-5);g.lineTo(24,hy-29);g.lineTo(3,hy-15);g.fill();
g.fillStyle="#fda4af";g.beginPath();g.moveTo(-16,hy-12);g.lineTo(-19,hy-23);g.lineTo(-9,hy-14);g.moveTo(16,hy-12);g.lineTo(19,hy-23);g.lineTo(9,hy-14);g.fill()}
if(kind==="dragon"||kind==="beast"){g.fillStyle="#fde68a";g.beginPath();g.moveTo(-18,hy-10);g.lineTo(-33,hy-31);g.lineTo(-8,hy-20);g.moveTo(18,hy-10);g.lineTo(33,hy-31);g.lineTo(8,hy-20);g.fill();
g.strokeStyle=accent;g.lineWidth=2.5;g.beginPath();g.moveTo(-22,hy+8);g.lineTo(-12,hy-4);g.lineTo(-18,hy-2);g.lineTo(-7,hy+10);g.moveTo(22,hy+8);g.lineTo(12,hy-4);g.lineTo(18,hy-2);g.lineTo(7,hy+10);g.stroke()}
if(kind==="knight"){g.fillStyle="#e2e8f0";g.beginPath();g.arc(0,hy-2,17,Math.PI,0);g.lineTo(17,hy+8);g.lineTo(-17,hy+8);g.closePath();g.fill();g.fillStyle=accent;g.fillRect(-2,hy-27,5,17);g.fillStyle="#111827";g.fillRect(-11,hy-1,22,4)}
else if(kind==="golem"){g.fillStyle=body;g.beginPath();g.roundRect(-16,hy-17,32,27,7);g.fill();g.fillStyle=accent;g.fillRect(-13,hy-8,8,5);g.fillRect(5,hy-8,8,5)}
else{g.fillStyle=hit?"#fff":belly;g.beginPath();g.ellipse(0,hy,17,14,0,0,7);g.fill();
g.fillStyle="#111827";if(hit){g.font="bold 10px sans-serif";g.textAlign="center";g.fillText("><",0,hy+1)}else{g.beginPath();g.arc(-6,hy-2,2.7,0,7);g.arc(6,hy-2,2.7,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(-5,hy-3,1,0,7);g.arc(7,hy-3,1,0,7);g.fill()}
if(kind==="bird"){g.fillStyle="#f59e0b";g.beginPath();g.moveTo(-5,hy+3);g.lineTo(0,hy+12);g.lineTo(6,hy+3);g.fill()}
else if(kind==="snake"){g.strokeStyle="#ef4444";g.lineWidth=2;g.beginPath();g.moveTo(0,hy+6);g.lineTo(0,hy+13);g.moveTo(0,hy+13);g.lineTo(-4,hy+17);g.moveTo(0,hy+13);g.lineTo(4,hy+17);g.stroke()}
else{g.fillStyle="#dc2626";g.beginPath();g.ellipse(0,hy+4,4,3,0,0,7);g.fill();g.strokeStyle="#111827";g.lineWidth=2;g.beginPath();g.arc(0,hy+7,7,.15*Math.PI,.85*Math.PI);g.stroke();
g.fillStyle="#fff";g.beginPath();g.moveTo(-7,hy+10);g.lineTo(-4,hy+17);g.lineTo(-1,hy+10);g.moveTo(7,hy+10);g.lineTo(4,hy+17);g.lineTo(1,hy+10);g.fill()}}
g.fillStyle="rgba(244,114,182,.5)";g.beginPath();g.arc(-12,hy+5,3.5,0,7);g.arc(12,hy+5,3.5,0,7);g.fill();
if(m.elite||m.rank||m.name==="日王"){g.fillStyle="#facc15";g.font="21px sans-serif";g.textAlign="center";g.fillText("♛",0,hy-31)}
g.restore();
queueNamePlate(a,b-(78*sc)-(m.labelDy||0),(m.mutant?"🧬":"")+m.name+" Lv"+m.lv+(m.adapt&&m.adapt.key!=="none"?" · 🧬"+m.adapt.label:"")+(m.behavior&&m.behavior!=="normal"?" · "+({split:"🧬分裂",charge:"💨衝鋒",ranged:"🏹遠程"}[m.behavior]||""):"")+(m.shieldVal>0?" 🔷"+Math.round(m.shieldVal):""),m.max?m.hp/m.max:1)}

function npcHint(g,x,y,t,txt){let[a,b]=iso(x,y),bob=Math.sin(t/320)*3;g.font="bold 11px sans-serif";let tw=g.measureText(txt).width;g.fillStyle="rgba(120,53,15,.92)";g.beginPath();g.roundRect(a-tw/2-7,b-112+bob,tw+14,19,9);g.fill();g.strokeStyle="#facc15";g.lineWidth=1.6;g.stroke();g.beginPath();g.moveTo(a-5,b-93+bob);g.lineTo(a+5,b-93+bob);g.lineTo(a,b-86+bob);g.closePath();g.fillStyle="rgba(120,53,15,.92)";g.fill();g.fillStyle="#fff7ed";g.textAlign="center";g.fillText(txt,a,b-99+bob)}
function person(g,x,y,color,label,scale,t,isHero,style){let[a,b]=iso(x,y),moving=isHero?heroMoving:true;
let phase=isHero?walkDist*5.6:t/115+x*2.2,bob=moving?Math.abs(Math.sin(phase))*4:Math.sin(t/420+x)*1.2,atk=isHero&&t-heroAnim.atkAt<260,ap=atk?(t-heroAnim.atkAt)/260:0;
let skins=["#ffe0bd","#f1c27d","#ffdbac","#e0ac69"],skin=isHero?"#ffe0bd":skins[(style||0)%skins.length];
let hairs=["#1f2937","#6b3410","#374151","#92400e"],hair=isHero?"#3b2314":hairs[(style||0)%hairs.length];
let charAsset=characterAsset(isHero?"hero":["merchant","mage","traveler"][(style||0)%3]);
if(assetImage(charAsset)){
 let normal=visualMode()==="normal",w=(normal?74:84)*scale,h=(normal?108:84)*scale,x=a-w/2,y=b+30*scale-h-bob;
 let dist=isHero?heroSpeedNow:0;
 let pState="idle",pProg=null;
 if(isHero){
   if(heroAnim.deathAt&&t-heroAnim.deathAt<900){pState="death";pProg=clamp((t-heroAnim.deathAt)/900,0,1)}
   else if(t-heroAnim.hurtAt<220){pState="hurt";pProg=clamp((t-heroAnim.hurtAt)/220,0,1)}
   else if(t-heroAnim.castAt<425){pState="cast";pProg=clamp((t-heroAnim.castAt)/425,0,1)}
   else if(atk){pState="attack";pProg=ap}
   else if(t-heroAnim.victoryAt<650){pState="victory";pProg=clamp((t-heroAnim.victoryAt)/650,0,1)}
   else if(dist>3.45)pState="run";else if(moving)pState="walk"; /* 自動巡邏速度3.0播走路幀，手動大推才跑 */
   /* 朝向由 updateMovement 依螢幕速度設定 */
 }else pState=(Math.floor(t/2400+x)%3===0)?"idle":"walk";
 let pf=spriteFrame(pState,t,x*.13,pProg,isHero&&(pState==="walk"||pState==="run")?walkDist:null);
 let facing=isHero?heroAnim.dir:1;
 /* 主角真動作幀（7 動作×4 幀）：揮刀手臂與劍真的揮動，程序變形只留輕微位移 */
 let frameAsset=null;
 if(isHero){let fi=pProg!=null?Math.min(3,Math.floor(pProg*4)):(pState==="walk"||pState==="run")?Math.floor(walkDist*2.4)%4:Math.floor(t/280)%4;
  frameAsset=heroFrameAsset(pState,fi);
  if(frameAsset&&assetImage(frameAsset)){charAsset=frameAsset;w=(normal?126:102)*scale;h=(normal?134:108)*scale;
   pf={...pf,dx:pf.dx*.35,dy:pf.dy*.3,rot:0,sx:1,sy:1,alpha:1}}}
 g.fillStyle="rgba(0,0,0,.36)";g.beginPath();g.ellipse(a,b+27*scale,24*scale,8*scale,0,0,7);g.fill();
 if(isHero)drawHeroCosmetic(g,a,b,scale,t,true);
 drawSpriteAura(g,a,b,w,h,pState,t,scale);
 g.save();g.translate(a+pf.dx*scale*facing,b+30*scale+pf.dy*scale);g.rotate(pf.rot*facing);g.scale(facing*pf.sx,pf.sy);
 drawAsset(g,charAsset,-w/2,-h,w,h);
 /* 背面方向不再畫披風覆蓋：AI 立繪本身有披風，舊覆蓋會把整個人蓋成紅色大方塊（Zhang 截圖） */
 g.restore();
 if(isHero)drawHeroCosmetic(g,a,b,scale,t,false);
 if(isHero&&t-heroAnim.hurtAt<200){g.fillStyle="rgba(239,68,68,.28)";g.beginPath();g.arc(a,b-18*scale,30*scale,0,7);g.fill()}
 queueNamePlate(a,b-(visualMode()==="normal"?118:80)*scale,label,null);return}
if(isHero)drawHeroCosmetic(g,a,b,scale,t,true);
g.save();g.translate(a,b-bob);g.scale(scale,scale*(visualMode()==="normal"?1.32:1));
g.fillStyle="rgba(0,0,0,.32)";g.beginPath();g.ellipse(0,25+bob,20,7,0,0,7);g.fill();
if(isHero){let wave=Math.sin(t/190)*3;g.fillStyle="#7c2d12";g.beginPath();g.moveTo(-7,-19);g.quadraticCurveTo(-29,2+wave,-17,24);g.lineTo(1,15);g.closePath();g.fill();g.fillStyle="#991b1b";g.beginPath();g.moveTo(-7,-19);g.quadraticCurveTo(-20,1+wave,-13,20);g.lineTo(0,13);g.closePath();g.fill()}
else if(style===1){g.fillStyle="#065f46";g.beginPath();g.moveTo(-8,-16);g.quadraticCurveTo(-22,6,-13,22);g.lineTo(0,13);g.closePath();g.fill()}
let leg=moving?Math.sin(phase)*8:0;g.strokeStyle=isHero?"#1e3a5f":"#334155";g.lineWidth=7;g.lineCap="round";
g.beginPath();g.moveTo(-4,8);g.lineTo(-5+leg,21);g.moveTo(5,8);g.lineTo(6-leg,21);g.stroke();
g.fillStyle="#292524";g.beginPath();g.ellipse(-5+leg,23,6,3.5,0,0,7);g.ellipse(7-leg,23,6,3.5,0,0,7);g.fill();
/* 服裝/盔甲 */
g.fillStyle=color;g.beginPath();g.ellipse(0,-4,16,18,0,0,7);g.fill();
g.fillStyle="rgba(255,255,255,.34)";g.beginPath();g.ellipse(-6,-11,6,11,-.4,0,7);g.fill();
if(isHero){g.fillStyle="#93c5fd";g.beginPath();g.ellipse(0,-10,12,9,0,0,7);g.fill();g.strokeStyle="#dbeafe";g.lineWidth=2;g.beginPath();g.moveTo(-11,-7);g.quadraticCurveTo(0,-1,11,-7);g.stroke();
g.fillStyle="#facc15";g.beginPath();g.arc(0,-11,4,0,7);g.fill();g.fillStyle="#7c3aed";g.beginPath();g.arc(0,-11,2,0,7);g.fill()}
else if(style===0){g.fillStyle="#fde68a";g.fillRect(-13,-13,26,5);g.fillStyle="#92400e";g.fillRect(8,-3,11,13)}
else if(style===2){g.strokeStyle="#e2e8f0";g.lineWidth=3;g.beginPath();g.moveTo(-10,-15);g.lineTo(10,5);g.stroke()}
g.fillStyle="#92400e";g.fillRect(-14,4,28,5);g.fillStyle="#facc15";g.fillRect(-4,4,8,5);
let armSwing=moving?Math.sin(phase)*6:0;
g.strokeStyle=skin;g.lineWidth=6;g.beginPath();g.moveTo(-13,-10);g.lineTo(-20,2-armSwing);g.stroke();
if(isHero){let ang=atk?-2.25+ap*3.55:-.48;g.save();g.translate(13,-11);g.rotate(ang);g.strokeStyle=skin;g.beginPath();g.moveTo(0,0);g.lineTo(10,4);g.stroke();
let grad=g.createLinearGradient(10,0,38,0);grad.addColorStop(0,"#f8fafc");grad.addColorStop(1,"#93c5fd");g.fillStyle=grad;g.beginPath();g.moveTo(11,1);g.lineTo(35,-5);g.lineTo(40,-1);g.lineTo(35,3);g.lineTo(11,7);g.closePath();g.fill();
g.strokeStyle="#f59e0b";g.lineWidth=3;g.beginPath();g.moveTo(12,-1);g.lineTo(12,9);g.stroke();g.fillStyle="#7c3aed";g.beginPath();g.arc(10,4,3,0,7);g.fill();g.restore();
g.fillStyle="#92400e";g.beginPath();g.moveTo(-26,-16);g.lineTo(-11,-16);g.lineTo(-12,7);g.lineTo(-18,15);g.lineTo(-25,7);g.closePath();g.fill();
g.strokeStyle="#facc15";g.lineWidth=2;g.stroke();g.fillStyle="#2563eb";g.beginPath();g.moveTo(-23,-12);g.lineTo(-14,-12);g.lineTo(-15,5);g.lineTo(-18,10);g.lineTo(-22,5);g.closePath();g.fill();g.fillStyle="#fde68a";g.font="bold 10px sans-serif";g.textAlign="center";g.fillText("✦",-18,-1)}
else{g.strokeStyle=skin;g.beginPath();g.moveTo(13,-10);g.lineTo(20,2+armSwing);g.stroke();
if(style===1){g.strokeStyle="#92400e";g.lineWidth=3;g.beginPath();g.moveTo(20,8);g.lineTo(24,-24);g.stroke();g.fillStyle="#4ade80";g.beginPath();g.arc(24,-27,5,0,7);g.fill()}}
/* 頭/髮型/臉 */
g.fillStyle=skin;g.beginPath();g.arc(0,-28,13.5,0,7);g.fill();
g.fillStyle=hair;
if(isHero){g.beginPath();g.arc(0,-32,13.5,Math.PI,0);g.fill();g.beginPath();g.moveTo(-14,-32);g.lineTo(-9,-47);g.lineTo(-3,-36);g.lineTo(2,-49);g.lineTo(6,-36);g.lineTo(12,-45);g.lineTo(14,-31);g.quadraticCurveTo(6,-38,0,-34);g.quadraticCurveTo(-7,-38,-14,-32);g.fill()}
else if(style===0){g.beginPath();g.arc(0,-34,13,Math.PI,0);g.fill();g.fillRect(-14,-34,28,5)}
else if(style===1){g.beginPath();g.arc(0,-31,14,Math.PI*.95,Math.PI*2.05);g.fill();g.beginPath();g.ellipse(-13,-24,5,12,.2,0,7);g.ellipse(13,-24,5,12,-.2,0,7);g.fill();g.fillStyle="#f472b6";g.beginPath();g.arc(10,-40,4,0,7);g.fill()}
else{g.beginPath();g.arc(0,-33,13.5,Math.PI,0);g.fill();g.fillStyle="#475569";g.beginPath();g.ellipse(0,-42,17,5,0,0,7);g.fill();g.fillRect(-9,-52,18,11)}
g.strokeStyle="#3b2314";g.lineWidth=1.7;g.beginPath();g.moveTo(-7,-32);g.lineTo(-2,-31);g.moveTo(2,-31);g.lineTo(7,-32);g.stroke();
g.fillStyle="#111827";g.beginPath();g.arc(-4.5,-27.5,1.9,0,7);g.arc(4.5,-27.5,1.9,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(-4,-28.2,.7,0,7);g.arc(5,-28.2,.7,0,7);g.fill();
g.strokeStyle="#c27b58";g.lineWidth=1.4;g.beginPath();g.moveTo(0,-26);g.lineTo(-1,-23);g.stroke();
g.fillStyle="rgba(244,114,182,.55)";g.beginPath();g.arc(-8.5,-22.5,3.2,0,7);g.arc(8.5,-22.5,3.2,0,7);g.fill();
g.strokeStyle="#9a3412";g.lineWidth=1.7;g.beginPath();g.arc(0,-23.5,4.2,.2*Math.PI,.8*Math.PI);g.stroke();
if(isHero&&t-heroAnim.hurtAt<200){g.fillStyle="rgba(239,68,68,.32)";g.beginPath();g.arc(0,-14,25,0,7);g.fill()}
g.restore();if(isHero)drawHeroCosmetic(g,a,b,scale,t,false);
queueNamePlate(a,b-(visualMode()==="normal"?118:80)*scale,label,null)}

function drawFx(g,t){let fc=fxColors();fx=fx.filter(f=>t-f.t0<520);fx.forEach(f=>{let p=(t-f.t0)/520,[a,b]=iso(f.x,f.y),[c,d]=iso(f.tx??f.x,f.ty??f.y);g.save();g.globalAlpha=1-p;
if(f.kind==="重擊"){g.strokeStyle=fc[0];g.lineWidth=6;g.beginPath();g.arc(c,d-18,30,-2.4+p*2.6,-1.2+p*2.6);g.stroke();g.strokeStyle=fc[1];g.lineWidth=3;g.beginPath();g.arc(c,d-18,38,-2.4+p*2.6,-1.2+p*2.6);g.stroke()}
else if(f.kind==="盾擊"){g.strokeStyle=fc[0];g.lineWidth=5;g.beginPath();g.arc(c,d-16,12+p*30,0,7);g.stroke()}
else if(f.kind==="ring"){g.strokeStyle=f.color;g.lineWidth=5;g.beginPath();g.ellipse(a,b+14,16+p*64,7+p*26,0,0,7);g.stroke();g.beginPath();g.ellipse(a,b-24-p*36,24,9,0,0,7);g.stroke()}
else{let x=a+(c-a)*p,y=b-30+(d-24-(b-30))*p-Math.sin(p*Math.PI)*36;
if(f.kind==="重矢"){g.save();g.translate(x,y);g.rotate(Math.atan2(d-b,c-a));g.strokeStyle="#92400e";g.lineWidth=3;g.beginPath();g.moveTo(-16,0);g.lineTo(14,0);g.stroke();g.fillStyle="#e2e8f0";g.beginPath();g.moveTo(14,-5);g.lineTo(24,0);g.lineTo(14,5);g.fill();g.fillStyle=fc[0];g.beginPath();g.moveTo(-16,0);g.lineTo(-24,-6);g.lineTo(-22,0);g.lineTo(-24,6);g.fill();g.restore()}
else{let gr=g.createRadialGradient(x,y,1,x,y,18);gr.addColorStop(0,"#fff");gr.addColorStop(.4,f.color||fc[1]); /* 屬性系技能用該系顏色 */gr.addColorStop(1,"rgba(124,58,237,0)");g.fillStyle=gr;g.beginPath();g.arc(x,y,18,0,7);g.fill()}}
g.restore()});
particles=particles.filter(p=>t-p.t0<800);particles.forEach(p=>{let age=(t-p.t0)/1000,[a,b]=iso(p.x+p.vx*age,p.y+p.vy*age);g.save();g.globalAlpha=1-age/.8;g.fillStyle=p.color;g.beginPath();g.arc(a,b-24+age*age*90,3.2,0,7);g.fill();g.restore()})}
/* 效能：靜態背景（天空/地磚/裝飾/漸層）預渲染成一張圖快取，
   每幀只貼背景＋畫人物怪物特效，不再重畫 168 格地磚與多層全屏漸層。
   場景/世界線/建築/尺寸/圖檔載入變化時才重建。 */
function lamp(g,a,b,s,t){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(a,b+3,10*s,4*s,0,0,7);g.fill();
let gr=g.createRadialGradient(a,b-42*s,2,a,b-42*s,34*s);gr.addColorStop(0,"rgba(253,224,130,.75)");gr.addColorStop(1,"rgba(253,224,130,0)");g.fillStyle=gr;g.beginPath();g.arc(a,b-42*s,34*s,0,7);g.fill();
g.fillStyle="#2b2620";g.fillRect(a-2*s,b-40*s,4*s,42*s);g.fillRect(a-7*s,b+1*s,14*s,4*s);
g.fillStyle="#f6d67c";g.fillRect(a-6*s,b-52*s,12*s,14*s);g.strokeStyle="#2b2620";g.lineWidth=2*s;g.strokeRect(a-6*s,b-52*s,12*s,14*s);
g.fillStyle="#3a332a";g.beginPath();g.moveTo(a-9*s,b-52*s);g.lineTo(a,b-62*s);g.lineTo(a+9*s,b-52*s);g.closePath();g.fill()}
function fence(g,a,b,s){g.strokeStyle="#6d4c2f";g.lineWidth=3.4*s;g.lineCap="round";
[-20,-7,7,20].forEach(dx=>{g.beginPath();g.moveTo(a+dx*s,b+4*s-Math.abs(dx)*.14*s);g.lineTo(a+dx*s,b-16*s-Math.abs(dx)*.14*s);g.stroke()});
g.lineWidth=2.6*s;g.beginPath();g.moveTo(a-24*s,b-11*s);g.lineTo(a+24*s,b-17*s);g.moveTo(a-24*s,b-3*s);g.lineTo(a+24*s,b-9*s);g.stroke()}
function barrel(g,a,b,s){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(a,b+4,13*s,5*s,0,0,7);g.fill();
let gr=g.createLinearGradient(a-11*s,0,a+11*s,0);gr.addColorStop(0,"#5d3d22");gr.addColorStop(.45,"#96683c");gr.addColorStop(1,"#4c3018");g.fillStyle=gr;
g.beginPath();g.moveTo(a-10*s,b-20*s);g.quadraticCurveTo(a-13*s,b-8*s,a-10*s,b+3*s);g.lineTo(a+10*s,b+3*s);g.quadraticCurveTo(a+13*s,b-8*s,a+10*s,b-20*s);g.closePath();g.fill();
g.fillStyle="#a97a48";g.beginPath();g.ellipse(a,b-20*s,10*s,4*s,0,0,7);g.fill();g.strokeStyle="#33302c";g.lineWidth=2.4*s;
[-15,-4].forEach(dy=>{g.beginPath();g.ellipse(a,b+dy*s,11.6*s,4.4*s,0,0,Math.PI);g.stroke()})}
function bush(g,a,b,s,t){g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(a,b+4,18*s,6*s,0,0,7);g.fill();
[[0,-13,15],[-12,-7,11],[12,-7,11]].forEach(c=>{let gr=g.createRadialGradient(a+(c[0]-4)*s,b+(c[1]-5)*s,2,a+c[0]*s,b+c[1]*s,c[2]*s);gr.addColorStop(0,"#5da24e");gr.addColorStop(1,"#2c5c2e");g.fillStyle=gr;g.beginPath();g.arc(a+c[0]*s,b+c[1]*s,c[2]*s,0,7);g.fill()});
g.fillStyle="#e8798a";[[-8,-16],[5,-20],[11,-9],[-2,-8]].forEach(c=>{g.beginPath();g.arc(a+c[0]*s,b+c[1]*s,2.1*s,0,7);g.fill()})}
function signpost(g,a,b,s){g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(a,b+3,10*s,4*s,0,0,7);g.fill();
g.fillStyle="#5d3d22";g.fillRect(a-2.4*s,b-34*s,4.8*s,36*s);
g.fillStyle="#8a6136";g.beginPath();g.moveTo(a-3*s,b-34*s);g.lineTo(a+22*s,b-34*s);g.lineTo(a+28*s,b-29*s);g.lineTo(a+22*s,b-24*s);g.lineTo(a-3*s,b-24*s);g.closePath();g.fill();
g.fillStyle="#75522e";g.beginPath();g.moveTo(a+3*s,b-22*s);g.lineTo(a-20*s,b-22*s);g.lineTo(a-26*s,b-17*s);g.lineTo(a-20*s,b-12*s);g.lineTo(a+3*s,b-12*s);g.closePath();g.fill();
g.fillStyle="#f3e2c7";g.font="bold "+Math.round(9*s)+"px sans-serif";g.textAlign="center";g.fillText("諸天",a+11*s,b-26.5*s);g.fillText("中樞",a-10*s,b-14.5*s)}
function well(g,a,b,s){g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(a,b+8,26*s,9*s,0,0,7);g.fill();
g.fillStyle="#8d8578";g.beginPath();g.ellipse(a,b,24*s,12*s,0,0,7);g.fill();g.fillStyle="#6f675c";g.fillRect(a-24*s,b,48*s,10*s);
g.beginPath();g.ellipse(a,b+10*s,24*s,9*s,0,0,Math.PI);g.fill();
g.fillStyle="#1d2b33";g.beginPath();g.ellipse(a,b-1*s,17*s,8*s,0,0,7);g.fill();g.fillStyle="rgba(125,211,252,.5)";g.beginPath();g.ellipse(a-4*s,b-2*s,8*s,3*s,0,0,7);g.fill();
g.strokeStyle="#5d3d22";g.lineWidth=4*s;g.beginPath();g.moveTo(a-20*s,b+4*s);g.lineTo(a-20*s,b-34*s);g.moveTo(a+20*s,b+4*s);g.lineTo(a+20*s,b-34*s);g.stroke();
g.fillStyle="#8a3b2a";g.beginPath();g.moveTo(a-28*s,b-32*s);g.lineTo(a,b-50*s);g.lineTo(a+28*s,b-32*s);g.lineTo(a,b-24*s);g.closePath();g.fill();
g.strokeStyle="#3a332a";g.lineWidth=1.6*s;g.beginPath();g.moveTo(a,b-30*s);g.lineTo(a,b-12*s);g.stroke();g.fillStyle="#6d4c2f";g.fillRect(a-5*s,b-13*s,10*s,8*s)}
/* 環境視覺：枯樹（腐敗時取代部分綠樹，枯枝無葉） */
function deadTree(g,a,b,s,t){g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(a,b+4,15*s,5*s,0,0,7);g.fill();
g.strokeStyle="#4a3a30";g.lineCap="round";g.lineWidth=5*s;g.beginPath();g.moveTo(a,b+2*s);g.quadraticCurveTo(a-3*s,b-22*s,a-2*s,b-40*s);g.stroke();
g.lineWidth=3*s;[[-2,-34,-20,-50],[-2,-38,14,-56],[-2,-28,-16,-34],[-2,-30,16,-40]].forEach(br=>{g.beginPath();g.moveTo(a+br[0]*s,b+br[1]*s);g.quadraticCurveTo(a+(br[0]+br[2])/2*s,b+(br[1]+br[3])/2*s-4*s,a+br[2]*s,b+br[3]*s);g.stroke()});
g.fillStyle="rgba(90,70,50,.8)";for(let i=0;i<5;i++){g.beginPath();g.ellipse(a-14*s+i*7*s,b+3*s,3*s,1.4*s,0,0,7);g.fill()}}
let _bgCache=null,_bgKey="";
function drawBackground(g,t,W,H,scene,wl,cor,mp){
let sky=g.createLinearGradient(0,0,0,H);let skies={"光":["#7dd3fc","#fef9c3"],"重生":["#8fd3ff","#e0f2fe"],"混沌":["#a78bfa","#fbcfe8"],"災厄":["#7f1d1d","#f59e0b"],"裂隙":["#1e1b4b","#7c3aed"],"廢墟":["#64748b","#cbd5e1"]};
if(scene==="star"){sky.addColorStop(0,"#1e1b4b");sky.addColorStop(.5,"#6d28d9");sky.addColorStop(.58,"#b45309");sky.addColorStop(1,"#451a03")}
else if(scene==="preset"){let cw=curWorld();sky.addColorStop(0,cw.sky[0]);sky.addColorStop(.55,cw.sky[1]);sky.addColorStop(.58,cw.tile[0]);sky.addColorStop(1,cw.tile[1])}
else if(scene==="cave"){sky.addColorStop(0,"#09090b");sky.addColorStop(.55,"#292524");sky.addColorStop(1,"#171412")}
else if(scene==="tower"){sky.addColorStop(0,"#312e81");sky.addColorStop(.48,"#7c6aae");sky.addColorStop(.56,"#57534e");sky.addColorStop(1,"#292524")}
else{sky.addColorStop(0,skies[wl][0]);sky.addColorStop(.55,skies[wl][1]);sky.addColorStop(.56,"#5d8a4e");sky.addColorStop(1,"#3d6634")}
g.fillStyle=sky;g.fillRect(0,0,W,H);
{let _em=typeof envMood==="function"?envMood():null; /* 環境光影：腐敗灰紅壓暗、繁榮金色明亮（感覺先行） */
 if(_em&&scene!=="cave"){if(_em.cor>40){g.fillStyle=`rgba(80,40,60,${Math.min(.38,(_em.cor-40)/160)})`;g.fillRect(0,0,W,H);
   if(_em.cor>65){let rg=g.createLinearGradient(0,0,0,H*.6);rg.addColorStop(0,`rgba(160,30,30,${Math.min(.30,(_em.cor-65)/120)})`);rg.addColorStop(1,"rgba(160,30,30,0)");g.fillStyle=rg;g.fillRect(0,0,W,H*.6)}}
  else if(_em.tier>=3){let gg=g.createRadialGradient(W*.5,H*.2,10,W*.5,H*.2,W*.7);gg.addColorStop(0,`rgba(253,224,130,${_em.tier>=4?.30:.18})`);gg.addColorStop(1,"rgba(253,224,130,0)");g.fillStyle=gg;g.fillRect(0,0,W,H)}}}
if(scene!=="star"&&scene!=="preset")drawAsset(g,scene==="cave"?ASSET_PATHS.maps.backgroundCave:scene==="tower"?ASSET_PATHS.maps.backgroundTower:ASSET_PATHS.maps.backgroundField,0,0,W,H,scene==="village"?.38:.52);
if(scene==="preset"){let cw=curWorld();for(let i=0;i<30;i++){let sx=hash(i,7)*W,sy=hash(i,13)*H*.55,tw=.35+.65*Math.abs(Math.sin(t/500+i));g.save();g.globalAlpha=tw;g.fillStyle=cw.sky[2];g.beginPath();g.arc(sx,sy,i%9?1.4:2.6,0,7);g.fill();g.restore()}g.fillStyle=cw.sky[2];g.globalAlpha=.9;g.beginPath();g.arc(W*.82,H*.14,24,0,7);g.fill();g.globalAlpha=1;if(cw.elem==="moon"||cw.elem==="dark"||cw.elem==="black"){g.fillStyle=cw.sky[0];g.beginPath();g.arc(W*.82+11,H*.12,20,0,7);g.fill()}}
if(scene==="star"){g.fillStyle="rgba(76,29,149,.45)";g.fillRect(0,0,W,H);for(let i=0;i<36;i++){let sx=hash(i,7)*W,sy=hash(i,13)*H*.55,tw=.4+.6*Math.abs(Math.sin(t/500+i));g.fillStyle=`rgba(253,224,71,${tw})`;g.beginPath();g.arc(sx,sy,i%9?1.4:2.6,0,7);g.fill()}g.fillStyle="rgba(253,224,71,.9)";g.beginPath();g.arc(W*.82,H*.14,26,0,7);g.fill();g.fillStyle="rgba(30,27,75,.85)";g.beginPath();g.arc(W*.82+12,H*.12,22,0,7);g.fill()}
/* 寫實感場景氛圍（參考寫實戰鬥影片的組織與光影，不抄素材）：
   遠景剪影＋大氣透視霧＋暖色夕照邊光＋地面碎屑質感＋色調分級 */
{let warm=scene==="star"||scene==="preset"?"rgba(250,204,21,":scene==="cave"?"rgba(245,158,11,":scene==="tower"?"rgba(196,181,253,":"rgba(251,146,60,";
 let sun=g.createRadialGradient(W*.78,H*.16,10,W*.78,H*.16,W*.55);
 sun.addColorStop(0,warm+".42)");sun.addColorStop(.45,warm+".14)");sun.addColorStop(1,warm+"0)");
 g.fillStyle=sun;g.fillRect(0,0,W,H);
 g.fillStyle=scene==="cave"?"rgba(12,10,9,.55)":"rgba(30,27,45,.42)";
 for(let i=0;i<7;i++){let bx=W*i/6+((i*47)%30),bh=H*(.20+((i*37)%14)/100),bw=54+((i*29)%46);
  g.fillRect(bx-bw/2,H*.56-bh,bw,bh);g.beginPath();g.moveTo(bx-bw/2-6,H*.56-bh);g.lineTo(bx,H*.56-bh-22-((i*13)%18));g.lineTo(bx+bw/2+6,H*.56-bh);g.closePath();g.fill()}
 let haze=g.createLinearGradient(0,H*.30,0,H*.62);
 haze.addColorStop(0,"rgba(226,232,240,0)");haze.addColorStop(.75,"rgba(226,232,240,.20)");haze.addColorStop(1,"rgba(226,232,240,0)");
 g.fillStyle=haze;g.fillRect(0,H*.30,W,H*.32);
 for(let i=0;i<36;i++){let gx=hash(i,31)*W,gy=H*.58+hash(i,47)*H*.40,gs=1+hash(i,59)*2.6;
  g.fillStyle=i%3?"rgba(0,0,0,.20)":"rgba(255,255,255,.14)";g.beginPath();g.ellipse(gx,gy,gs*1.8,gs*.7,0,0,7);g.fill()}
 let grade=g.createLinearGradient(0,0,0,H);
 grade.addColorStop(0,"rgba(251,191,36,.07)");grade.addColorStop(.55,"rgba(0,0,0,0)");grade.addColorStop(1,"rgba(15,23,42,.20)");
 g.fillStyle=grade;g.fillRect(0,0,W,H)}
if(scene==="field"||scene==="village"){g.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<5;i++){let cx=((i*230+t/90)%(W+220))-110,cy=26+i*17;g.beginPath();g.ellipse(cx,cy,42,13,0,0,7);g.ellipse(cx+30,cy+4,32,10,0,0,7);g.fill()}
g.fillStyle=wl==="裂隙"||wl==="災厄"?"rgba(30,20,50,.75)":"rgba(71,105,140,.55)";
g.beginPath();g.moveTo(0,H*.56);for(let i=0;i<=8;i++)g.lineTo(W*i/8,H*.56-34-Math.abs(Math.sin(i*2.3))*64);g.lineTo(W,H*.56);g.fill()}
else if(scene==="cave"){g.fillStyle="#1c1917";for(let i=0;i<12;i++){let x=W*i/11;g.beginPath();g.moveTo(x-28,0);g.lineTo(x+24,0);g.lineTo(x,H*(.13+((i*37)%20)/100));g.closePath();g.fill()}
for(let i=0;i<7;i++){let x=40+i*(W-80)/6,y=H*.2+((i*53)%70);let gr=g.createRadialGradient(x,y,2,x,y,58);gr.addColorStop(0,"rgba(251,191,36,.75)");gr.addColorStop(1,"rgba(251,191,36,0)");g.fillStyle=gr;g.beginPath();g.arc(x,y,58,0,7);g.fill();g.fillStyle="#f59e0b";g.beginPath();g.ellipse(x,y,6,13+Math.sin(t/120+i)*2,0,0,7);g.fill()}}
else{g.fillStyle="rgba(30,27,75,.72)";for(let i=0;i<4;i++){let x=40+i*(W-80)/3;g.beginPath();g.roundRect(x-24,H*.08,48,H*.34,22);g.fill();g.strokeStyle="#c4b5fd";g.lineWidth=3;g.stroke();g.fillStyle="rgba(191,219,254,.5)";g.fillRect(x-14,H*.13,28,H*.24);g.fillStyle="rgba(30,27,75,.72)"}
g.fillStyle="#7c2d12";for(let i=0;i<3;i++){let x=80+i*(W-160)/2;g.fillRect(x-16,H*.05,32,74);g.fillStyle="#fde68a";g.font="bold 18px sans-serif";g.textAlign="center";g.fillText("✦",x,H*.05+42);g.fillStyle="#7c2d12"}}
view.scale=Math.max(W/980,H/560);view.ox=W/2-450*view.scale;view.oy=H*.52-215*view.scale;
g.save();g.translate(view.ox,view.oy);g.scale(view.scale,view.scale);
currentScene=scene;let deco=[];
for(let x=-7;x<7;x++)for(let y=-6;y<6;y++){let h=hash(x,y),base;
if(wl==="災厄"||wl==="裂隙")base=(x+y)%2?"#5b4a63":"#4c3d57";else if(wl==="廢墟")base=(x+y)%2?"#8a8f6a":"#7a8060";else if(wl==="光")base=(x+y)%2?"#8fd06f":"#7cbf5e";else base=(x+y)%2?"#6f9a58":"#628c4f";
if(scene==="star")base=(x+y)%2?"#6d28d9":"#4c1d95";else if(scene==="preset")base=(x+y)%2?curWorld().tile[0]:curWorld().tile[1];else if(scene==="cave")base=(x+y)%2?"#4a4038":"#3d342d";else if(scene==="tower")base=(x+y)%2?"#6b6472":"#5b5464";else if(mp.band>=2)base=(x+y)%2?"#7a6a8f":"#695a82";
let[a,b]=tile(g,x,y,base);
/* 地面質感：確定性噪點、草簇、石縫；野外加土路與石板廣場（往影片場景密度靠，原創繪製） */
{let h2=hash(x*3+9,y*7-4);g.save();g.beginPath();g.moveTo(a,b-22);g.lineTo(a+44,b);g.lineTo(a,b+22);g.lineTo(a-44,b);g.closePath();g.clip();
for(let i=0;i<3;i++){let px=a-36+hash(x+i*13,y-i*7)*72,py=b-16+hash(x-i*5,y+i*11)*32;
 if(scene==="field"||scene==="village"){g.strokeStyle=i%2?"rgba(38,80,34,.55)":"rgba(160,200,110,.5)";g.lineWidth=1.4;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+2,py-5,px+4,py-7);g.moveTo(px+3,py);g.quadraticCurveTo(px+3,py-6,px+6,py-8);g.stroke()}
 else{g.fillStyle=i%2?"rgba(0,0,0,.20)":"rgba(255,255,255,.10)";g.beginPath();g.ellipse(px,py,3.2,1.6,0,0,7);g.fill()}}
if(scene==="field"||scene==="village"){let pathD=Math.abs((x-y)*.62+Math.sin((x+y)*.55)*1.1); /* 蜿蜒土路 */
 if(pathD<1.05){g.fillStyle="rgba(176,148,104,.88)";g.fillRect(a-46,b-23,92,46);
  for(let i=0;i<6;i++){let px=a-34+hash(x+i*17,y+i*3)*68,py=b-13+hash(x-i*3,y+i*19)*26;g.fillStyle=i%2?"rgba(120,96,64,.5)":"rgba(214,192,150,.55)";g.beginPath();g.ellipse(px,py,4.5,2.2,0,0,7);g.fill()}}
 let plazaD=scene==="village"?Math.hypot(x+.4,y-.2):99; /* 諸天中樞村莊中央石板廣場（練功野外沒有） */
 if(plazaD<3.1){g.fillStyle=(x+y)%2?"rgba(168,160,146,.92)":"rgba(150,142,128,.92)";g.fillRect(a-46,b-23,92,46);
  g.strokeStyle="rgba(90,84,72,.55)";g.lineWidth=1.2;g.beginPath();g.moveTo(a-44,b);g.lineTo(a+44,b);g.moveTo(a,b-22);g.lineTo(a,b+22);g.stroke()}}
g.restore()}
if((scene==="field"||scene==="village")&&h<.06&&Math.abs(x)>1){let _murk=S&&S.corruption>50;if(_murk||!drawAsset(g,ASSET_PATHS.maps.pond,a-38,b-20,76,40)){g.fillStyle=_murk?"rgba(90,110,60,.85)":"rgba(56,189,248,.75)";g.beginPath();g.ellipse(a,b,30,14,0,0,7);g.fill();g.strokeStyle="rgba(255,255,255,.7)";g.beginPath();g.ellipse(a,b,18+Math.sin(t/400+x)*3,8,0,0,7);g.stroke()}}
else if(h<.07)deco.push({k:(scene==="field"||scene==="village")?((S&&S.corruption>60&&h<.045)?"deadtree":"tree"):(scene==="cave"||scene==="star"||scene==="preset")?"crystal":"pillar",a,b,s:.75+h});else if(h<.12)deco.push({k:scene==="star"||scene==="preset"?"crystal":scene==="tower"?"banner":scene==="village"?"bush":"rock",a,b,s:.65+h});
else if((scene==="field"||scene==="village")&&h>=.42&&h<.50)deco.push({k:["lamp","fence","barrel","bush","sign"][Math.floor(h*997)%5],a,b,s:.85+h*.4});
else if((scene==="field"||scene==="village")&&h<.42&&!(S&&S.corruption>55&&h>.30)){if(!drawAsset(g,ASSET_PATHS.maps.flowers,a-30,b-24,60,35)){g.fillStyle=["#fda4af","#fde68a","#fff","#c4b5fd"][Math.floor(h*97)%4];for(let i=0;i<3;i++){g.beginPath();g.arc(a-14+i*13,b-4+((i*7)%9),2.4,0,7);g.fill()}}}}
if(S&&scene==="village"){let lit=wl==="光"||S.prosperity>45;
deco.push({k:"house",a:iso(-5.4,-1.6)[0],b:iso(-5.4,-1.6)[1],s:1,roof:"#b45309",lit});
deco.push({k:"house",a:iso(-4.2,-2.8)[0],b:iso(-4.2,-2.8)[1],s:.85,roof:"#7c3aed",lit});
if(S.prosperity>30)deco.push({k:"house",a:iso(-5.8,.2)[0],b:iso(-5.8,.2)[1],s:.8,roof:"#0369a1",lit});
if(S.buildings.farm>0)for(let i=0;i<Math.min(3,S.buildings.farm);i++){let[a,b]=iso(-3.4+i*.9,3.4);deco.push({k:"farm",a,b,s:1})}
if(S.buildings.temple>0){let[a,b]=iso(-2.6,-4);deco.push({k:"temple",a,b,s:1.15})}
if(S.buildings.wall>0)for(let i=0;i<Math.min(6,2+S.buildings.wall);i++){let[a,b]=iso(-4.6+i*.75,2.2-i*.12);deco.push({k:"wall",a,b,s:1})}
deco.push({k:"house",a:iso(-3.2,-3.6)[0],b:iso(-3.2,-3.6)[1],s:.78,roof:"#92400e",lit});
deco.push({k:"house",a:iso(3.8,-4.4)[0],b:iso(3.8,-4.4)[1],s:.72,roof:"#7f1d1d",lit});
deco.push({k:"well",a:iso(-4.4,.9)[0],b:iso(-4.4,.9)[1],s:1});
deco.push({k:"lamp",a:iso(-3.4,-.6)[0],b:iso(-3.4,-.6)[1],s:1});
deco.push({k:"lamp",a:iso(-5.6,1.8)[0],b:iso(-5.6,1.8)[1],s:1});
if(S.corruption>50){[[-2.2,1.8],[2.6,2.8],[-.6,-3.2]].forEach(p=>{let[a,b]=iso(p[0],p[1]);deco.push({k:"barrel",a,b,s:.9})});
 [[1.8,-2.2],[-3.6,3.0]].forEach(p=>{let[a,b]=iso(p[0],p[1]);deco.push({k:"deadtree",a,b,s:.9})})} /* 腐敗：垃圾桶與枯樹進村 */
if(S.prosperity>55&&S.corruption<35){[[-1.8,-1.2],[1.4,1.6],[-3.0,.6]].forEach(p=>{let[a,b]=iso(p[0],p[1]);deco.push({k:"bush",a,b,s:1.1})});
 let[a,b]=iso(.8,-3.4);deco.push({k:"lamp",a,b,s:1.1})} /* 繁榮：花叢與燈火 */
let[pa,pb]=iso(PORTAL.x,PORTAL.y);deco.push({k:"portal",a:pa,b:pb,s:1})}
if(S&&(scene==="star"||scene==="preset")){let[pa,pb]=iso(PORTAL.x,PORTAL.y);deco.push({k:"portal",a:pa,b:pb,s:1})} /* 傳送門只在村莊與預設世界，練功圖沒有 */
deco.sort((p,q)=>p.b-q.b).forEach(d=>{
let decoAsset={tree:[ASSET_PATHS.maps.tree,76,88,42],rock:[ASSET_PATHS.maps.rock,76,57,34],house:[ASSET_PATHS.maps.house,104,91,52],temple:[ASSET_PATHS.maps.temple,110,103,58],portal:[ASSET_PATHS.maps.portal,92,112,48],crystal:[ASSET_PATHS.maps.crystal,78,85,42],pillar:[ASSET_PATHS.maps.pillar,42,70,26],banner:[ASSET_PATHS.maps.banner,46,68,24],farm:[ASSET_PATHS.maps.farm,96,58,28],wall:[ASSET_PATHS.maps.wall,96,64,36]}[d.k];
if(decoAsset&&assetImage(decoAsset[0])){
 let ds=d.s||1,dw=decoAsset[1]*ds,dh=decoAsset[2]*ds;
 drawAsset(g,decoAsset[0],d.a-dw/2,d.b+decoAsset[3]*ds-dh,dw,dh);
 if(d.k==="portal"){let pulse=1+Math.sin(t/280)*.12;g.strokeStyle="rgba(216,180,254,.9)";g.lineWidth=3;g.beginPath();g.ellipse(d.a,d.b+18,38*pulse,12*pulse,0,0,7);g.stroke();portalLabel(g,d.a,d.b,t)}
 if(d.k==="temple"){g.fillStyle="#fde68a";g.font="20px sans-serif";g.textAlign="center";g.fillText("✦",d.a,d.b-58)}
}else if(d.k==="deadtree")deadTree(g,d.a,d.b,d.s,t);else if(d.k==="tree")tree(g,d.a,d.b,d.s,t);else if(d.k==="rock")rock(g,d.a,d.b,d.s);else if(d.k==="house")house(g,d.a,d.b,d.s,d.roof,d.lit);else if(d.k==="portal")portal(g,d.a,d.b,t);
else if(d.k==="crystal"){g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(d.a,d.b+8,24,7,0,0,7);g.fill();g.fillStyle=scene==="star"?"#facc15":scene==="preset"?ELEM_COLOR[curWorld().elem]:ELEM_COLOR[mp.elem];g.globalAlpha=.88;[[-14,28],[0,44],[14,32]].forEach(c=>{g.beginPath();g.moveTo(d.a+c[0]-8,d.b+8);g.lineTo(d.a+c[0],d.b-c[1]);g.lineTo(d.a+c[0]+9,d.b+8);g.closePath();g.fill()});g.globalAlpha=1;g.fillStyle="rgba(255,255,255,.75)";g.beginPath();g.arc(d.a,d.b-28,3,0,7);g.fill()}
else if(d.k==="pillar"){g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(d.a,d.b+10,25,8,0,0,7);g.fill();g.fillStyle="#a8a29e";g.fillRect(d.a-13,d.b-58,26,68);g.fillStyle="#d6d3d1";g.fillRect(d.a-18,d.b-66,36,12);g.fillRect(d.a-18,d.b+4,36,10);g.strokeStyle="#78716c";g.beginPath();g.moveTo(d.a-5,d.b-52);g.lineTo(d.a-5,d.b);g.moveTo(d.a+6,d.b-52);g.lineTo(d.a+6,d.b);g.stroke()}
else if(d.k==="banner"){g.fillStyle="#44403c";g.fillRect(d.a-3,d.b-62,6,72);g.fillStyle="#7c2d12";g.fillRect(d.a+3,d.b-62,28,42);g.fillStyle="#fde68a";g.font="bold 15px sans-serif";g.textAlign="center";g.fillText("✦",d.a+17,d.b-36)}
else if(d.k==="farm"){g.fillStyle="#a16207";g.beginPath();g.ellipse(d.a,d.b,36,17,0,0,7);g.fill();g.strokeStyle="#facc15";g.lineWidth=2;for(let i=-2;i<3;i++){g.beginPath();g.moveTo(d.a+i*12,d.b+8);g.quadraticCurveTo(d.a+i*12+Math.sin(t/300+i)*3,d.b-12,d.a+i*12+5,d.b-20);g.stroke()}}
else if(d.k==="temple"){house(g,d.a,d.b,d.s,"#0f766e",true);g.fillStyle="#fde68a";g.font="20px sans-serif";g.textAlign="center";g.fillText("✦",d.a,d.b-58)}
else if(d.k==="lamp")lamp(g,d.a,d.b,d.s,t);else if(d.k==="fence")fence(g,d.a,d.b,d.s);
else if(d.k==="barrel")barrel(g,d.a,d.b,d.s);else if(d.k==="bush")bush(g,d.a,d.b,d.s,t);
else if(d.k==="sign")signpost(g,d.a,d.b,d.s);else if(d.k==="well")well(g,d.a,d.b,d.s);
else if(d.k==="wall"){g.fillStyle="#94a3b8";g.fillRect(d.a-24,d.b-30,48,36);g.fillStyle="#cbd5e1";for(let i=0;i<4;i++)g.fillRect(d.a-24+i*13,d.b-40,9,12);g.strokeStyle="#64748b";g.strokeRect(d.a-24,d.b-30,48,36)}});
g.restore();
let vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.34)");g.fillStyle=vg;g.fillRect(0,0,W,H);
}
function draw(){let t=Date.now(),c=$("map");if(!c||!c.clientWidth)return;let dpr=Math.min(devicePixelRatio||1,window.__lowQ?1:1.25); /* 效能優化：桌機大畫布 dpr 上限 1.5→1.25，像素量少約三成，畫面幾乎無感 */
if(c.width!==Math.round(c.clientWidth*dpr)||c.height!==Math.round(c.clientHeight*dpr)){c.width=c.clientWidth*dpr;c.height=c.clientHeight*dpr}
let g=c.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);let W=c.clientWidth,H=c.clientHeight;
let wl=S?worldline():"重生",cor=S?S.corruption:25,mp=S?MAPS[S.map]:MAPS[0],scene=(S&&S.inWorld)?(S.worldId==="star"?"star":"preset"):(S&&S.atVillage)?"village":mp.type;
view.scale=Math.max(W/980,H/560);view.ox=W/2-450*view.scale;view.oy=H*.52-215*view.scale;
let bgKey=[scene,S?S.worldId:"",wl,S?S.map:0,mp.band,W,H,dpr,window.__assetGen||0,S?S.buildings.wall+","+S.buildings.farm+","+S.buildings.temple:0,S&&S.prosperity>45?1:0,S&&S.prosperity>30?1:0,S?Math.floor(S.corruption/10):0,S?Math.floor(S.prosperity/10):0].join("|");
if(!_bgCache||_bgKey!==bgKey){_bgKey=bgKey;_bgCache=document.createElement("canvas");
 _bgCache.width=Math.round(W*dpr);_bgCache.height=Math.round(H*dpr);
 let bg2=_bgCache.getContext("2d");bg2.setTransform(dpr,0,0,dpr,0,0);
 drawBackground(bg2,t,W,H,scene,wl,cor,mp)}
let shx=t<shakeUntil?rnd(-5,5):0,shy=t<shakeUntil?rnd(-4,4):0;
g.drawImage(_bgCache,shx,shy,W,H);
currentScene=scene;
g.save();g.translate(view.ox+shx,view.oy+shy);g.scale(view.scale,view.scale);
if(S){let ents=[];
shadows.forEach((s,i)=>{let st=s.name.includes("商人")?0:s.name.includes("隊友")||s.name.includes("阿木")?1:2;ents.push({y:s.x+s.y,f:()=>{person(g,s.x,s.y,["#d97706","#059669","#64748b"][st],s.name,.88,t,false,st);
 let _em=typeof envMood==="function"?envMood():null;if(_em){let[a,b]=iso(s.x,s.y);g.font="13px sans-serif";g.textAlign="center";g.fillText(_em.tier>=3?"😊":_em.tier===2?"😐":_em.tier===1?"😟":"😨",a+26,b-72+Math.sin(t/400+i)*2)} /* NPC 表情隨環境氣氛 */
 if(s.name.includes("商人"))npcHint(g,s.x,s.y,t,"💬 商店")}})});
let dayBoss={x:4.6,y:-3.4,name:"日王",shape:"dragon",asset:bossAsset(),color:"#b91c1c",belly:"#fecaca",scale:1.15,elem:S.mapElem,sub:"chaos",lv:S.lv,elite:true,hp:100,max:100,labelDy:0};
dying=dying.filter(m=>t-m.deathAt<600);dying.forEach(m=>ents.push({y:m.x+m.y-.01,f:()=>monster(g,m,t)}));
layoutMonsters(currentPlace()==="training"&&!monsters.some(m=>m.isBoss)?[...monsters,dayBoss]:[...monsters]).forEach(m=>ents.push({y:m.x+m.y,f:()=>monster(g,m,t)}));
ents.push({y:heroPos.x+heroPos.y,f:()=>person(g,heroPos.x,heroPos.y,"#2563eb",heroLabel(),1.05,t,true)});
ents.sort((p,q)=>p.y-q.y).forEach(e=>e.f());
if(scene==="field"||scene==="village"){g.save();g.globalAlpha=.92;tree(g,iso(-6.4,4.6)[0],iso(-6.4,4.6)[1],1.7,t);tree(g,iso(5.2,5.6)[0],iso(5.2,5.6)[1],1.9,t);bush(g,iso(-1.5,6.2)[0],iso(-1.5,6.2)[1],1.6,t);g.restore()}
drawFx(g,t);
floats=floats.filter(f=>t-f.t0<(f.dur||1400));floats.forEach(f=>{let[a,b]=iso(f.x,f.y),age=(t-f.t0)/(f.dur||1400);g.save();g.globalAlpha=1-age*.85;g.font="bold "+(f.size||16)+"px sans-serif";g.textAlign="center";g.strokeStyle="rgba(0,0,0,.65)";g.lineWidth=4;g.strokeText(f.text,a,b-62-age*40);g.fillStyle=f.color;g.fillText(f.text,a,b-62-age*40);g.restore()})}
if(moveTarget){let[tx,ty]=iso(moveTarget.x,moveTarget.y),pulse=1+Math.sin(t/180)*.18;g.save();g.strokeStyle="rgba(125,211,252,.95)";g.lineWidth=3;g.beginPath();g.ellipse(tx,ty+6,26*pulse,11*pulse,0,0,7);g.stroke();g.fillStyle="#7dd3fc";g.beginPath();g.arc(tx,ty+6,4,0,7);g.fill();g.font="bold 15px sans-serif";g.textAlign="center";g.fillText("🚶",tx,ty-14);g.restore()} /* 手動點擊移動目標標記：點了立刻看得到要走去哪 */
flushNamePlates(g);
g.restore();
if(cor>35){let fog=g.createLinearGradient(0,H*.35,0,H);fog.addColorStop(0,"rgba(88,28,135,0)");fog.addColorStop(1,`rgba(59,20,80,${clamp((cor-35)/110,0,.58)})`);g.fillStyle=fog;g.fillRect(0,0,W,H);
 if(cor>65){g.fillStyle=`rgba(150,30,30,${Math.min(.16,(cor-65)/220)})`;g.fillRect(0,0,W,H)} /* 不自然的紅光 */
g.fillStyle="rgba(216,180,254,.16)";for(let i=0;i<6;i++){let fx2=((i*260+t/55)%(W+300))-150;g.beginPath();g.ellipse(fx2,H*.68+i*22,130,24,0,0,7);g.fill()}}
/* 小地圖：綠點主角、紅點怪、金點傳送門、白點影子 */
{let mm=$("minimap");window._mmN=(window._mmN||0)+1;if(mm&&S&&window._mmN%4===0){let mg=mm.getContext("2d"),mw=mm.width,mh=mm.height;
mg.fillStyle=scene==="star"||scene==="preset"?"#3b2a5e":scene==="cave"?"#241d18":scene==="tower"?"#2c2740":scene==="village"?"#4a6b35":"#33512e";mg.fillRect(0,0,mw,mh);
mg.strokeStyle="rgba(255,255,255,.14)";for(let i=1;i<4;i++){mg.beginPath();mg.moveTo(mw*i/4,0);mg.lineTo(mw*i/4,mh);mg.moveTo(0,mh*i/4);mg.lineTo(mw,mh*i/4);mg.stroke()}
let dot=(x,y,c,r)=>{mg.fillStyle=c;mg.beginPath();mg.arc(clamp((x+7)/14,0,1)*mw,clamp((y+6)/12,0,1)*mh,r,0,7);mg.fill()};
if(scene==="village"||scene==="star"||scene==="preset")dot(PORTAL.x,PORTAL.y,"#f3d98b",3.4);shadows.forEach(sh=>dot(sh.x,sh.y,"#e8e2d4",2.2));
monsters.forEach(m=>dot(m.x,m.y,scene==="star"||scene==="preset"?"#facc15":m.elite?"#ff7043":"#ef5350",m.elite?3:2.4));
dot(heroPos.x,heroPos.y,"#69f0ae",3.6);mg.strokeStyle="#fff";mg.lineWidth=1.2;mg.beginPath();mg.arc(clamp((heroPos.x+7)/14,0,1)*mw,clamp((heroPos.y+6)/12,0,1)*mh,5,0,7);mg.stroke()}}
if(typeof teleportFlashUntil!=="undefined"&&t<teleportFlashUntil){let a=(teleportFlashUntil-t)/900;g.fillStyle=`rgba(216,180,254,${a*.55})`;g.fillRect(0,0,W,H);g.save();g.globalAlpha=Math.min(1,a*1.6);g.font="bold 34px sans-serif";g.textAlign="center";g.strokeStyle="rgba(0,0,0,.7)";g.lineWidth=6;g.strokeText(teleportBanner,W/2,H*.42);g.fillStyle="#fde68a";g.fillText(teleportBanner,W/2,H*.42);g.restore()}
}
/* 點擊移動（Zhang 回報沒反應修復）：舊版只綁 click，手機點按稍有滑動就不觸發、也沒即時回饋；
   改 pointerdown 按下立刻設定移動目標（標記＋粒子＋日誌），按住拖曳目標跟著手指走，放開後走過去，
   到達恢復自動巡邏找怪。點 NPC 開對話、點傳送門傳送，維持原行為。
   手動模式（暫停放置）不擋點擊移動：暫停的是自動打怪，不是玩家操作。 */
(function(){let c=$("map");if(!c||c.dataset.clickMove)return;c.dataset.clickMove=1;let down=false;
function toWorld(e){let r=c.getBoundingClientRect();return[(e.clientX-r.left-view.ox)/view.scale,(e.clientY-r.top-view.oy)/view.scale]}
function setMove(mx,my,announce){moveTarget={x:clamp(((mx-450)/44+(my-215)/22)/2,-5.5,5.5),y:clamp(((my-215)/22-(mx-450)/44)/2,-4.5,4.5)};patrol.x=moveTarget.x;patrol.y=moveTarget.y;
if(announce){burst(moveTarget.x,moveTarget.y,"#7dd3fc",8);beep(660,.06,"triangle",.03);log(paused?"🚶 手動模式移動：走向點擊位置（怪物照常巡邏，走近按攻擊打怪）":"🚶 手動移動：走向點擊位置（到達後恢復自動巡邏）")}}
c.addEventListener("pointerdown",e=>{if(!S)return;let[mx,my]=toWorld(e);
/* 手動模式（暫停放置）點地圖一樣移動——這正是手動操作，不再擋（Zhang 回報沒反應） */
let[pa,pb]=iso(PORTAL.x,PORTAL.y);
let npc=shadows.map(s=>{let[a,b]=iso(s.x,s.y);return{s,d:((mx-a)/52)**2+((my-(b-34))/62)**2}}).filter(o=>o.d<=1).sort((p,q)=>p.d-q.d)[0];if(npc){openNpc(npc.s.name);return}
if(currentPlace()!=="training"&&((mx-pa)/95)**2+((my-(pb+4))/78)**2<=1){usePortal();return}
down=true;try{c.setPointerCapture(e.pointerId)}catch(_){}
setMove(mx,my,true);e.preventDefault()});
c.addEventListener("pointermove",e=>{if(!down||!S)return;let[mx,my]=toWorld(e);setMove(mx,my,false)});
let end=()=>{down=false};
c.addEventListener("pointerup",end);c.addEventListener("pointercancel",end)})();
