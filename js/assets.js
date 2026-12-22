/* 圖檔資產載入：人物／怪物／地圖 SVG；載入失敗時由 render.js 的 Canvas 繪製 fallback */
const ASSET_PATHS={
 characters:{hero:"assets/characters/hero.svg",merchant:"assets/characters/shadow-merchant.svg",mage:"assets/characters/shadow-mage.svg",traveler:"assets/characters/shadow-traveler.svg"},
 boss:"assets/monsters/boss-dragon.svg",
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
  img.onload=()=>{if(typeof draw==="function")draw()};
  img.onerror=()=>{ASSET_FAILED.add(path);delete ASSET_IMAGES[path];if(typeof draw==="function")draw()};
  img.src=path;
 }
 return img.complete&&img.naturalWidth>0?img:null;
}
function drawAsset(g,path,x,y,w,h,alpha){
 let img=assetImage(path);if(!img)return false;
 g.save();if(alpha!==undefined)g.globalAlpha=alpha;
 try{g.drawImage(img,x,y,w,h)}catch(e){ASSET_FAILED.add(path);g.restore();return false}
 g.restore();return true;
}
function preloadAssets(){
 if(typeof Image==="undefined")return;
 let paths=[...Object.values(ASSET_PATHS.characters),ASSET_PATHS.boss,...Object.values(ASSET_PATHS.maps),...MONSTERS.map(m=>m.asset)];
 paths.forEach(assetImage);
}
preloadAssets();
