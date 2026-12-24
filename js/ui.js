/* 圖鑑、介面渲染與啟動（須最後載入） */
const DEX=[...MONSTERS.map(m=>({n:m.name,d:"主屬性"+ELEMS[m.elem]+" · 隱藏副屬性 ? · 材料"+ELEM_MAT[m.elem]+" · "+(m.habitat==="all"?"各類型地圖":m.habitat==="world"?"預設世界":MAP_TYPE[m.habitat].label)})),...MAPS.map(m=>({n:m.name,d:m.lvMin+"–"+m.lvMax+"級"+MAP_TYPE[m.type].label+" · 主屬性"+ELEMS[m.elem]+" · 傷"+Math.round(m.dmgMul*100)+"% · 掉"+Math.round(m.rewardMul*100)+"%"})),...Object.entries(ELEMS).map(([k,v])=>({n:v+"屬性",d:"打"+v+"屬性怪累積，材料"+ELEM_MAT[k]+"，可與其他屬性疊加融合"})),...PRESET_WORLDS.map(w=>({n:w.name,d:ELEMS[w.elem]+"屬性預設世界 · "+w.desc+" · 特產"+w.special+" · 聲望與居民委託獨立"})),{n:"日王",d:"每天挑戰一次 · 場上實體王戰 · 勝階梯升、敗階梯降 · 滿血不爆擊、血過半爆擊8% · 公告不保證牠的招式"},{n:"週王／月王／年王",d:"時序：週王第七天（週日）日王打完後、月王當月最後一天週王打完後才能點；年底最後一日（當月最後一天動態判定，不寫死 12/31）依序連打四王 日王→週王→月王→年王 · 強度累積日王勝敗階梯 · 王每20 tick釋放降攻擊/降防禦/降屬性（週25/30/30%、月30/35/35%、年35/40/40%，持續20 tick，淨化可抵抗但上限30%）· 血條過半觸發一次回血（週25%/月30%/年40%）· 滿血不爆擊、血過半隨機爆擊（週10%/月12%/年15%）· 年王是這一年的鏡子"},{n:"遇強則強遇弱則弱",d:"大小怪物與大小王全部適用：依玩家戰力即時縮放血量/防禦/傷害，挑戰區間不秒殺不打不贏，強玩家仍打得較快"},{n:"極寒之焰",d:"火屬性15＋冰屬性10 疊加融合（疊加不覆蓋）"},{n:"六條世界線",d:"光怪弱掉落+15%／重生基準+5%／廢墟+20%／混沌精英20%變異30%掉落+25%／災厄傷+30%掉落+45%／裂隙傷+50%精英30%變異50%掉落+80%，由腐敗與繁榮推移；完整加成表（怪血/怪傷/精英/變異/掉落/切線條件）在村莊頁與世界頁，目前線高亮"},{n:"影子交易所",d:"10級畢業開放 · 系統補貨錨定價格，商人無法囤貨"},{n:"怪物反演化",d:"殺越快怪族群壓力越高，新生怪血量與防禦跟著長（上限血+60%／減傷25%），停打回村壓力衰減；高壓紅利：壓力超過40%起元素累積加速（滿壓翻倍）、掉稀有演化核心（滿壓2%/殺），越難打越值得打，離線同式期望值"},{n:"裝備成長",d:"擊殺累積進度，門檻隨強化陡升（全+50約96小時量級）；+10後每+1加成邊際遞減，數字仍往上"},{n:"離線結算",d:"擊殺率同在線；D方案50級前全獲取×1.0經驗×1.8、50級後減半，不吃商城/日曆加倍，撐不住撤退"},{n:"練功區分級",d:"野外初級全力型約3下／洞穴中級約6下／地上塔高級約9下（10級前新手錨）；幣/材料掉落跟下數走×1.4/×2.8/×4.1，經驗/屬性/裝備/行為成長拿掉階級疊乘（初×0.34/中×0.68/高×1）· 週休二日與假日在線經驗×2，平常正常倍數"},{n:"怪物三防",d:"物理防禦/魔法防禦固定值扣對應傷害段，屬性防禦：打主屬性全額、副屬性+10%、其他-10%"},{n:"破甲穿透",d:"無視比例固定防禦（物防全額比例、魔防半額）：熔金烈焰（金火融合）+15%、武器+30解鎖+10%、+50再+15%，上限40%，治60級後破防門檻"},{n:"行為成長",d:"打怪升六項：每100殺力量+0.6體質+0.5敏捷+0.5精神+0.3智力+0.5魅力+0.1（獎勵倍率同步、離線減半）；軟上限掛等級：每10級+15%（91-100級×2.35），六維不提早畢業"},{n:"打王選單",d:"日王每天、週王每七天（第七天週日日王打完後）、月王每個月最後一天（週王打完後）、年王最後一個月最後一天（月王打完後，年底依序連打四王）；選單每王標明日期、能否挑戰與強度倍率"},{n:"手動攻擊",d:"手動按攻擊鎖定最近的怪（王在範圍內優先王），近戰範圍2.35、遠程技能3.5（再加怪體型/王加成）；太遠按攻擊會自動追近鎖定的怪並跳提示，進範圍再按就打得到；攻擊冷卻0.42秒、技能0.65秒，冷卻中按鈕顯示剩餘秒數並跳冷卻中提示"},{n:"技能勾選",d:"打勾才能釋放、沒打勾不能釋放：戰鬥界面技能圖示收進一顆技能選單鈕，點開勾選與手動釋放，技能頁也能勾；自動輪替與手動都算，全部取消只剩普通攻擊"},{n:"中高階技能",d:"技能階級綁怪物等級：初階打1–15級怪學（進度10，傷害×1.35）、中階16–30級（進度25，×1.70）、高階31–50級（進度50，×2.15），中階須先學初階、高階須先學中階；組成以屬性段為主（50/55/60%），自動戰鬥輪替最佳屬性系技能並優先打目標弱點屬性（屬防-10%）；技能變強進戰力比，遇強則強怪同步變厚部分抵銷"},{n:"爆擊",d:"全怪通用浮動區間：一般怪爆擊率5%（精英+3%、變異+2%），每隻倍率×1.5–2.2浮動、傷害不固定，可能大於固定補血量，護盾先擋；王滿血不爆擊、血條過半才隨機爆擊（日8%/週10%/月12%/年15%，倍率×1.6–2.3），王回血回到半血以上爆擊暫停"},{n:"51–100級地圖怪物",d:"50–100級共10段×野外/洞穴/地上塔30張地圖，60種新怪物依段出現（星塵荒原到諸天終焉塔）；高階技能31–100級怪可學"},{n:"動態追趕・世界等級",d:"開服2026-12-22起世界等級每日+1（30起上限90）；落後差距20級經驗+100%、10級+50%、5級+25%，晚加入追大部隊，已跟上無加成"},{n:"覺醒節點",d:"50一覺破界（破界斬×2.60）、70二覺共鳴（世界共鳴×3.10）、90三覺演化（演化終焉×3.70）；外觀光環逐階升級、新招進輪替與技能選單可勾選，無職業不叫轉職"},{n:"放置型D方案",d:"50級前離線全獲取×1.0、離線經驗×1.8（相對在線基礎），50級後回減半，逐分鐘跨50切換；放置型約一個月50級"},{n:"傷掉百分比",d:"地圖與目標框改顯示傷170% 掉105%式百分比，不再傷×1.70掉×1.05"},{n:"雲端後端",d:"Cloudflare Worker zhutian-api＋D1：排行榜/世界聊天/雲存檔/世界等級（伺服器）/影子快照；連不上自動退回本地模式，聊天只顯示真人、世界等級退回開服日推算，遊戲照常玩；個人碼是雲存檔鑰匙不要給別人"},{n:"創角取名字",d:"創角輸入名字（最多12字、可🎲隨機），人物頁隨時改名；排行榜/世界聊天/影子快照顯示名字（有稱號帶稱號），改名立即同步後端，舊聊天保留舊名；名字可重複，個人碼才是存檔鑰匙，舊存檔未取名顯示諸天旅人"},{n:"揮刀經驗",d:"怪物沒有總經驗，每下給經驗：每下=整隻經驗÷預期下數（初3/中6/高9），打12下領12下、打9下領9下但打得快，單位時間拉平；精英變異更厚領更多下，連擊算0.6下，計入上限預期×3防弱打刷；王維持勝利獎勵；離線以預期下數結算"},{n:"智慧伺服器",d:"C雲Worker監控排行榜異常（跳級/攻擊暴衝/擊殺速率異常自動記錄標記，標記者不上榜但能玩）、每日世界事件（依世界線分佈生成，揮刀經驗小幅浮動）、自我修復（清舊聊天/過期事件，每小時自動）、管理員API（金鑰ADMIN_KEY，人物頁管理員區查狀態/發公告/解除標記）"},{n:"環境視覺演化腐敗",d:"感覺先行不用數字：環境氣氛五階🌸盛放/🌿生機/🍃平穩/🍂枯萎/🥀腐敗，光影色彩、霧氣紅光、花草枯樹、水塘清濁、村莊垃圾燈火、NPC表情😊😐😟😨全隨繁榮腐敗變化，換階日誌寫世界動態"},{n:"備份個人碼",d:"人物頁/設定頁一鍵複製個人碼備份、匯出文字、下載備份檔；換手機貼碼還原雲存檔（需先同步雲端）；個人碼是唯一鑰匙不要給別人"},{n:"吸血吸魔",d:"揮刀40%觸發吸血吸魔，觸發時各吸傷害一成，浮動跟傷害走（10傷害吸1HP/1MP、200傷害吸20/20），補血固定、吸取浮動；技能施放消耗魔力（近戰1/重矢3/能量球與屬性系5/覺醒8），魔力不足不鎖招，吸魔補回；滿血吸血溢出轉護盾、血盾魔全滿跳字明講，人物頁與本次統計有累計吸血/吸魔/補血次數；補血門檻只在血低於門檻觸發，護盾先擋傷常滿血不觸發是正常；離線同式期望值"},{n:"隨機反制適應",d:"遇強則強看整體強弱（攻擊、防禦、生命護盾、精神、敏捷），每隻怪隨機抽一種反制型：厚血／高防／高傷／破盾／降攻／抗淨化／高命中，突出面越強抽中對應型機率越高、強度越高；弱玩家強度趨近0並可能抽到遲緩型，總強度有上限不是全部一起變強"},{n:"全怪物A案",d:"表定等級照練功區、普通怪傷害以高一級計算；小怪降攻10%／降三防15%／降屬性傷害15%／破盾15%／血過半回血10%一次，精英變異15%／20%／20%／25%／15%；護盾擋全部但破盾穿一部分，吸血一成不砍，王破盾20–35%，離線同步期望值"},{n:"小王大王生態",d:"小怪→精英→小王→大王→日週月年王；世界線越危險、腐敗與反演化壓力越高，小王大王越常出現，場上各最多一隻；小王血量約3.2倍、獎勵2.6倍，大王血量約6.5倍、獎勵5倍，debuff與破盾更強"},{n:"怪物行為反演化",d:"分裂型死亡生2隻分裂體（血量32%、不再分裂）；衝鋒型拉近距離爆發一擊並額外破盾；遠程型保持距離射擊；非目標怪行為有全場冷卻，不會六隻一起圍毆"},{n:"怪物群體增幅",d:"精英、小王、大王會給全場怪物施放攻擊+12%、破防（無視玩家25%防禦減傷）、破盾+10%、護盾10%最大生命、補血6%最大生命、回血每tick0.8%持續10 tick其中一種；同一時間一種主要增幅"},{n:"智慧補血門檻",d:"手動百分比是偏好中心；開啟智慧後依等級、最大血量、補血量、護盾剩餘、目標小王大王/衝鋒遠程、怪物增幅、debuff、腐敗、反演化壓力與最近承傷自動調整，限制40%–70%；普通怪不亂早補，危險時提早補；血量20%以下或下一擊可能致命時緊急保命無視補血冷卻，低血盾薄時緊急開盾，離線同步"},{n:"材料應用",d:"材料四個去處：建設（建築吃主題材料）、養成（屬性材料每日最多餵養5次）、交易（交易所/委託/特產商隊）、改變世界（光暗材料調節腐敗）；演化核心可升級Gene Link、村莊核心、生成權限與銘刻"},{n:"六項效果",d:"力量攻擊+1.2/點、體質防禦+0.5生命+4/點、敏捷閃避+0.4%連擊+0.8%/點、精神補血+1.5護盾+2淨化+1%/點、智力魔法與學習+1%/點、魅力商人折扣與繁榮聲望"}];
function renderDex(){let summary=typeof dexSummaryHtml==="function"?dexSummaryHtml():"";let q=($("dexQ")&&$("dexQ").value||"").trim();let list=DEX.filter(x=>!q||x.n.includes(q)||x.d.includes(q));$("dex").innerHTML=summary+(list.length?list.map(x=>`<div class="listrow"><b>${x.n}</b><span class="small">${x.d}</span></div>`).join(""):'<div class="small">查無此項，換個關鍵字試試。</div>')}
function setHTML(id,html){let e=$(id);if(e&&e._h!==html){e._h=html;e.innerHTML=html}} /* 效能優化：內容沒變不重寫 DOM */
function pageVisible(n){let p=document.getElementById("page-"+n);if(!p)return false;if(p.classList.contains("active"))return true;
 return window.innerWidth>900&&n==="hero"&&document.getElementById("page-battle").classList.contains("active")} /* 桌機三欄戰鬥+人物同屏 */
