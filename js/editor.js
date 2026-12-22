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
function genTemplate(){if(!S){toast("先建立人物並完成新手畢業，才能正式生成世界");return}
grid=grid.map(()=>{let r=Math.random();return r<.13?3:r<.19?2:r<.34?1:r<.48?4:r<.56?5:0});
if(!grid.includes(2))grid[ri(0,35)]=2;drawGrid();log("模板生成完成（"+$("wtheme").value+"），下一步塗地形、放設施。生成權限階級："+S.genTier)}
function certify(){if(!S){toast("先建立人物並完成新手畢業，才能平衡認證");return}let r=+$("wreward").value||1,mon=grid.filter(g=>g===3).length;let ok=r<=2&&mon<=14&&grid.includes(2);
$("cert").innerHTML=ok?`<span class="good">平衡認證通過</span>：難度 ${mon>8?"中":"低"}、每小時獎勵上限 ${120+mon*15} 幣、可帶回特產上限 5。創作者收益欄位已預留（依真實遊玩/評分、上限防刷）。下一步可匯出。`
:`<span class="warn">平衡認證未通過</span>：${!grid.includes(2)?"缺少傳送門；":""}獎勵倍率或怪物區超額。只能生成平衡的一切，離譜名稱不能換超額強度。`;drawGrid();log($("cert").textContent)}
function exportWorld(){if(!S){toast("先建立人物並完成新手畢業，才能匯出世界");return}
let w={name:$("wname").value,story:$("wstory")?$("wstory").value:"",theme:$("wtheme").value,tendency:$("wtend").value,grid,gridLegend:GT,rules:"managed-by-evolution-system",creatorRevenue:0,taskPvpShadow:{enabled:false}};
let txt=JSON.stringify(w,null,2);if($("worldJson"))$("worldJson").value=txt;$("saveBox").value=txt;log("世界 JSON 已匯出，可在編輯器第 6 步複製保存")}
function exportSave(){if(!S)return;$("saveBox").value=btoa(unescape(encodeURIComponent(JSON.stringify({data:S,sig:sign(S)}))));log("存檔已匯出（個人碼簽章）")}
function importSave(){try{let x=JSON.parse(decodeURIComponent(escape(atob($("saveBox").value.trim()))));if(x.sig!==sign(x.data))throw 0;if(S&&x.data.personal!==S.personal){log("個人碼不符：此存檔綁定其他個人碼，只能查看、不能匯入遊玩。");render();return}S=normalizeSave(x.data);log("存檔還原成功");spawn();save()}catch(e){log("匯入失敗：簽章不符或格式錯誤，篡改存檔被擋下。");render()}}
function resetGame(){if(Date.now()-resetArmed>4000){resetArmed=Date.now();toast("⚠️ 再按一次「重開」才會刪除存檔");log("防手滑：重開需要再按一次確認");render();return}localStorage.removeItem("zhutian-save");location.reload()}
function togglePause(){paused=!paused;$("pauseBtn").textContent=paused?"繼續放置":"暫停放置"}
