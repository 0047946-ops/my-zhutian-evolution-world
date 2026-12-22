/* 圖檔資產載入：人物／怪物分 Q 版（assets/q/）與正常比例（assets/normal/）兩套，地圖共用；
   載入失敗時由 render.js 的 Canvas 繪製 fallback。遊玩模式由使用者自選，只換圖、不改數值。 */
let currentVisualMode="q";try{currentVisualMode=localStorage.getItem("zhutian-visual-mode")==="normal"?"normal":"q"}catch(e){}
function visualMode(){return currentVisualMode==="normal"?"normal":"q"}
function assetForMode(path,mode){if(!path)return path;mode=mode||visualMode();return path.replace(/^assets\/(q|normal)\//,"assets/"+mode+"/")}
function characterAsset(key){if(typeof AI_ART!=="undefined"&&AI_ART.characters[visualMode()]&&AI_ART.characters[visualMode()][key])return AI_ART.characters[visualMode()][key];return assetForMode(ASSET_PATHS.characters[key])}
function bossAsset(){if(typeof AI_ART!=="undefined"&&AI_ART.boss)return AI_ART.boss;return assetForMode(ASSET_PATHS.boss)}
/* 主角動作幀：Q/正常各 idle/walk/attack/cast/hurt/death/victory ×4 幀（hero-anim-data.js 內嵌） */
function heroFrameAsset(state,frame){if(typeof HERO_ANIM==="undefined")return null;let m=HERO_ANIM[visualMode()];if(!m)return null;let arr=m[state==="run"?"walk":state]||m.idle;return arr?arr[((frame%arr.length)+arr.length)%arr.length]:null}
function monsterAssetPath(m){if(typeof AI_ART!=="undefined"&&m&&m.asset){let mm=/monster-(\d+)/.exec(m.asset);if(mm&&AI_ART.monsters[+mm[1]-1])return AI_ART.monsters[+mm[1]-1]}return assetForMode(m&&m.asset?m.asset:ASSET_PATHS.boss)}
function syncVisualModeUI(){if(typeof document==="undefined")return;document.querySelectorAll("[data-visual-mode]").forEach(b=>{let on=b.dataset.visualMode===visualMode();b.classList.toggle("active",on);b.setAttribute("aria-pressed",on?"true":"false");let im=b.querySelector("img");if(im&&typeof AI_ART!=="undefined"&&AI_ART.characters[b.dataset.visualMode])im.src=AI_ART.characters[b.dataset.visualMode].hero});let el=document.getElementById("visualModeNow");if(el)el.textContent=visualMode()==="normal"?"正常比例":"Q 版偏精緻"}
function applyVisualMode(mode,persist){currentVisualMode=mode==="normal"?"normal":"q";try{localStorage.setItem("zhutian-visual-mode",currentVisualMode)}catch(e){}
 if(persist&&typeof S!=="undefined"&&S){S.visualMode=currentVisualMode;if(typeof save==="function")save()}
 preloadVisualAssets(currentVisualMode);syncVisualModeUI();if(typeof draw==="function")draw();return currentVisualMode}
function setVisualMode(mode){let before=visualMode();applyVisualMode(mode,true);
 if(typeof toast==="function")toast(mode==="normal"?"🎭 遊玩模式：正常比例（數值與進度不變）":"🎭 遊玩模式：Q 版偏精緻（數值與進度不變）");
 if(before!==visualMode()&&typeof S!=="undefined"&&S&&typeof log==="function"){log("🎭 遊玩模式切換為"+(visualMode()==="normal"?"正常比例":"Q 版偏精緻")+"（只換人物／怪物圖檔，數值與存檔進度不變）");if(typeof save==="function")save()}
 if(typeof render==="function"&&typeof S!=="undefined"&&S)render();syncVisualModeUI()}
const ASSET_PATHS={
 characters:{hero:"assets/q/characters/hero.svg",merchant:"assets/q/characters/shadow-merchant.svg",mage:"assets/q/characters/shadow-mage.svg",traveler:"assets/q/characters/shadow-traveler.svg"},
 boss:"assets/q/monsters/boss-dragon.svg",
 maps:{
  backgroundField:"assets/maps/background-field.svg",backgroundCave:"assets/maps/background-cave.svg",backgroundTower:"assets/maps/background-tower.svg",
  tileField:"assets/maps/tile-field.svg",tileCave:"assets/maps/tile-cave.svg",tileTower:"assets/maps/tile-tower.svg",
  tree:"assets/maps/tree.svg",rock:"assets/maps/rock.svg",house:"assets/maps/house.svg",temple:"assets/maps/temple.svg",portal:"assets/maps/portal.svg",
  crystal:"assets/maps/crystal.svg",pillar:"assets/maps/pillar.svg",banner:"assets/maps/banner.svg",farm:"assets/maps/farm.svg",wall:"assets/maps/wall.svg",
  pond:"assets/maps/pond.svg",flowers:"assets/maps/flowers.svg"
 }
};
const ASSET_IMAGES={},ASSET_FAILED=new Set();
function assetImage(path){
 if(!path||ASSET_FAILED.has(path)||typeof Image==="undefined")return null;
 let img=ASSET_IMAGES[path];
 if(!img){
  img=new Image();ASSET_IMAGES[path]=img;
  img.onload=()=>{window.__assetGen=(window.__assetGen||0)+1;if(typeof draw==="function")draw()};
  img.onerror=()=>{ASSET_FAILED.add(path);delete ASSET_IMAGES[path];if(typeof draw==="function")draw()};
  img.decoding="async";img.src=path.startsWith("data:")?path:path+"?v=20261222r";
 }
 return img.complete&&img.naturalWidth>0?img:null;
}
/* 效能（Zhang：lag、移動不絲滑）：SVG 每幀 drawImage 會在手機上反覆光柵化，
   改為每張圖只光柵化一次成點陣快取，之後每幀只是貼點陣圖。 */
const BITMAP_CACHE=new Map();
function assetBitmap(path,img,qw,qh){
 let key=path+"|"+qw+"x"+qh,bm=BITMAP_CACHE.get(key);if(bm)return bm;
 try{let c=document.createElement("canvas");let s=Math.min(2,256/Math.max(qw,qh));
  c.width=Math.max(8,Math.round(qw*s));c.height=Math.max(8,Math.round(qh*s));
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  if(BITMAP_CACHE.size>220)BITMAP_CACHE.clear();
  BITMAP_CACHE.set(key,c);return c}catch(e){return img}
}
function drawAsset(g,path,x,y,w,h,alpha){
 let img=assetImage(path);if(!img)return false;
 g.save();if(alpha!==undefined)g.globalAlpha=alpha;
 try{if(path.startsWith("data:image/webp")&&img.naturalWidth&&img.naturalHeight){let sc=Math.min(w/img.naturalWidth,h/img.naturalHeight),dw=img.naturalWidth*sc,dh=img.naturalHeight*sc;
   let qw=Math.max(8,Math.round(dw/8)*8),qh=Math.max(8,Math.round(dh/8)*8);
   g.drawImage(assetBitmap(path,img,qw,qh),x+(w-qw)/2,y+h-qh,qw,qh)}
  else{let qw=Math.max(8,Math.round(w/8)*8),qh=Math.max(8,Math.round(h/8)*8);
   g.drawImage(assetBitmap(path,img,qw,qh),x-(qw-w)/2,y-(qh-h)/2,qw,qh)}}catch(e){ASSET_FAILED.add(path);g.restore();return false}
 g.restore();return true;
}
function preloadVisualAssets(mode){
 if(typeof Image==="undefined")return;
 let paths=[...Object.keys(ASSET_PATHS.characters).map(k=>{let keep=currentVisualMode;currentVisualMode=mode;let v=characterAsset(k);currentVisualMode=keep;return v}),bossAsset(),...MONSTERS.map(m=>monsterAssetPath(m))];
 if(typeof HERO_ANIM!=="undefined"&&HERO_ANIM[mode])Object.values(HERO_ANIM[mode]).forEach(arr=>arr.forEach(p=>paths.push(p)));
 paths.forEach(assetImage);
}
function preloadAssets(){
 if(typeof Image==="undefined")return;
 preloadVisualAssets(visualMode());
 Object.values(ASSET_PATHS.maps).forEach(assetImage);
}
preloadAssets();
