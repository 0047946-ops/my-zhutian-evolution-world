/* 世界編輯器與存檔匯入匯出 */
let grid=Array(36).fill(0),editorStep=1,brush=0,painting=false;
const GT=["草原","建築","傳送門","怪物區","森林","水域"],GICON=["🌿","🏠","🌀","👹","🌲","💧"];
const ED_STEPS=["主題模板","塗地形","放設施","名稱故事","平衡認證","匯出"];
function editorCounts(){return GT.map((_,i)=>grid.filter(g=>g===i).length)}
function drawGrid(){let steps=$("edSteps");if(steps)steps.innerHTML=ED_STEPS.map((n,i)=>`<button class="${editorStep===i+1?"active":""}" onclick="setEditorStep(${i+1})">${i+1}. ${n}</button>`).join("");
document.querySelectorAll(".edPanel").forEach(p=>p.classList.toggle("active",+p.dataset.step===editorStep));
let tb=$("terrainBrushes");if(tb)tb.innerHTML=[0,4,5].map(i=>`<button class="${brush===i?"active":""}" onclick="setBrush(${i})">${GICON[i]} ${GT[i]}</button>`).join("");
let pb=$("placeBrushes");if(pb)pb.innerHTML=[1,2,3,0].map(i=>`<button class="${brush===i?"active":""}" onclick="setBrush(${i})">${i===0?"🧽 橡皮擦":GICON[i]+" "+GT[i]}</button>`).join("");
let cells=grid.map((g,i)=>`<button class="g${g}" aria-label="${GT[g]}" onpointerdown="paintCell(${i},event)" onpointerenter="paintCell(${i},event,true)">${GICON[g]}<small>${GT[g]}</small></button>`).join("");
["editorGrid","editorGrid2"].forEach(id=>{let e=$(id);if(e){e.innerHTML=cells;e.id=id;e.style.display="grid";e.style.gridTemplateColumns="repeat(6,1fr)";e.style.gap="5px";e.style.touchAction="none";
e.querySelectorAll("button").forEach(b=>{b.style.minHeight="52px"})}});
let c=editorCounts(),sum=`目前地圖：${GT.map((n,i)=>GICON[i]+n+" "+c[i]).join(" · ")}`;
if($("edSummary"))$("edSummary").textContent=sum;
if($("edCertSummary"))$("edCertSummary").innerHTML=`<b>${$("wname")?$("wname").value:"未命名世界"}</b>（${$("wtheme")?$("wtheme").value:""}）<br>${sum}<br><span class="small">怪物生態區 ${c[3]} 格（認證上限 14）· 獎勵倍率 ${$("wreward")?$("wreward").value:1}（上限 2）</span>`;
if($("edPrev"))$("edPrev").disabled=editorStep<=1;
if($("edNext"))$("edNext").textContent=editorStep>=6?"完成 ✓":"下一步 ➡️"}
function setEditorStep(n){editorStep=clamp(n,1,6);if(editorStep===2&&![0,4,5].includes(brush))brush=0;if(editorStep===3&&![0,1,2,3].includes(brush))brush=1;drawGrid();beep(560,.05,"triangle",.02)}
function setBrush(v){brush=v;drawGrid()}
function paintCell(i,e,drag){if(drag&&!painting)return;if(e&&e.preventDefault)e.preventDefault();painting=true;grid[i]=brush;drawGrid();
if(!drag){let up=()=>{painting=false;removeEventListener("pointerup",up)};addEventListener("pointerup",up)}}
function applyPreset(theme,tend){$("wtheme").value=theme;$("wtend").value=tend;genTemplate();setEditorStep(2)}
/* 基本屬性預設世界模板（金木水火土日月黑闇暗光＋星砂）：以預設世界為骨架改自己的版本 */
function applyPresetWorld(id){let w=presetWorld(id);
if($("wtheme"))$("wtheme").value=w.name;if($("wtend"))$("wtend").value=w.elem;
if($("wname"))$("wname").value=w.name+"（我的版本）";
if($("wstory"))$("wstory").value=w.desc+"。居民委託與聲望獨立，特產"+w.special+"；規則由演化系統管理，只能生成平衡的一切。";
genTemplate();setEditorStep(2);toast(w.icon+" 已套用"+w.name+"模板（"+ELEMS[w.elem]+"屬性）")}
function genTemplate(){let tend=$("wtend")?$("wtend").value:"fire";
/* 地形傾向依屬性：水/月多水域、木多森林、火/土/金多怪物區與建築，其餘均衡 */
let bias={water:[.10,.16,.30,.38,.62],moon:[.10,.16,.30,.42,.60],wood:[.10,.16,.30,.66,.72],fire:[.18,.24,.38,.44,.48],earth:[.16,.22,.40,.46,.50],metal:[.16,.22,.42,.48,.52],black:[.18,.24,.36,.42,.46],abyss:[.18,.24,.36,.42,.46]}[tend]||[.13,.19,.34,.48,.56];
grid=grid.map(()=>{let r=Math.random();return r<bias[0]?3:r<bias[1]?2:r<bias[2]?1:r<bias[3]?4:r<bias[4]?5:0});
if(!grid.includes(2))grid[ri(0,35)]=2;drawGrid();
if(!S||!S.graduated){toast("模板預覽生成完成；正式生成/認證/匯出需10級新手畢業");return}
log("模板生成完成（"+$("wtheme").value+"），下一步塗地形、放設施。生成權限階級："+S.genTier)}
function certify(){if(!S){toast("先建立人物並完成新手畢業，才能平衡認證");return}let w=typeof editorWorldData==="function"?editorWorldData():{rewardMul:+$("wreward").value||1,monsterCells:grid.filter(g=>g===3).length,grid,certScore:80,rewardCap:200,specialtyCap:5};
let c=typeof certifyWorldData==="function"?certifyWorldData(w):{ok:w.rewardMul<=2&&w.monsterCells<=14&&grid.includes(2),difficulty:"中",simulatedHits:6,rewardCap:w.rewardCap,specialtyCap:5,certScore:w.certScore};
$("cert").innerHTML=c.ok?`<span class="good">平衡認證通過</span>：認證分 ${c.certScore}、模擬難度 ${c.difficulty}（約 ${c.simulatedHits} 下）、每小時獎勵上限 ${c.rewardCap} 幣、可帶回特產上限 ${c.specialtyCap}。NPC／怪物／任務／特產已納入，規則仍由演化系統管理；下一步可投稿 C 雲或匯出。`
:`<span class="warn">平衡認證未通過</span>：認證分 ${c.certScore}；${!grid.includes(2)?"缺少傳送門；":""}獎勵倍率或怪物區超額。只能生成平衡的一切，離譜名稱不能換超額強度。`;drawGrid();log($("cert").textContent)}
function exportWorld(){if(!S){toast("先建立人物並完成新手畢業，才能匯出世界");return}
let base=typeof editorWorldData==="function"?editorWorldData():{};let w=Object.assign({},base,{presetWorld:(PRESET_WORLDS.find(x=>x.name===$("wtheme").value)||{}).id||null,creatorRevenue:0,taskPvpShadow:{enabled:true,mode:"shadow-arena"}});
let txt=JSON.stringify(w,null,2);if($("worldJson"))$("worldJson").value=txt;$("saveBox").value=txt;log("世界 JSON 已匯出，可在編輯器第 6 步複製保存")}
function exportSave(){if(!S)return;$("saveBox").value=btoa(unescape(encodeURIComponent(JSON.stringify({data:S,sig:sign(S)}))));log("存檔已匯出（個人碼簽章）")}
function importSave(){try{let x=JSON.parse(decodeURIComponent(escape(atob($("saveBox").value.trim()))));if(x.sig!==sign(x.data))throw 0;if(S&&x.data.personal!==S.personal){log("個人碼不符：此存檔綁定其他個人碼，只能查看、不能匯入遊玩。");render();return}S=normalizeSave(x.data);log("存檔還原成功");spawn();save()}catch(e){log("匯入失敗：簽章不符或格式錯誤，篡改存檔被擋下。");render()}}
function resetGame(){if(Date.now()-resetArmed>4000){resetArmed=Date.now();toast("⚠️ 再按一次「重開」才會刪除存檔");log("防手滑：重開需要再按一次確認");render();return}localStorage.removeItem("zhutian-save");location.reload()}
function togglePause(){paused=!paused;let b=$("pauseBtn");if(b)b.textContent=paused?"▶ 繼續放置（自動）":"⏸ 暫停放置（手動）";
/* Zhang 2026-12-23 定義：按鈕顯示「繼續放置」時是手動打怪（搖桿/點地圖移動、自己按攻擊，
   怪物照常巡邏走動）；顯示「暫停放置」時是自動打怪。切換當下講清楚，不再誤會沒反應。 */
if(S){let msg=paused?"✋ 手動模式：自動放置已暫停，搖桿/點地圖移動、按攻擊技能打怪，怪物照常巡邏走動":"🤖 自動模式：繼續放置自動打怪";
toast(msg);log(msg+"（按「"+(paused?"繼續放置":"暫停放置")+"」切換）");if(typeof render==="function")render()}}