function render(){syncVisualModeUI();if(!S)return;let _vis=pageVisible;if(typeof updateBossButtons==="function")updateBossButtons();draw();let wl=worldline();
let mpMaxV=mpMax();if(S.mp==null)S.mp=mpMaxV;S.mp=clamp(S.mp,0,mpMaxV);let mpNow=Math.round(S.mp); /* 魔力真值（吸魔/技能消耗），不再假波動 */
setHTML("leftBody",`<b>${heroName()}</b> <b>Lv${S.lv}</b> ${S.blind?"盲盒人物":"明牌人物"}${S.graduated?" · 🎓已畢業":" · 🌱新手期"}
<div class="vital">❤️ 生命 ${Math.ceil(S.hp)}/${S.maxhp}<div class="bar"><i style="width:${clamp(S.hp/S.maxhp*100,0,100)}%"></i></div></div>
<div class="vital shield">🛡️ 護盾 ${Math.ceil(S.shieldVal||0)}/${shieldMax()}<div class="bar"><i style="width:${clamp((S.shieldVal||0)/shieldMax()*100,0,100)}%;background:#38bdf8"></i></div></div>
<div class="vital mp">🔷 精神力 ${mpNow}/${mpMaxV}<div class="bar"><i style="width:${mpNow/mpMaxV*100}%"></i></div></div>
<div class="vital exp">✨ 經驗 ${S.exp}/${expNeed(S.lv)}<div class="bar"><i style="width:${clamp(S.exp/(expNeed(S.lv))*100,0,100)}%"></i></div></div>
🪙 遊戲幣 ${S.coins}　⚔️ 擊殺 ${S.kills}<br>攻擊 ${atk().toFixed(1)}　防禦 ${def().toFixed(1)}<br>
🌍 世界線 <b>${wl}</b>　腐敗 ${S.corruption.toFixed(0)}　繁榮 ${S.prosperity.toFixed(0)}<br>
${bossStatusText()}<br><span class="small">${autoScaleText()}（戰力比 ${playerPowerRatio().toFixed(2)}）</span><br><span class="small">${catchUpText()}<br>${awakenNodeText()}<br>${offlineRatioText()}</span><br>
<span class="small">${STATS.map((n,i)=>n+effStat(i).toFixed(0)).join(" · ")}</span>`);
$("mapTitle").textContent=currentPlace()==="village"?`🏠 諸天中樞村莊 · 房屋村民廣場 · 傳送門通往${selectedWorld().name} · 點地圖選單選預設世界或練功地圖`:S.inWorld?`${curWorld().icon} ${curWorld().name}（預設世界）· ${curWorld().desc} · 特產：${curWorld().special.replace("諸天特產·","")} · 聲望 ${S.rep} · 點傳送門回諸天中樞村莊`:`🗺️ ${MAPS[S.map].name} ${MAPS[S.map].lvMin}–${MAPS[S.map].lvMax}級${MAP_TYPE[MAPS[S.map].type].label} · ${ELEMS[S.mapElem]}屬性 · 傷${Math.round(MAPS[S.map].dmgMul*100)}%/掉${Math.round(MAPS[S.map].rewardMul*100)}%${S.announced?" · 📣明日演化→"+ELEMS[S.tomorrowElem]:" · 📣演化不分日夜"}`;
$("mapEff").textContent=`效率 經驗${Math.round(perMin(session.exp)*10)}/10分 · 幣${Math.round(perMin(session.coins)*10)}/10分`;
setHTML("top",`${heroName()} Lv${S.lv}｜遊戲幣 ${S.coins}｜擊殺 ${S.kills}｜世界線 <b>${wl}</b>`);
setHTML("statusbar",`<b>${heroName()} Lv${S.lv}</b><span class="expwrap"><span class="expbar"><i style="width:${clamp(S.exp/(expNeed(S.lv))*100,0,100)}%"></i></span></span><span>經驗 ${S.exp}/${expNeed(S.lv)}</span><span>🪙 ${S.coins}</span><span>⚔️ 擊殺 ${S.kills}</span><span>📈 每分鐘 經驗 ${perMin(session.exp)}／幣 ${perMin(session.coins)}／擊殺 ${perMin(session.kills)}</span><span>世界線 <b>${wl}</b></span>`);
{let pi=$("portraitImg");if(pi){let src=characterAsset("hero");let psrc=src.startsWith("data:")?src:src+"?v=20261224a";if(pi.getAttribute("src")!==psrc)pi.src=psrc}
$("phName").textContent=heroName();$("phLv").textContent="Lv"+S.lv;
let hpP=clamp(S.hp/S.maxhp*100,0,100),mpP=clamp(mpNow/mpMaxV*100,0,100);
$("phHp").style.width=hpP+"%";$("phHpTxt").textContent=`HP ${Math.ceil(S.hp)} / ${S.maxhp}`+((S.shieldVal||0)>0?`　🛡️${Math.ceil(S.shieldVal)}`:"");
$("phMp").style.width=mpP+"%";$("phMpTxt").textContent=`MP ${mpNow} / ${mpMaxV}`;
let exP=clamp(S.exp/expNeed(S.lv)*100,0,100);$("phExp").style.width=exP+"%";$("phExpTxt").textContent="EXP "+exP.toFixed(1)+"%";
$("minimapTitle").textContent=S.inWorld?curWorld().icon+" "+curWorld().name:currentPlace()==="village"?"🏠 諸天中樞村莊":MAPS[S.map].name;let pb=$("portalBtn");if(pb)pb.textContent=S.inWorld?"🌀 回諸天中樞村莊":currentPlace()==="village"?"🌀 傳送："+selectedWorld().name:"🏠 回諸天中樞村莊"}
let tgt=heroTargetMonster();setHTML("targetBar",currentPlace()==="village"?`<div class="tgtHead"><span class="tgtName">🏠 諸天中樞村莊 · 休息中</span></div>`:tgt?`<div class="tgtHead"><span class="tgtName">${tgt.rank==="bigBoss"?"👑大王 ":tgt.rank==="miniBoss"?"👑小王 ":tgt.elite?"👑精英 ":"🎯 "}${tgt.name} Lv${tgt.lv}</span>${tgt.isBoss?"":`<span class="adaptBadge">⚔️表定Lv${tgt.lv}／戰鬥Lv${tgt.combatLv||tgt.lv+3}</span>`}${adaptationText(tgt)?`<span class="adaptBadge">${adaptationText(tgt)}</span>`:""}${tgt.behavior&&tgt.behavior!=="normal"?`<span class="adaptBadge">${({split:"🧬分裂型",charge:"💨衝鋒型",ranged:"🏹遠程型"}[tgt.behavior]||"")}</span>`:""}${typeof monsterBuffText==="function"&&monsterBuffText()?`<span class="adaptBadge">${monsterBuffText()}</span>`:""}${tgt.shieldVal>0?`<span class="adaptBadge">🔷怪物護盾${Math.round(tgt.shieldVal)}</span>`:""}<span class="tgtElem">${ELEMS[tgt.elem]}·副?${tgt.mutant?" · 🧬變異":""} · ${tierOf(tgt.tier).label} 物防${Math.round(tgt.physDef||0)} 魔防${Math.round(tgt.magDef||0)} 屬防${Math.round(elemDefRate(tgt)*100)}%${(tgt.evoP||0)>=.03?" · 🧬演化血+"+Math.round((tgt.evoP)*60)+"%減傷"+Math.round((tgt.defRed||0)*100)+"%"+(evoBonusText(tgt.evoP)?" "+evoBonusText(tgt.evoP):""):""} · ${autoScaleText(tgt.scaleMul)}${tgt.isBoss?" · 階梯強度×"+(tgt.bossLadderF||1).toFixed(2)+(BOSS_TIERS[tgt.bossTier]&&BOSS_TIERS[tgt.bossTier].atkDown?" · ☠️降攻"+Math.round(BOSS_TIERS[tgt.bossTier].atkDown*100)+"%降防"+Math.round(BOSS_TIERS[tgt.bossTier].defDown*100)+"%降屬性"+Math.round(BOSS_TIERS[tgt.bossTier].elemDown*100)+"%"+(tgt.bossDebuffActive?"生效中剩"+Math.max(0,(tgt.bossDebuffUntilTick||0)-(tgt.bossTicks||0))+" tick":"")+" · 血過半回血"+Math.round(BOSS_TIERS[tgt.bossTier].healPct*100)+"%"+(tgt.bossHealed?"（已觸發）":""):""):""} · ${monsterCritText(tgt)}${tgt.isBoss?"":""+" · A案降攻"+Math.round(monsterAProfile(tgt).atkDown*100)+"%降三防"+Math.round(monsterAProfile(tgt).defDown*100)+"%破盾"+Math.round(monsterAProfile(tgt).shieldBreak*100)+"%"} · 距離${heroDistTo(tgt).toFixed(1)}${heroDistTo(tgt)<=manualRangeFor(tgt)?"（⚔️可攻擊）":"（太遠，按攻擊追近）"} · ${tgt.wl||wl}之線 傷${Math.round((tgt.dmgMul||1)*100)}% 掉${Math.round((tgt.dropMul||1)*100)}%</span><span class="tgtHp">${Math.max(0,Math.ceil(tgt.hp))}/${tgt.max}</span></div><div class="bar"><i style="width:${clamp(tgt.hp/tgt.max*100,0,100)}%"></i></div>`:`<div class="tgtHead"><span class="tgtName">🎯 尋找怪物中…</span></div>`);
setHTML("statusIcons",[`🌍 ${wl}之線 傷${Math.round(wlEffect(wl).dmg*100)}% 掉${Math.round(wlEffect(wl).drop*100)}%`,`🩸 腐敗 ${S.corruption.toFixed(0)}`,`🏡 繁榮 ${S.prosperity.toFixed(0)}`,S.fusions&&S.fusions.length?"✨ "+S.fusions[S.fusions.length-1]:"",heroTitle()?"🏷️ "+heroTitle():"",expGainMul(S.lv)<1?"📉 50後經驗獲取×"+expGainMul(S.lv)+"（需求封頂）":"",calendarExpText(),catchUpMul()>1?catchUpText():"",awakenStage()?awakenNodeText():"",bossDebuffText(),(()=>{let b=bestElemSkillFor(null);return b?"✨ "+b.name+" ×"+SKILL_TIERS[b.tier].mul:""})(),boostMul("exp")>1?"🧪 經驗×"+boostMul("exp")+" 剩"+boostRemainMin("exp")+"分":"",boostMul("elem")>1?"🌈 屬性×"+boostMul("elem")+" 剩"+boostRemainMin("elem")+"分":"",boostMul("equip")>1?"🗡️ 成長×"+boostMul("equip")+" 剩"+boostRemainMin("equip")+"分":"",autoScaleText(),evoText()].filter(Boolean).map(x=>`<span>${x}</span>`).join(""));
{let _all=BASE_SKILLS.map(x=>x[0]).concat(learnedElemSkills().map(s=>s.name)),_on=_all.filter(skillEnabled).length,_hint=$("skillMenuHint"); /* 技能圖示收進選單：界面只留一顆技能鈕，小字顯示已勾招數 */
if(_hint){let _txt=_on?("已勾"+_on+"招"):"全取消·普攻";if(_hint.textContent!==_txt)_hint.textContent=_txt}
let _sm=document.getElementById("skillMenu");if(_sm&&!_sm.classList.contains("hidden"))renderSkillMenu()}
if(_vis("hero"))setHTML("sessionStats",`上線 ${Math.max(1,Math.round((Date.now()-session.start)/60000))} 分鐘｜經驗 +${session.exp}｜遊戲幣 +${session.coins}｜擊殺 ${session.kills}<br>🩸 本次吸血 +${Math.round(session.lsHp||0)}（滿血溢出轉護盾 +${Math.round(session.lsShield||0)}）｜🔷 本次吸魔 +${Math.round(session.lsMp||0)}｜💚 補血 ${session.healCasts||0} 次共 +${Math.round(session.healTotal||0)}（${typeof smartHealText==="function"?smartHealText():"門檻"+(((S.auto&&S.auto.healPct)||50))+"%"}：血低於 ${Math.round(S.maxhp*(typeof smartHealThreshold==="function"?smartHealThreshold().pct:((S.auto&&S.auto.healPct)||50)/100))}/${S.maxhp} 才補 +${healAmount()}，護盾先擋傷所以常滿血、不觸發補血是正常）<br>材料 ${Object.entries(session.mats).map(([k,v])=>k+"×"+v).join("、")||"尚無"}<br><span class="small">每分鐘：經驗 ${perMin(session.exp)}、幣 ${perMin(session.coins)}、擊殺 ${perMin(session.kills)}｜效率：經驗 ${Math.round(perMin(session.exp)*10)}／10分、幣 ${Math.round(perMin(session.coins)*10)}／10分</span>`);
if(document.activeElement!==$("healPct")){$("healPct").value=(S.auto&&S.auto.healPct)||50;$("healPctVal").textContent=((S.auto&&S.auto.healPct)||50)+"%"}if($("smartHeal"))$("smartHeal").checked=!S.auto||S.auto.smartHeal!==false
if($("shieldPct")&&document.activeElement!==$("shieldPct")){$("shieldPct").value=(S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50;$("shieldPctVal").textContent=(((S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50))+"%"}
if(document.activeElement!==$("autoSell"))$("autoSell").checked=!!(S.auto&&S.auto.autoSell);
if(document.activeElement!==$("autoKeep"))$("autoKeep").value=(S.auto&&S.auto.keep!=null)?S.auto.keep:10;
if(document.activeElement!==$("autoBoss"))$("autoBoss").checked=!!(S.auto&&S.auto.autoBoss);
if(document.activeElement!==$("powersave"))$("powersave").checked=!!(S.auto&&S.auto.powersave);
/* 效能：戰鬥頁掛機時，背包/商城/技能等重頁面每 4 次 render 才重建一次（HUD 每幀照常） */
window._renderN=(window._renderN||0)+1;{let bp=document.getElementById("page-battle");if(bp&&bp.classList.contains("active")&&window._renderN%4!==0&&!window._forceRender){renderLog();return}window._forceRender=false}
/* 效能優化（Zhang 朋友電腦玩很頓）：重頁面（圖鑑/商城/技能/裝備/背包/交易所/村莊/世界）
   只在該頁看得到時才重建 DOM，隱藏頁完全跳過；切頁 showPage 強制 render 立刻刷新。
   原本每3.6秒把全部頁面（含圖鑑170列+商城+技能格）重建一次，桌機三欄同屏最有感。 */
if(_vis("settings"))$("offHist").innerHTML=(S.offHist&&S.offHist.length)?S.offHist.map(h=>`<div class="listrow"><span>${h.t}（${h.hrs}小時${h.retreat?" · 撤退":""}）</span><span>擊殺 ${h.kills} · 幣 +${h.coins} · 經驗 +${h.exp}</span></div>`).join(""):"尚無離線結算紀錄。關掉瀏覽器也會結算（上限 12 小時），撐不住會撤退、只結算到撤退前。";
if(_vis("hero"))renderDex();if(_vis("shop"))renderShop();
$("editorLock").classList.toggle("hidden",!!S.graduated);$("editorBody").classList.toggle("hidden",!S.graduated);
$("announce").textContent=S.announced?`世界公告：明天地圖開始演化，主屬性可能翻轉為${ELEMS[S.tomorrowElem]}（王的修飾屬性不劇透）`:"世界公告：演化不分日夜，快慢都會影響。";
{let hn=$("heroNameNow");if(hn)hn.textContent=cleanHeroName(S.name)?S.name:"尚未取名（顯示諸天旅人）";let ri=$("renameInput");if(ri&&document.activeElement!==ri)ri.value=cleanHeroName(S.name)}
if(_vis("hero")){$("hero").innerHTML=`生命 <div class="bar"><i style="width:${clamp(S.hp/S.maxhp*100,0,100)}%"></i></div>${Math.ceil(S.hp)}/${S.maxhp}　🛡️護盾 ${Math.ceil(S.shieldVal||0)}/${shieldMax()}　🔷魔力 ${Math.round(S.mp||0)}/${mpMax()}　🩸吸血吸魔 40%觸發·各傷害一成（本次吸血+${Math.round(session.lsHp||0)} 溢出轉護盾+${Math.round(session.lsShield||0)} 吸魔+${Math.round(session.lsMp||0)}）　攻擊 ${atk().toFixed(1)}　防禦 ${def().toFixed(1)}　經驗 ${S.exp}/${expNeed(S.lv)}<br>
攻擊組成 力量${(effStat(0)*1.2).toFixed(0)}＋武器${equipBonus(S.equip.weapon,2).toFixed(0)}＋飾品${equipBonus(S.equip.acc,.8).toFixed(0)}＋屬性${elemAtk().toFixed(0)}（總和${elemSum().toFixed(0)}，遞減後）<br>${pierceText()}<br>裝備成長 武器+${S.equip.weapon} 防具+${S.equip.armor} 盾+${S.equip.shield} 飾品+${S.equip.acc}（擊殺進度 ${S.equipProg.toFixed(1)}/${equipNeed()}，門檻隨強化陡升）<br>
元素累積 ${Object.entries(S.elem).filter(([,v])=>v>0).map(([k,v])=>ELEMS[k]+v.toFixed(1)).join("、")||"尚無"}${S.fusions&&S.fusions.length?"｜融合："+S.fusions.join("、"):""}${S.graduated?"｜種子屬性已保留一半":"｜新手試用裝生效中，10級畢業保留一半"}`;
{let eff=[
["每點攻擊+1.2","當前攻擊+"+(effStat(0)*1.2).toFixed(1)],
["每點防禦+0.5、生命上限+4","當前防禦+"+(effStat(1)*.5).toFixed(1)+"、生命上限"+(effStat(1)>=10?"+":"")+Math.round((effStat(1)-10)*4)],
["每點閃避+0.4%、連擊+0.8%（超過10）","當前閃避"+(dodgeChance()*100).toFixed(1)+"%、連擊"+(extraStrikeChance()*100).toFixed(1)+"%"],
["每點補血+1.5、護盾+2、魔力+5、淨化+1%","當前補血"+healAmount()+"、護盾"+shieldAmount()+"/上限"+shieldMax()+"、魔力"+mpMax()+"、淨化"+Math.round(cleanseChance()*100)+"%"],
["每點魔法傷害+1%、學習速度+1%","當前魔法×"+magicMul().toFixed(2)+"、學習×"+learnMul().toFixed(2)],
["每點商城折扣0.3%（超過10）、繁榮+0.5%","當前魅力折扣-"+(charismaDisc()*100).toFixed(1)+"%、繁榮×"+prosperityMul().toFixed(2)+"、聲望獎勵+"+repBonus()]];
$("stats").innerHTML='<div class="grid">'+STATS.map((n,i)=>`<div class="tile"><b>${n} ${effStat(i).toFixed(1)}</b> <span class="small">（基礎${S.stats[i].toFixed(1)}＋行為成長${((S.behavior&&S.behavior[i])||0).toFixed(1)}／軟上限${behaviorCap(i).toFixed(1)}）</span><br><span class="small">${eff[i][0]}<br>${eff[i][1]}</span> ${S.free?`<button onclick="addFreePoint(${i})">+自由點</button>`:""}</div>`).join("")+"</div>"+(S.free?`自由點 ${S.free}（升級+2；行為成長為主、自由點為輔）`:`<span class="small">行為成長為主、自由點為輔：打怪自動升六項；軟上限每10級+15%（目前×${behaviorCapMul().toFixed(2)}，Lv${behaviorNextCapLv()}再提高）</span>`)}
$("skills").innerHTML='<button onclick="showPage(\'skills\')">✨ 開技能欄（開局三招＋盾擊、學習進度、屬性融合、輔助設定）</button>'}
if(_vis("skills")){let skLv=c=>Math.floor(Math.sqrt((c||0)/10))+1;
$("baseSkills").innerHTML='<div class="small">☑ 打勾才能釋放，☐ 沒打勾不能釋放（自動輪替與手動按鈕都算；全部取消只剩普通攻擊）</div><div class="skillGrid">'+BASE_SKILLS.map(([n,ic,d])=>{let c=S.skills[n]||0;return `<div class="skillCard"><label style="float:right"><input type="checkbox" ${skillEnabled(n)?"checked":""} onchange="setSkillOn('${n}',this.checked)"> 釋放</label><div class="skillIcon">${ic}</div><b>${n}</b> <span class="small">熟練 Lv${skLv(c)} · 使用 ${Math.floor(c)} 次</span><br><span class="small">${d}</span><div class="bar"><i style="width:${(c%50)/50*100}%"></i></div><span class="small">熟練進度 ${c%50}/50</span></div>`}).join("")+"</div>";
let learned=learnedElemSkills().sort((a,b)=>b.tier-a.tier||(S.elem[b.elem]||0)-(S.elem[a.elem]||0));
$("learnedSkills").innerHTML=learned.length?'<div class="skillGrid">'+learned.map(s=>{let t=SKILL_TIERS[s.tier];return `<div class="skillCard"><label style="float:right"><input type="checkbox" ${skillEnabled(s.name)?"checked":""} onchange="setSkillOn('${s.name}',this.checked)"> 釋放</label><div class="skillIcon">✨</div><b style="color:${ELEM_COLOR[s.elem]}">${s.name}</b> <span class="small">傷害×${t.mul} · 使用 ${Math.floor(S.skills[s.name]||0)} 次</span><br><span class="small">打${t.lvMin}–${t.lvMax}級${ELEMS[s.elem]}屬性怪學會 · 物理${Math.round(t.mix.phys*100)}%／魔法${Math.round(t.mix.mag*100)}%／屬性${Math.round(t.mix.elem*100)}% · 自動戰鬥輪替、弱點屬性優先</span></div>`}).join("")+"</div>":'<div class="small">尚未學會新技能——去打你想要的那種怪：1–15級怪學初階（進度10）、16–30級學中階（進度25）、31–50級學高階（進度50）。</div>';
$("learnProg").innerHTML='<div class="small" style="margin:6px 0">'+awakenNodeText()+'</div><div class="skillGrid">'+AWAKEN_NODES.map(n=>{let un=S.lv>=n.lv;return `<div class="skillCard" style="${un?"":"opacity:.55"}">${un?`<label style="float:right"><input type="checkbox" ${skillEnabled(n.skill)?"checked":""} onchange="setSkillOn('${n.skill}',this.checked)"> 釋放</label>`:""}<div class="skillIcon">${n.icon}</div><b style="color:${n.color}">${n.skill}</b> <span class="small">${un?"傷害×"+n.mul+" · 使用 "+Math.floor(S.skills[n.skill]||0)+" 次":"🔒 Lv"+n.lv+" 解鎖"}</span><br><span class="small">${n.desc}</span></div>`}).join("")+"</div>"+'<div class="learnGrid">'+Object.keys(ELEMS).map(k=>`<div class="learnCell"><span style="color:${ELEM_COLOR[k]}">●</span> <b>${ELEMS[k]}系</b><br>`+SKILL_TIERS.map((t,ti)=>{let done=!!S.skills[elemSkillName(k,ti)],v=skillLearnProgress(k,ti);return `<span class="small">${t.name}（${t.lvMin}–${t.lvMax}級怪 ×${t.mul}）${done?"✅":v.toFixed(1)+"/"+t.need}</span><div class="bar"><i style="width:${done?100:clamp(v/t.need*100,0,100)}%;background:${ELEM_COLOR[k]}"></i></div>`}).join("")+"</div>").join("")+"</div>";
let elemMax=Math.max(15,...Object.values(S.elem));
$("elemProg").innerHTML='<div class="learnGrid">'+Object.keys(ELEMS).map(k=>`<div class="learnCell"><span style="color:${ELEM_COLOR[k]}">●</span> ${ELEMS[k]}屬性 ${(S.elem[k]||0).toFixed(1)}<div class="bar"><i style="width:${clamp((S.elem[k]||0)/elemMax*100,0,100)}%;background:${ELEM_COLOR[k]}"></i></div></div>`).join("")+"</div>"+(S.fusions&&S.fusions.length?'<div class="small">已融合：<b>'+S.fusions.join("、")+"</b>（疊加不覆蓋，繼續打怪還能再疊）</div>":"");
$("fusionProg").innerHTML=FUSION_RECIPES.map(f=>{let done=S.fusions&&S.fusions.includes(f[0]);let pct=clamp(Math.min((S.elem[f[1]]||0)/f[2],(S.elem[f[3]]||0)/f[4])*100,0,100);return `<div class="listrow"><span>${done?"✅":"◐"} <b>${f[0]}</b> <span class="small">${ELEMS[f[1]]}${(S.elem[f[1]]||0).toFixed(1)}/${f[2]} ＋ ${ELEMS[f[3]]}${(S.elem[f[3]]||0).toFixed(1)}/${f[4]}</span></span><span class="small">${done?"已融合":Math.floor(pct)+"%"}</span></div>`}).join("");
if(document.activeElement!==$("skillHealPct")){$("skillHealPct").value=(S.auto&&S.auto.healPct)||50;$("skillHealPctVal").textContent=((S.auto&&S.auto.healPct)||50)+"%"}if($("skillSmartHeal"))$("skillSmartHeal").checked=!S.auto||S.auto.smartHeal!==false
if($("skillShieldPct")&&document.activeElement!==$("skillShieldPct")){$("skillShieldPct").value=(S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50;$("skillShieldPctVal").textContent=(((S.auto&&S.auto.shieldPct)!=null?S.auto.shieldPct:50))+"%"}}

if(_vis("equip")){let eqNeed=equipNeed(),eqPct=clamp(S.equipProg/eqNeed*100,0,100);
let awakenColor=ELEM_COLOR[playerMainElem()]||"#fde68a";
let eqItems=[["assets/equipment/weapon.svg","🗡️","武器",equipAwakenName("weapon"),S.equip.weapon,"攻擊 +"+equipBonus(S.equip.weapon,2).toFixed(1)+(S.equip.weapon>10?"（邊際遞減）":"")+"<br>"+pierceText(),"weapon"],["assets/equipment/armor.svg","👕","防具",equipAwakenName("armor"),S.equip.armor,"防禦 +"+equipBonus(S.equip.armor,1.5).toFixed(1)+(S.equip.armor>10?"（邊際遞減）":""),"armor"],["assets/equipment/shield.svg","🛡️","盾牌",equipAwakenName("shield"),S.equip.shield,"格擋防禦 +"+equipBonus(S.equip.shield,1.2).toFixed(1)+(S.equip.shield>10?"（邊際遞減）":"")+" · 盾擊成長","shield"],["assets/equipment/accessory.svg","💍","飾品",equipAwakenName("acc"),S.equip.acc,"屬性共鳴攻擊 +"+equipBonus(S.equip.acc,.8).toFixed(1)+(S.equip.acc>10?"（邊際遞減）":""),"acc"]];
$("equip").innerHTML='<div class="dollWrap"><div class="dollGlow"></div><img class="dollHero" src="'+characterAsset("hero")+'" alt="人物"><div class="dollName">Lv'+S.lv+' '+heroName()+(heroTitle()?"【"+heroTitle()+"】":"")+' <span class="small">'+(S.blind?"盲盒人物":"明牌人物")+'</span><small>攻擊 '+atk().toFixed(1)+' · 防禦 '+def().toFixed(1)+'</small></div>'+eqItems.map((e,ix)=>`<div class="dollSlot s${ix}" title="${e[3]}"><span class="slotTag">E</span><img src="${e[0]}" alt="${e[2]}" style="filter:drop-shadow(0 0 ${equipStage(e[4])*4}px ${awakenColor}) saturate(${1+equipStage(e[4])*.3})" onerror="this.outerHTML='${e[1]}'"><b class="plus">+${e[4]}</b><small>${e[2]}${equipStage(e[4])?" ✦"+equipStage(e[4]):""}</small></div>`).join("")+'<div class="dollSlot s4 empty"><span class="slotTag">E</span><b>✦</b><small>融合</small></div><div class="dollSlot s5 empty"><span class="slotTag">E</span><b>♛</b><small>稱號</small></div></div><div class="equipGrid">'+eqItems.map(e=>`<div class="equip"><div class="equipIcon"><img src="${e[0]}" alt="${e[2]}" style="filter:drop-shadow(0 0 ${equipStage(e[4])*5}px ${awakenColor}) saturate(${1+equipStage(e[4])*.3})" onerror="this.outerHTML='${e[1]}'"></div><b>${e[2]} <span class="plusTxt">+${e[4]}</span></b><br><b style="color:${awakenColor}">「${e[3]}」</b><br><span class="small">${e[5]}<br>${equipAwakenText(e[6])}<br>屬性累積：${Object.entries(S.elem).filter(([,v])=>v>0).map(([k,v])=>ELEMS[k]+v.toFixed(1)).join("、")||"尚無"}<br>融合：${S.fusions&&S.fusions.length?S.fusions.join("、"):"尚未融合（例：火15＋冰10→極寒之焰）"}<br>銘刻：本人養成（個人碼 ${S.personal}）<br>成長進度 ${S.equipProg.toFixed(1)}/${eqNeed}</span><div class="bar"><i style="width:${eqPct}%"></i></div></div>`).join("")+"</div>";
}
if(_vis("bag")){let tabs=["材料","特產","收集裝備","外觀"];$("bagTabs").innerHTML=tabs.map(t=>`<button class="${bagTab===t?"active":""}" onclick="bagTab='${t}';render()">${t}</button>`).join("");
let bagQ=($("bagQ")&&$("bagQ").value||"").trim();
$("bag").innerHTML=bagTab==="材料"?Object.entries(S.bag).filter(([k])=>!bagQ||k.includes(bagQ)).map(([k,v])=>`<div class="listrow"><b>${k} ×${v}</b><span class="small">行情 ${price(k)} 幣｜用途：${typeof materialUseText==="function"?materialUseText(k):"交易所"}</span></div>`).join("")||'<div class="small">查無此材料。</div>':
bagTab==="特產"?Object.entries(S.special).map(([k,v])=>k+" ×"+v).join("<br>"):
bagTab==="收集裝備"?S.collection.join("<br>")+'<div class="small">銘刻來歷與養成進度預留；養好裝備正式流通等開放打造後。</div>':
SHOP_COSMETICS.filter(x=>S.shop.owned.includes(x.id)).map(x=>`<div class="listrow"><span>${x.icon} ${x.name} <span class="small">${SHOP_CAT_LABEL[x.cat]}</span></span>${S.shop.equipped[x.cat]===x.id?'<span class="good">穿戴中</span>':`<button onclick="equipCosmetic('${x.id}')">換上</button>`}</div>`).join("")+'<div class="small">更多外觀在商城分頁，用遊戲幣買。</div>';
}
if(_vis("market")){let mats=Object.keys(S.bag);
$("market").innerHTML=!S.graduated?`<span class="warn">先打後商：10級新手畢業後開放（目前 Lv${S.lv}）</span>`:
`<button onclick="marketOpen=!marketOpen;render()">${marketOpen?"收起交易所":"點開交易所全樣"}</button>`+
(marketOpen?mats.map(m=>`<div>${m} 行情 ${price(m)} <button onclick="trade('${m}',true)">買</button><button onclick="trade('${m}',false)">賣</button></div>`).join("")+'<div class="small">影子攤位、公告連動、我的上架預留；系統補貨錨定價格，無法囤貨壟斷。</div>'
:`<div>簡易走勢：${mats.map(m=>m+" "+price(m)).join("｜")}</div><div class="small">未點開：簡易走勢圖＋簡單拍賣（點上方展開全樣）</div>`);
}
if(!wlTableBusy()&&(_vis("village")||_vis("world"))){wlTableCapture();if(_vis("village"))$("village").innerHTML=`繁榮 ${S.prosperity.toFixed(0)}｜腐敗 ${S.corruption.toFixed(0)}｜世界線 ${wl}${S.wlCandidate?`（正往${S.wlCandidate}之線演化，慣性 ${(S.wlCandidateMin/60).toFixed(1)}/8 小時）`:""}｜城牆 ${S.buildings.wall} 農田 ${S.buildings.farm} 神殿 ${S.buildings.temple}<br>`+
(wl==="光"?"村民擺攤、孩童奔跑、農田豐收，村莊熱鬧。":S.corruption>60?"村民閉門躲避，只剩哨塔燈光，氣氛緊張。":"村民日常耕作巡邏，偶爾談起明日地圖演化。")+
`<br><span class="small">🌍 生態報告：${wlEffectText(wl)}（精英比例 ${Math.round(wlEffect(wl).elite*100)}%）</span><br><span class="small">${bossStatusText()}</span>`;
if(_vis("world"))$("world").innerHTML=`目前：${S.inWorld?"預設世界「"+curWorld().name+"」":currentPlace()==="village"?"🏠 諸天中樞村莊（傳送門在這裡）":"練功地圖「"+MAPS[S.map].name+"」"}｜${curWorld().name}聲望 <b>${worldRepOf(curWorld().id)}</b>（各世界獨立）<br><span class="small">聲望解鎖：${S.rep>=30?"✅":"🔒"}30 世界商店　${S.rep>=100?"✅":"🔒"}100 勢力委託（每日7件・獎勵15）　${S.rep>=200?"✅":"🔒"}200 居民信任（委託/商店八折）　${S.rep>=400?"✅":"🔒"}400 世界貴賓（每日10件・獎勵20）<br>創作收益欄位：${S.creatorRevenue}（預留）｜任務PvP影子版：對手 ${S.taskPvp.shadowTeam}，最佳成績 ${S.taskPvp.best}（預留，不強制PvP）</span>`;}if(_vis("village")||_vis("world"))renderWlTables()
if(_vis("world")){{let q=ensureRepQuest(),cd=Math.ceil((q.cooldownUntil-Date.now())/60000),html=`<h4>📜 居民委託（完成才給聲望）</h4><div class="small">今日完成 ${q.done}/${repDailyCap()} 件 · 每件獎勵聲望+${repReward()} · 完成後冷卻30分鐘</div>`;
if(q.active){let c=q.active,ready=c.type==="kill"?(c.progress||0)>=c.need:c.type==="mat"?(S.bag[c.mat]||0)>=c.need:S.coins>=c.need;
html+=`<div class="tile"><b>${commissionText(c)}</b><br><span class="small">${c.desc}</span><br><button class="gold" onclick="completeCommission()">${ready?"✅ 交付委託，領聲望+"+repReward():"交付委託（條件未達成）"}</button><button class="alt" onclick="abandonCommission()">放棄（冷卻10分鐘）</button></div>`}
else if(q.done>=repDailyCap())html+=`<div class="small">🌙 今日委託已達上限，明天居民會再貼新委託。</div>`;
else if(cd>0)html+=`<div class="small">⏳ 委託冷卻中，約 ${cd} 分鐘後居民貼出下一件。</div>`;
else if(q.offer)html+=`<div class="tile"><b>${commissionText(q.offer)}</b><br><span class="small">${q.offer.desc}</span><br><button class="gold" onclick="acceptCommission()">${S.inWorld?"接取委託":"先傳送進"+curWorld().name+"接委託"}</button></div>`;
if(S.rep>=30)html+=`<div class="small">🏪 世界商店（聲望30解鎖）：<button onclick="buyWorldShop()">買${curWorld().special}（${Math.round(200*repDiscount())}幣）</button></div>`;
$("repQuest").innerHTML=html}
{let wlEl=$("worldList");if(wlEl)wlEl.innerHTML='<h4>🌍 基本屬性預設世界（金木水火土日月黑闇暗光＋星砂）</h4><div class="presetGrid">'+PRESET_WORLDS.map(w=>{let cur=S.inWorld&&S.worldId===w.id;return `<div class="tile"><b>${w.icon} ${w.name}</b> <span class="small">${ELEMS[w.elem]}屬性 · 聲望 ${worldRepOf(w.id)}${cur?" · 📍目前世界":""}</span><br><span class="small">${w.desc}<br>特產：${w.special}</span><br><button class="gold" onclick="enterWorld('${w.id}')">${cur?"回諸天中樞村莊":"🌀 傳送進入"}</button><button onclick="applyPresetWorld('${w.id}');showPage('editor')">🛠️ 編輯器模板</button></div>`}).join("")+'</div><div class="small">每個世界怪物池對應屬性、居民委託與聲望獨立計算；編輯器模板以該世界為骨架，規則仍由演化系統管理，只能生成平衡的一切。</div>'}
}if(typeof renderFeatures==="function")renderFeatures(_vis);$("saveInfo").textContent="個人碼："+S.personal+"｜簽章存檔於瀏覽器；複製給他人個人碼不符只能查看。純前端無法百分百防改，目標是篡改污染不了公開世界。";
renderLog()}
if(load()){pendingOffline=true;spawn();render()}showTitle();draw()
$("muteBtn").textContent=muted?"🔇":"🔊";drawGrid();addEventListener("resize",draw);setInterval(battleTick,900);/* rAF 連續幀：移動每幀以 dt 推進＋重畫，目標 60fps 絲滑；
   省電模式降為約 20fps（dt 累積，移動速度不變）。舊版 80ms 定時重畫只有 12.5fps。 */
let _lastFrame=performance.now(),_frameAcc=0;
function frameLoop(now){requestAnimationFrame(frameLoop);
 let dt=(now-_lastFrame)/1000;_lastFrame=now;
 /* 自適應畫質：幀時持續過長就降解析度保絲滑（移動速度由 dt 模型保證不變） */
 if(dt>0&&dt<.5){window._dtEma=window._dtEma?window._dtEma*.95+dt*.05:dt;
  if(window._dtEma>.022&&!window.__lowQ)window.__lowQ=true}
 if(document.hidden)return;let bp=document.getElementById("page-battle");if(bp&&!bp.classList.contains("active"))return;
 let ts=document.getElementById("titleScreen");if(ts&&!ts.classList.contains("hidden"))return;
 _frameAcc+=dt;
 if(S&&S.auto&&S.auto.powersave&&_frameAcc<.05)return;
 /* 效能優化（Zhang 朋友電腦玩很頓）：桌機大畫布或自適應低畫質時繪圖上限約30fps，
    移動以 dt 推進速度不變；手機小畫布維持60fps絲滑 */
 let _cv=document.getElementById("map");
 if((window.__lowQ||(_cv&&_cv.clientWidth>1000))&&_frameAcc<.033)return;
 let step=Math.min(_frameAcc,.1);_frameAcc=0;
 updateMovement(step,now);draw()}
requestAnimationFrame(frameLoop);
addEventListener("pagehide",()=>{if(S)save()});
document.addEventListener&&document.addEventListener("visibilitychange",()=>{
 if(!S)return;
 if(document.hidden){save();return} /* 隱藏時存檔記下離開時刻（pendingOffline 時 save 保留原 last） */
 /* 頁面沒被關掉、只是切走一晚再回來：沒有重新 load，也要跳離線結算 */
 let ts=document.getElementById("titleScreen");
 if(!pendingOffline&&(!ts||ts.classList.contains("hidden")))offline();
});

/* ===== 影片組織操作：搖桿 / 攻擊鈕 / 技能鈕 / 紅水 / 聊天（呈現層，存檔不動） ===== */
let potionN=10;
/* 手動攻擊/技能冷卻與回饋（Zhang 回報有時有有時沒有）：舊版沒冷卻也沒提示，
   距離不過只寫日誌。改為鎖定最近怪、範圍放寬、太遠追近＋跳提示、
   冷卻中按鈕顯示剩餘秒數並跳「冷卻中」浮字，不再默默沒反應。 */
let manualReadyAt=0,manualCdTimer=null,lastManualHintAt=0;
function manualCdLeft(){return Math.max(0,manualReadyAt-Date.now())}
function refreshAttackBtn(){let b=typeof document!=="undefined"&&document.getElementById("attackBtn");if(!b)return;
 let left=manualCdLeft(),h=document.getElementById("attackHint");
 if(h)h.textContent=left>0?("冷卻"+(left/1000).toFixed(1)+"s"):"鎖定最近";
 b.style.filter=left>0?"grayscale(.7) brightness(.75)":"";
 b.style.opacity=left>0?".75":"1"}
function startManualCd(ms){manualReadyAt=Date.now()+ms;refreshAttackBtn();
 if(manualCdTimer)clearInterval(manualCdTimer);
 manualCdTimer=setInterval(()=>{refreshAttackBtn();if(manualCdLeft()<=0){clearInterval(manualCdTimer);manualCdTimer=null}},90)}
function manualHint(text){let now=Date.now();addFloat(heroPos.x,heroPos.y-.9,text,"#fbbf24");
 if(now-lastManualHintAt>900){lastManualHintAt=now;toast(text)}log(text)}
function manualGate(skill){ /* 回傳可打的目標；不可打時給明確回饋並回傳 null */
 if(!S){manualHint("⚔️ 先進入遊戲再攻擊");return null}
 if(currentPlace()==="village"||!monsters.some(m=>m.hp>0)){manualHint("🎯 村莊裡沒有怪，去地圖選單選練功圖或預設世界");return null}
 let left=manualCdLeft();
 if(left>0){manualHint("⏳ 冷卻中，還要 "+(left/1000).toFixed(1)+" 秒");beep(180,.05,"square",.02);return null}
 let m=manualTargetMonster(skill);if(!m){manualHint("🎯 附近沒有怪");return null}
 let dist=heroDistTo(m),range=manualRangeFor(m,skill);
 if(dist>range){manualChase=m;moveTarget=null;
  manualHint("🎯 鎖定 "+m.name+"，距離 "+dist.toFixed(1)+" 太遠，正在追近（進 "+range.toFixed(1)+" 內再按）");return null}
 manualChase=null;
 let sdx=m.x-heroPos.x-(m.y-heroPos.y);if(Math.abs(sdx)>.05)heroAnim.dir=sdx>=0?1:-1;
 heroAnim.back=((m.x-heroPos.x)+(m.y-heroPos.y))/2<-.35;
 return m}
function finishManualHit(m){if(m.isBoss){bossCheckHeal(m);if(m.hp<=0)bossResolve(m,true)}
 else if(m.hp>0)monsterCheckHeal(m);
 else if(m.hp<=0){kill(m);monsters=monsters.filter(x=>x!==m);heroTarget=null;manualChase=null;spawn();save()}
 if(typeof render==="function")render()}
function attackNow(){let m=manualGate(null);if(!m)return;startManualCd(MANUAL_ATK_CD);
 heroAnim.atkAt=Date.now();heroAnim.skill="重擊";m.hitAt=Date.now();
 spendMp("重擊");let parts=damagePartsVsMonster(m,"重擊",0.9+Math.random()*.3);applyDamageToMonster(m,parts.total);gainHitExp(m,1);gainLifeSteal(parts.total,m);
 fx.push({kind:"重擊",x:heroPos.x,y:heroPos.y,tx:m.x,ty:m.y,t0:Date.now()});
 addDamageFloats(m,parts);beep(220,.07,"square",.03);
 log("⚔️ 你揮劍攻擊 "+m.name+"，造成 "+Math.round(parts.total)+" 傷害（物理"+Math.round(parts.phys)+"／魔法"+Math.round(parts.mag)+"／屬性"+Math.round(parts.elem)+"）");
 finishManualHit(m)} /* 手動打死當場結算（手動模式沒有自動 tick 幫忙收尾） */
function castSkill(k){if(!S)return;if(!skillEnabled(k)){toast("☐ "+k+" 沒打勾，不能釋放（技能選單勾選）");log("☐ "+k+" 未勾選，不能釋放");return}
 let m=manualGate(k);if(!m)return;startManualCd(MANUAL_SKILL_CD);
 let es=parseElemSkill(k);
 if(k==="能量球"||k==="重矢"||es)heroAnim.castAt=Date.now();else heroAnim.atkAt=Date.now();heroAnim.skill=k;m.hitAt=Date.now();S.skills[k]=(S.skills[k]||0)+1;
 spendMp(k);let parts=damagePartsVsMonster(m,k,0.9+Math.random()*.3);applyDamageToMonster(m,parts.total);gainHitExp(m,1);gainLifeSteal(parts.total,m);
 fx.push({kind:k,x:heroPos.x,y:heroPos.y,tx:m.x,ty:m.y,t0:Date.now(),color:es?ELEM_COLOR[es.elem]:null});
 addDamageFloats(m,parts);beep(es?620+es.tier*220:k==="能量球"?980:k==="重矢"?740:220,.07,"sine",.03);
 log("✨ 你施放【"+k+"】命中 "+m.name+"，造成 "+Math.round(parts.total)+" 傷害（物理"+Math.round(parts.phys)+"／魔法"+Math.round(parts.mag)+"／屬性"+Math.round(parts.elem)+"）");
 finishManualHit(m)} /* 手動打死當場結算 */
/* 技能選單（Zhang 2026-12-23 定案）：重擊/重矢/能量球/盾擊等圖示收進選單，戰鬥界面只留一顆技能鈕，不占空間；選單內勾選（打勾才能釋放）＋手動釋放 */
function skillMenuRows(){let rows=BASE_SKILLS.map(([n,ic,d])=>({name:n,icon:ic,desc:d}));
learnedElemSkills().sort((a,b)=>b.tier-a.tier||(S.elem[b.elem]||0)-(S.elem[a.elem]||0)).forEach(s=>{let t=SKILL_TIERS[s.tier];rows.push({name:s.name,icon:"✨",desc:ELEMS[s.elem]+"系"+t.name+" · 傷害×"+t.mul+" · 物理"+Math.round(t.mix.phys*100)+"%／魔法"+Math.round(t.mix.mag*100)+"%／屬性"+Math.round(t.mix.elem*100)+"%"})});
AWAKEN_NODES.filter(n=>S.lv>=n.lv).forEach(n=>rows.push({name:n.skill,icon:n.icon,desc:n.name+"覺醒大招 · 傷害×"+n.mul+" · 物理"+Math.round(n.mix.phys*100)+"%／魔法"+Math.round(n.mix.mag*100)+"%／屬性"+Math.round(n.mix.elem*100)+"%"}));
return rows}
function renderSkillMenu(){let el=typeof document!=="undefined"&&document.getElementById("skillMenuBody");if(!el||!S)return;
let rows=skillMenuRows(),key=rows.map(r=>r.name+(skillEnabled(r.name)?"1":"0")).join("|");
if(window._skillMenuFor===key)return;window._skillMenuFor=key;
el.innerHTML=rows.map(r=>{let on=skillEnabled(r.name);return `<div style="border:1px solid ${on?"#b45309":"#334155"};border-radius:12px;padding:9px 10px;margin:8px 0;${on?"":"opacity:.72"}"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:22px">${r.icon}</span><div style="flex:1;min-width:0"><b>${r.name}</b><div class="small">${r.desc}</div></div><label style="flex:none"><input type="checkbox" ${on?"checked":""} onchange="setSkillOnFromMenu('${r.name}',this.checked)"> 釋放</label><button class="gold" style="flex:none;${on?"":"filter:grayscale(.85)"}" onclick="castSkillFromMenu('${r.name}')">${on?"✨ 釋放":"🔒 未勾"}</button></div></div>`}).join("")+(rows.some(r=>skillEnabled(r.name))?"":'<div class="small">全部取消勾選：自動戰鬥只剩普通攻擊，勾回任一招即可釋放。</div>')}
function openSkillMenu(){if(!S)return;window._skillMenuFor=null;renderSkillMenu();let el=document.getElementById("skillMenu");if(el){el.classList.remove("hidden");el.style.display="flex"}}
function closeSkillMenu(){let el=document.getElementById("skillMenu");if(el){el.classList.add("hidden");el.style.display="none"}}
function setSkillOnFromMenu(name,on){setSkillOn(name,on);window._skillMenuFor=null;renderSkillMenu()}
function castSkillFromMenu(k){if(!skillEnabled(k)){toast("☐ "+k+" 沒打勾，不能釋放");log("☐ "+k+" 未勾選，不能釋放");return}
if(!monsters.length){toast("🎯 目前沒有目標，先去練功地圖");return}
closeSkillMenu();castSkill(k)}
function usePotion(){if(!S)return;if(potionN<=0){log("🧪 紅水用完了（重新整理補滿，本次上線限定）");return}
 if(S.hp>=S.maxhp){log("🧪 生命已滿，不用喝");return}
 potionN--;let amt=Math.round(S.maxhp*.3),before=S.hp;S.hp=Math.min(S.maxhp,S.hp+amt);
 $("potionN").textContent="×"+potionN;addFloat(heroPos.x,heroPos.y,"+"+Math.round(S.hp-before)+" 紅水","#fda4af");
 beep(660,.09,"sine",.03);log("🧪 喝下紅水，回復 "+Math.round(S.hp-before)+" 生命（剩 "+potionN+" 瓶）")}
function sendChat(){let inp=$("chatInput");if(!inp||!inp.value.trim())return;if(!S){toast("先建立人物再聊天");return}
 let txt=inp.value.trim().slice(0,60);inp.value="";
 setLogFilter("chat"); /* 送出立刻切聊天分頁，自己的發言馬上看得到、不被戰鬥訊息洗掉 */
 log("💬 【世界】"+heroName()+"："+txt);renderLog();
 /* Zhang 定案：使用者打字聊天，影子不跟著重覆或假裝回話；後端斷線只明講未送到世界。 */
 if(typeof cloudSendChat==="function")cloudSendChat(txt).then(ok=>{if(!ok){log("💬 ⚠️ 後端未連線，這句只留在本地，沒有送到世界聊天；影子不會假裝回話");toast("💬 未送到世界：後端未連線")}});
 else{log("💬 ⚠️ 後端未連線，這句只留在本地；影子不會假裝回話");toast("💬 未送到世界：後端未連線")}}
(function(){let joy=null,knob=null,drag=false;
 function init(){joy=$("joystick");knob=$("joyKnob");if(!joy||joy.dataset.ready)return;joy.dataset.ready=1;
  let move=e=>{if(!drag||!S)return;let r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   let dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy),max=r.width/2-28;
   if(d>max){dx*=max/d;dy*=max/d}
   knob.style.transform=`translate(${dx}px,${dy}px)`;
   /* 搖桿給連續方向速度：按住持續走、推越遠越快，updateMovement 每幀推進 */
   joyVec.x=dx/max;joyVec.y=dy/max;joyVec.active=true};
  joy.addEventListener("pointerdown",e=>{drag=true;joy.setPointerCapture(e.pointerId);move(e);e.preventDefault()});
  joy.addEventListener("pointermove",move);
  let end=()=>{drag=false;knob.style.transform="";joyVec.active=false;joyVec.x=0;joyVec.y=0};
  joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end)}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init()})();

/* 鍵盤上下左右/WASD 同搖桿連續移動 */
(function(){let keys={};
 function upd(){keyVec.x=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  keyVec.y=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  let m=Math.hypot(keyVec.x,keyVec.y);if(m>1){keyVec.x/=m;keyVec.y/=m}}
 addEventListener("keydown",e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;
  let k=e.key.length===1?e.key.toLowerCase():e.key;
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(k)){keys[k]=true;upd();e.preventDefault()}});
 addEventListener("keyup",e=>{let k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false;upd()});
addEventListener("blur",()=>{keys={};upd();joyVec.active=false;joyVec.x=0;joyVec.y=0})})(); /* 失焦清掉卡住的搖桿/按鍵，不擋點擊移動 */

