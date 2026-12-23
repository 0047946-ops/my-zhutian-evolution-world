/* 靜態資料：屬性、怪物、地圖（須最先載入） */
"use strict";
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1));
const STATS=["力量","體質","敏捷","精神","智力","魅力"];
const ELEMS={fire:"火",ice:"冰",thunder:"雷",poison:"毒",wind:"風",water:"水",earth:"土",metal:"金",wood:"木",light:"光",sun:"日",moon:"月",dark:"暗",abyss:"闇",black:"黑",chaos:"混沌"};
const ELEM_MAT={fire:"火晶",ice:"冰晶",thunder:"雷核",poison:"毒囊",wind:"風羽",water:"水珠",earth:"土核",metal:"金砂",wood:"木心",light:"光塵",sun:"日晶",moon:"月華",dark:"暗影碎片",abyss:"闇晶",black:"黑魂",chaos:"混沌碎片"};
const BASE_SKILLS=[["重擊","⚔️","近戰物理，吃力量；武器也能重擊"],["重矢","🏹","遠程物理，吃敏捷"],["能量球","🔮","魔法攻擊，吃智力"],["盾擊","🛡️","盾牌重擊：擊退、暈眩、打斷"]];
const FUSION_RECIPES=[["極寒之焰","fire",15,"ice",10],["淬毒之寒","ice",12,"poison",10],["極寒之雷","ice",12,"thunder",12],["熔金烈焰","fire",14,"metal",10],["光暗交界","light",10,"dark",10],["闇混沌核","abyss",10,"chaos",10],["風雷疾影","wind",12,"thunder",12],["森海共鳴","wood",12,"water",12]];
const ELEM_COLOR={fire:"#f97316",ice:"#7dd3fc",thunder:"#facc15",poison:"#4ade80",wind:"#a7f3d0",water:"#38bdf8",earth:"#d97706",metal:"#e2e8f0",wood:"#22c55e",light:"#fef08a",sun:"#fbbf24",moon:"#c7d2fe",dark:"#475569",abyss:"#7c3aed",black:"#374151",chaos:"#e879f9"};
/* 怪物物種表：名稱/輪廓/主屬性/隱藏副屬性/體型/主色/副色/出沒類型(field野外,cave洞穴,tower塔,all皆可) */
const MONSTERS=[
["火尾狐","fox","fire","wind",.95,"#f97316","#ffedd5","field"],["晨光史萊姆","slime","light","wood",.8,"#fde68a","#fff7cc","field"],["青芽菇","mushroom","wood","earth",.85,"#65a30d","#fef3c7","field"],["溪邊蟹","crab","water","earth",.9,"#0ea5e9","#e0f2fe","field"],["風羽雀","bird","wind","light",.82,"#34d399","#ecfeff","field"],
["毒霧狼","wolf","poison","dark",1.05,"#52627a","#cbd5e1","field"],["腐根樹妖","plant","wood","poison",1.15,"#3f6212","#bef264","field"],["沼澤蛙","slime","water","poison",.95,"#16a34a","#dcfce7","field"],["石背龜","turtle","earth","metal",1.1,"#78716c","#d6d3d1","field"],["夜翼蝠","bat","dark","wind",.88,"#334155","#c4b5fd","cave"],
["裂雷獸","beast","thunder","chaos",1.12,"#7c3aed","#ddd6fe","field"],["冰晶狐","fox","ice","wind",.95,"#7dd3fc","#f0f9ff","field"],["熔岩蠍","scorpion","fire","earth",1.02,"#dc2626","#fed7aa","cave"],["洞窟蜘蛛","spider","poison","dark",1,"#44403c","#a8a29e","cave"],["鐵甲蟲","crab","metal","earth",.98,"#94a3b8","#f8fafc","cave"],
["塔衛石像","golem","earth","metal",1.25,"#78716c","#e7e5e4","tower"],["奧術守衛","knight","chaos","thunder",1.08,"#6d28d9","#ddd6fe","tower"],["聖光騎士影","knight","light","metal",1.08,"#eab308","#fffbeb","tower"],["闇影刺客","ghost","abyss","dark",1,"#312e81","#a5b4fc","tower"],["霜塔女妖","ghost","ice","abyss",1.02,"#38bdf8","#e0f2fe","tower"],
["烈焰獅","beast","fire","light",1.18,"#ea580c","#ffedd5","field"],["雷羽鷹","bird","thunder","wind",1,"#eab308","#fef9c3","field"],["深海蛇","snake","water","poison",1.12,"#0369a1","#bae6fd","field"],["金砂甲獸","beast","metal","earth",1.15,"#ca8a04","#fef3c7","field"],["月影貓妖","fox","dark","abyss",.92,"#1e293b","#c4b5fd","field"],
["地底熔蟲","snake","fire","earth",1.08,"#991b1b","#fdba74","cave"],["寒晶巨蛛","spider","ice","poison",1.12,"#0284c7","#e0f2fe","cave"],["毒晶菇王","mushroom","poison","chaos",1.18,"#15803d","#bbf7d0","cave"],["黑曜石魔","golem","abyss","earth",1.32,"#18181b","#a78bfa","cave"],["雷鳴洞蝠","bat","thunder","dark",.95,"#713f12","#fde68a","cave"],
["星塔龍裔","dragon","chaos","fire",1.3,"#9333ea","#f5d0fe","tower"],["時鐘塔衛","knight","metal","thunder",1.15,"#64748b","#fde68a","tower"],["光羽天馬影","bird","light","wind",1.12,"#f8fafc","#fde68a","tower"],["虛空凝視者","ghost","abyss","chaos",1.18,"#4c1d95","#e879f9","tower"],["冰火雙頭獸","dragon","fire","ice",1.28,"#dc2626","#bae6fd","tower"],
["混沌幼龍","dragon","chaos","abyss",1.22,"#a21caf","#f0abfc","all"],["太古樹王","plant","wood","light",1.4,"#365314","#d9f99d","field"],["滄海蛟","snake","water","thunder",1.3,"#155e75","#a5f3fc","field"],["金烏殘影","bird","fire","light",1.15,"#f59e0b","#fff7ed","field"],["玄武幼體","turtle","water","earth",1.35,"#134e4a","#99f6e4","field"],
["地心炎魔","golem","fire","chaos",1.42,"#7f1d1d","#fdba74","cave"],["闇淵吞噬者","ghost","abyss","dark",1.35,"#17082e","#c084fc","cave"],["混沌晶蛛后","spider","chaos","poison",1.3,"#701a75","#f0abfc","cave"],["雷獄塔主影","knight","thunder","abyss",1.3,"#312e81","#fde68a","tower"],["諸天守門龍","dragon","light","chaos",1.5,"#b45309","#fef3c7","tower"],
["星砂小精靈","ghost","light","chaos",.78,"#facc15","#fffbeb","all"],["裂隙跳跳獸","slime","chaos","thunder",.9,"#c026d3","#fae8ff","all"],["雪原白狼","wolf","ice","wind",1.1,"#e2e8f0","#ffffff","field"],["沙漠毒蠍","scorpion","poison","earth",1.05,"#a16207","#fef08a","field"],["藤蔓花妖","plant","wood","light",1,"#db2777","#fce7f3","field"],
["曜日金烏","bird","sun","light",1.15,"#f59e0b","#fff7ed","world","39-bird"],["烈日獅","beast","sun","fire",1.18,"#ea580c","#ffedd5","world","21-beast"],["日輪守衛","knight","sun","metal",1.1,"#eab308","#fffbeb","world","18-knight"],
["月影狐仙","fox","moon","dark",.95,"#c7d2fe","#eef2ff","world","25-fox"],["月華兔靈","ghost","moon","light",.85,"#e0e7ff","#ffffff","world","20-ghost"],["月輪祭司","knight","moon","abyss",1.05,"#818cf8","#e0e7ff","world","44-knight"],
["黑魂吞噬者","ghost","black","abyss",1.2,"#111827","#6b7280","world","42-ghost"],["黑霧狼王","wolf","black","dark",1.12,"#1f2937","#9ca3af","world","06-wolf"],["黑曜魔像","golem","black","earth",1.3,"#030712","#4b5563","world","29-golem"]
].map((a,i)=>({name:a[0],shape:a[1],elem:a[2],sub:a[3],scale:a[4],color:a[5],belly:a[6],habitat:a[7],asset:`assets/q/monsters/monster-${a[8]||String(i+1).padStart(2,"0")+"-"+a[1]}.svg`}));
const MAP_TYPE={field:{label:"野外",icon:"🌿",dmg:1,reward:1,hp:1},cave:{label:"洞穴",icon:"🕳️",dmg:1.45,reward:1.5,hp:1.25},tower:{label:"地上塔",icon:"🗼",dmg:1.7,reward:1.8,hp:1.4}};
const MAP_BANDS=[
[1,5,"晨光原野","新手洞穴","晨光塔","fire"],[5,10,"腐敗邊境","毒霧地窟","邊境哨塔","poison"],[10,15,"裂隙荒原","雷鳴洞窟","裂隙高塔","thunder"],[15,20,"霜風雪原","寒晶洞穴","霜塔","ice"],[20,25,"烈焰峽谷","熔岩地窟","炎塔","fire"],[25,30,"滄海之濱","潮汐洞穴","海潮塔","water"],[30,35,"金砂荒漠","黑曜地窟","金砂塔","metal"],[35,40,"月影森林","闇影洞穴","月影塔","dark"],[40,45,"混沌裂原","混沌深窟","混沌塔","chaos"],[45,50,"諸天邊疆","闇淵洞窟","諸天之塔","abyss"]];
const MAPS=[];MAP_BANDS.forEach((b,bi)=>{let lo=b[0],hi=b[1],names=[b[2],b[3],b[4]],elem=b[5];
["field","cave","tower"].forEach((type,ti)=>MAPS.push({id:bi*3+ti,band:bi,lvMin:lo,lvMax:hi,lv:lo,type,name:names[ti],elem,dmgMul:MAP_TYPE[type].dmg,rewardMul:MAP_TYPE[type].reward,hpMul:MAP_TYPE[type].hp}))});