/* 備份個人碼（Zhang 拍板：個人碼是唯一鑰匙，丟了雲端也拿不回）：
   一鍵複製／匯出備份文字／下載 .txt；換手機在人物頁貼碼還原雲存檔（需先同步過雲端）。 */
function backupPersonalText(){if(!S)return "";
 return "《我的諸天演化世界》個人碼備份\n名字："+heroName()+" Lv"+S.lv+"\n個人碼："+S.personal+"\n備份日期："+new Date().toLocaleString()+"\n⚠️ 個人碼是雲存檔鑰匙，不要給別人。換手機/清快取後：人物頁→貼上個人碼→還原雲存檔（要先在原裝置按過雲端同步）。"}
function copyPersonalCode(){if(!S){toast("先建立人物");return}
 let txt=backupPersonalText(),box=$("saveBox");if(box)box.value=txt;
 let done=()=>{toast("🔑 個人碼備份已複製，存到安全的地方");log("🔑 個人碼備份已複製（不要給別人）")};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done).catch(()=>{if(box){box.select();try{document.execCommand("copy")}catch(e){}}done()});
 else if(box){box.select();try{document.execCommand("copy")}catch(e){}done()}}
function exportPersonalBackup(){if(!S){toast("先建立人物");return}
 let box=$("saveBox");if(box)box.value=backupPersonalText();
 toast("🔑 備份文字在下方存檔框，複製存好");log("🔑 個人碼備份文字已匯出到存檔框")}
function downloadPersonalBackup(){if(!S){toast("先建立人物");return}
 try{let blob=new Blob([backupPersonalText()],{type:"text/plain;charset=utf-8"});
  let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="zhutian-personal-code-backup.txt";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast("🔑 備份檔已下載")}catch(e){exportPersonalBackup()}}