/* NPC 對話：點地圖上的商人/村民（render.js 點擊判定呼叫） */
function openNpc(name){let d=$("npcDialog");if(!d)return;let merchant=name.includes("商人"),wl=S?worldline():"重生";
let lines=merchant?["歡迎光臨！外觀、練級道具都在商城，材料行情去影子交易所——系統補貨錨價，我可囤不了貨。","今天世界線是「"+wl+"」，商品跟著世界線走，看準公告再下手。"]:
name.includes("阿婆")?["村莊是諸天中樞，累了就回來休息，血會慢慢回滿。","世界線現在是「"+wl+"」，村民的日子跟著它過。"]:
name.includes("守衛")?["城牆和哨塔守著村莊，小王襲村不會那麼快滅村。","日王記得你一整年，公告的招式牠可不一定照出。"]:
name.includes("小滿")?["我是影子隊友，陪你掛機打怪。屬性疊起來，王防不勝防！","打太快掉落會被狩獵壓制，換同級圖就恢復了。"]:
["諸天萬界，隨機傳送。玩家以為自己是作者，沒想到世界也是作者。","地圖明天可能翻屬性，公告先看，抗性先備。"];
$("npcName").textContent=(merchant?"🏪 ":"💬 ")+name;
$("npcText").textContent=lines[Math.floor(Math.random()*lines.length)];
$("npcBtns").innerHTML=(merchant?`<button class="gold" onclick="closeNpc();showPage('shop')">🛍️ 開商城</button><button onclick="closeNpc();showPage('market')">🏪 影子交易所</button>`:"")+`<button class="alt" onclick="closeNpc()">關閉</button>`;
d.classList.remove("hidden");beep(740,.07,"triangle",.03);log("💬 與"+name+"對話")}
function closeNpc(){let d=$("npcDialog");if(d)d.classList.add("hidden")}