/* 基本屬性預設世界（Zhang 2026-12-23 拍板：金木水火土日月黑闇暗光都預設）：
   每個屬性一個可傳送進入的範例世界＋編輯器模板；怪物池對應屬性（主屬性為主、副屬性混入）、
   居民委託與聲望各世界獨立計算、特產各異。星砂玄幻界保留（光／混沌）。 */
const PRESET_WORLDS=[
{id:"metal",name:"萬金鑄界",elem:"metal",icon:"🪙",prefix:"金界",special:"諸天特產·鑄金",resident:"鑄界居民·阿鑄",merchant:"鑄界商人·金衡",sky:["#44403c","#a16207","#fef3c7"],tile:["#78716c","#57534e"],desc:"礦脈與鑄爐之界，金屬性怪物與鑄匠居民"},
{id:"wood",name:"森羅木界",elem:"wood",icon:"🌲",prefix:"木界",special:"諸天特產·森心",resident:"木界居民·阿森",merchant:"木界商人·青衡",sky:["#14532d","#22c55e","#dcfce7"],tile:["#3f6212","#365314"],desc:"巨木與藤蔓之界，木屬性怪物與守林居民"},
{id:"water",name:"滄海水界",elem:"water",icon:"🌊",prefix:"水界",special:"諸天特產·滄珠",resident:"水界居民·阿滄",merchant:"水界商人·潮衡",sky:["#0c4a6e","#0284c7","#e0f2fe"],tile:["#0369a1","#075985"],desc:"潮汐與深海之界，水屬性怪物與漁港居民"},
{id:"fire",name:"炎獄火界",elem:"fire",icon:"🔥",prefix:"火界",special:"諸天特產·炎核",resident:"火界居民·阿炎",merchant:"火界商人·焰衡",sky:["#450a0a","#dc2626","#ffedd5"],tile:["#7f1d1d","#991b1b"],desc:"熔岩與烈焰之界，火屬性怪物與耐熱居民"},
{id:"earth",name:"厚土界",elem:"earth",icon:"⛰️",prefix:"土界",special:"諸天特產·地脈石",resident:"土界居民·阿土",merchant:"土界商人·岩衡",sky:["#451a03","#b45309","#fef3c7"],tile:["#92400e","#78350f"],desc:"山嶽與地脈之界，土屬性怪物與礦工居民"},
{id:"sun",name:"曜日界",elem:"sun",icon:"☀️",prefix:"日界",special:"諸天特產·日輪碎片",resident:"日界居民·阿曜",merchant:"日界商人·陽衡",sky:["#713f12","#f59e0b","#fff7ed"],tile:["#b45309","#92400e"],desc:"永晝與日輪之界，日屬性怪物與守日居民"},
{id:"moon",name:"月華界",elem:"moon",icon:"🌙",prefix:"月界",special:"諸天特產·月華露",resident:"月界居民·阿月",merchant:"月界商人·華衡",sky:["#1e1b4b","#6366f1","#e0e7ff"],tile:["#4338ca","#3730a3"],desc:"月華與潮汐夢境之界，月屬性怪物與守月居民"},
{id:"black",name:"黑魂界",elem:"black",icon:"🖤",prefix:"黑界",special:"諸天特產·黑魂燈",resident:"黑界居民·阿黑",merchant:"黑界商人·魂衡",sky:["#030712","#1f2937","#4b5563"],tile:["#111827","#030712"],desc:"吸血吸魔的黑魂之界，黑屬性怪物與守燈居民"},
{id:"abyss",name:"闇淵界",elem:"abyss",icon:"🌌",prefix:"闇界",special:"諸天特產·闇淵晶",resident:"闇界居民·阿闇",merchant:"闇界商人·淵衡",sky:["#17082e","#4c1d95","#a78bfa"],tile:["#3b0764","#2e1065"],desc:"腐敗吞噬的深淵之界，闇屬性怪物與守淵居民"},
{id:"dark",name:"暗影界",elem:"dark",icon:"🌑",prefix:"暗界",special:"諸天特產·影絲",resident:"暗界居民·阿影",merchant:"暗界商人·影衡",sky:["#0f172a","#334155","#94a3b8"],tile:["#1e293b","#0f172a"],desc:"致盲影霧之界，暗屬性怪物與夜行居民"},
{id:"light",name:"聖光界",elem:"light",icon:"✨",prefix:"光界",special:"諸天特產·聖光羽",resident:"光界居民·阿光",merchant:"光界商人·明衡",sky:["#713f12","#eab308","#fefce8"],tile:["#a16207","#854d0e"],desc:"聖光與晨曦之界，光屬性怪物與守光居民"},
{id:"star",name:"星砂玄幻界",elem:"chaos",icon:"🌀",prefix:"星砂界",special:"諸天特產·星砂",resident:"星砂居民·阿砂",merchant:"星砂商人·衡",sky:["#1e1b4b","#6d28d9","#facc15"],tile:["#6d28d9","#4c1d95"],desc:"星砂荒原，光／混沌屬性怪物與星砂居民"}];
