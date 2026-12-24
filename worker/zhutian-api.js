/* 《我的諸天演化世界》後端 Worker（Cloudflare Workers + D1）
   Worker 名：zhutian-api（https://zhutian-api.0047946.workers.dev）
   D1 綁定：變數名 DB → 資料庫 zhutian-db（設定→綁定→新增綁定→D1）
   貼法：Workers & Pages → zhutian-api → 編輯程式碼 → 全選刪除舊的 Hello World
         → 貼上本檔全部內容 → 部署。第一次呼叫 API 會自動建表，不用手動建。
   功能：排行榜 / 榮譽榜 / 世界線榜 / 世界聊天 / 雲端存檔 / 世界等級 / 影子快照 / 玩家世界投稿搜尋遊玩評分與創作收益 / 影子世界王，全部 JSON + CORS。
   顯示名 name＝創角名字（有稱號帶稱號，最多32字截斷）；改名同步更新排行榜/影子，舊聊天保留舊名。
   安全：個人碼只存 SHA-256 雜湊（pid），排行榜/聊天/影子永遠不回傳個人碼；
         雲存檔以個人碼為鑰匙——個人碼不要給別人。數值有上限夾制，防灌爆排行榜。
   前端連不上本 Worker 時自動退回本地模式，遊戲照常玩。 */

const OPEN_AT = Date.UTC(2026, 11, 21, 16, 0, 0); // 開服 2026-12-22 00:00（台北時間 UTC+8）
const MAX_BODY = 300000;      // 請求上限（雲存檔約數十 KB）
const MAX_SAVE = 250000;      // 單筆雲存檔上限
const API_VERSION = "20261224i";
let tablesReady = false;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Admin-Key",
    "Access-Control-Max-Age": "86400",
  };
}
function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, corsHeaders()),
  });
}
function clampNum(v, lo, hi) { v = Number(v); if (!isFinite(v)) v = lo; return Math.min(hi, Math.max(lo, v)); }
function cleanText(v, max) {
  return String(v == null ? "" : v).replace(/[<>&"']/g, "").trim().slice(0, max);
}
async function pidOf(personal) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("zhutian:" + String(personal || "")));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function worldInfo(now) {
  now = now || Date.now();
  const ageDays = Math.max(0, Math.floor((now - OPEN_AT) / 86400000));
  return { worldLevel: Math.min(90, Math.max(30, 30 + ageDays)), ageDays, openAt: "2026-12-22", serverTime: now };
}
async function ensureTables(db) {
  if (tablesReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, name TEXT, lv INTEGER, atk REAL, kills INTEGER, coins INTEGER, worldline TEXT, updated_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, name TEXT, text TEXT, created_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS saves (pid TEXT PRIMARY KEY, data TEXT, sig TEXT, lv INTEGER, updated_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS shadows (pid TEXT PRIMARY KEY, name TEXT, lv INTEGER, atk REAL, def REAL, worldline TEXT, equip TEXT, elem TEXT, updated_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, title TEXT, detail TEXT, exp_mul REAL, created_at INTEGER, expires_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS anomalies (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, name TEXT, kind TEXT, detail TEXT, created_at INTEGER, resolved INTEGER DEFAULT 0)"),
    db.prepare("CREATE TABLE IF NOT EXISTS worlds (id INTEGER PRIMARY KEY AUTOINCREMENT, owner_pid TEXT, owner_name TEXT, name TEXT, story TEXT, theme TEXT, tendency TEXT, npc TEXT, monster_name TEXT, quest TEXT, specialty TEXT, grid TEXT, cert_score INTEGER, reward_cap INTEGER, plays INTEGER DEFAULT 0, revenue INTEGER DEFAULT 0, rating_total INTEGER DEFAULT 0, rating_count INTEGER DEFAULT 0, status TEXT DEFAULT 'approved', version INTEGER DEFAULT 1, created_at INTEGER, updated_at INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS world_plays (pid TEXT, world_id INTEGER, day TEXT, created_at INTEGER, PRIMARY KEY(pid,world_id,day))"),
    db.prepare("CREATE TABLE IF NOT EXISTS world_ratings (pid TEXT, world_id INTEGER, day TEXT, rating INTEGER, created_at INTEGER, PRIMARY KEY(pid,world_id,day))"),
    db.prepare("CREATE TABLE IF NOT EXISTS worldboss_hits (day TEXT, pid TEXT, name TEXT, damage INTEGER, created_at INTEGER, PRIMARY KEY(day,pid))"),
  ]);
  for (const col of ["flagged INTEGER DEFAULT 0","honor INTEGER DEFAULT 0","arena_wins INTEGER DEFAULT 0","boss_wins INTEGER DEFAULT 0","chronicle_count INTEGER DEFAULT 0"]) {
    try { await db.prepare("ALTER TABLE players ADD COLUMN " + col).run(); } catch (e) { /* 已有欄位 */ }
  }
  tablesReady = true;
}
async function readBody(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error("body_too_large");
  return text ? JSON.parse(text) : {};
}
function validPersonal(p) { return typeof p === "string" && p.length >= 6 && p.length <= 64; }

/* ===== 智慧伺服器（R-Core 管理員版，Zhang 2026-12-23 有 C 雲後拍板）=====
   監控排行榜異常（跳級/攻擊暴衝/擊殺速率異常→記錄+標記，標記者不上排行榜但能玩）、
   每日世界事件（依玩家世界線分佈與日期種子生成，經驗倍率小幅浮動）、
   自我修復（清舊聊天/過期事件/陳舊影子，每小時自動跑一次，cron 觸發也可）、
   管理員 API（X-Admin-Key 對 env.ADMIN_KEY，Zhang 在 Cloudflare 設定→變數新增密鑰 ADMIN_KEY）。 */
function taipeiDay(now) { return new Date(now + 8 * 3600000).toISOString().slice(0, 10); }
function seedOf(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
const EVENT_POOL = [
  { kind: "harvest", title: "🌾 豐收慶典", detail: "村民辦豐收慶典，今日揮刀經驗 +10%", exp_mul: 1.10 },
  { kind: "invasion", title: "⚔️ 怪物入侵", detail: "怪物族群躁動入侵，今日揮刀經驗 +15%，王也更兇", exp_mul: 1.15 },
  { kind: "caravan", title: "🐫 商隊到訪", detail: "影子商隊到訪諸天中樞，今日揮刀經驗 +5%", exp_mul: 1.05 },
  { kind: "plague", title: "🤒 瘟疫陰影", detail: "村莊染上瘟疫陰影，今日揮刀經驗 -5%，村民表情凝重", exp_mul: 0.95 },
  { kind: "rift", title: "🌌 裂隙波動", detail: "裂隙波動，屬性怪遷入，今日揮刀經驗 +12%", exp_mul: 1.12 },
  { kind: "calm", title: "🍃 風平浪靜", detail: "世界平穩演化，今日無特殊加成", exp_mul: 1.0 },
];
async function metaGet(db, k) { const r = await db.prepare("SELECT v FROM meta WHERE k=?").bind(k).first(); return r ? r.v : null; }
async function metaSet(db, k, v) { await db.prepare("INSERT INTO meta (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, String(v)).run(); }
async function activeEvent(db, now) {
  return await db.prepare("SELECT id,kind,title,detail,exp_mul,created_at,expires_at FROM events WHERE expires_at>? ORDER BY id DESC LIMIT 1").bind(now).first();
}
async function ensureDailyEvent(db, now) {
  const day = taipeiDay(now);
  if (await metaGet(db, "last_event_day") === day) return await activeEvent(db, now);
  const dist = await db.prepare("SELECT worldline, COUNT(*) c FROM players GROUP BY worldline ORDER BY c DESC").all();
  const top = dist.results && dist.results[0] ? dist.results[0].worldline : "";
  let ev;
  if (top === "裂隙" || top === "災厄") ev = EVENT_POOL[1];
  else if (top === "光") ev = EVENT_POOL[0];
  else ev = EVENT_POOL[seedOf(day) % EVENT_POOL.length];
  const expires = now + 86400000;
  await db.prepare("INSERT INTO events (kind,title,detail,exp_mul,created_at,expires_at) VALUES (?,?,?,?,?,?)")
    .bind(ev.kind, ev.title, ev.detail, ev.exp_mul, now, expires).run();
  await metaSet(db, "last_event_day", day);
  return await activeEvent(db, now);
}
async function selfRepair(db, now, force) {
  const last = Number(await metaGet(db, "last_repair") || 0);
  if (!force && now - last < 3600000) return { skipped: true, last_repair: last };
  const report = { at: now };
  const run = async (key, sql, binds) => { try { const r = await db.prepare(sql).bind(...(binds || [])).run(); report[key] = (r.meta && r.meta.changes) || 0; } catch (e) { report[key] = "err"; } };
  await run("chat_trimmed", "DELETE FROM chat WHERE id NOT IN (SELECT id FROM chat ORDER BY id DESC LIMIT 2000)");
  await run("events_expired", "DELETE FROM events WHERE expires_at<?", [now - 86400000]);
  await run("anomalies_old", "DELETE FROM anomalies WHERE resolved=1 AND created_at<?", [now - 30 * 86400000]);
  await run("shadows_stale", "DELETE FROM shadows WHERE updated_at<?", [now - 90 * 86400000]);
  await run("players_invalid", "DELETE FROM players WHERE lv IS NULL OR lv<1 OR lv>100");
  await metaSet(db, "last_repair", now);
  await metaSet(db, "last_repair_report", JSON.stringify(report));
  return report;
}
async function recordAnomaly(db, pid, name, kind, detail, now) {
  await db.prepare("INSERT INTO anomalies (pid,name,kind,detail,created_at) VALUES (?,?,?,?,?)")
    .bind(pid, name, kind, detail, now).run();
}
function adminAuthed(req, env) {
  if (!env.ADMIN_KEY) return "not_set";
  return req.headers.get("x-admin-key") === env.ADMIN_KEY ? true : false;
}
async function serverStats(db, now) {
  const agg = await db.prepare("SELECT COUNT(*) players, COALESCE(AVG(lv),0) avg_lv, COALESCE(MAX(lv),0) max_lv FROM players").first();
  const dist = await db.prepare("SELECT worldline, COUNT(*) c FROM players GROUP BY worldline").all();
  const an = await db.prepare("SELECT COUNT(*) c FROM anomalies WHERE resolved=0").first();
  const flagged = await db.prepare("SELECT COUNT(*) c FROM players WHERE COALESCE(flagged,0)=1").first();
  return {
    players: agg.players, avg_lv: Math.round(agg.avg_lv * 10) / 10, max_lv: agg.max_lv,
    worldlines: Object.fromEntries((dist.results || []).map(r => [r.worldline || "未知", r.c])),
    anomalies_unresolved: an.c, flagged_players: flagged.c,
    last_repair: Number(await metaGet(db, "last_repair") || 0) || null,
  };
}

const WORLD_TENDENCIES = ["fire","ice","thunder","poison","wind","water","earth","metal","wood","light","sun","moon","dark","abyss","black","chaos"];
function publicWorld(r) { return Object.assign({}, r, { grid: safeParse(r.grid) }); }
async function ensureWorldBoss(db, now) {
  const day = taipeiDay(now);
  let raw = await metaGet(db, "worldboss");
  let boss = null; try { boss = raw ? JSON.parse(raw) : null; } catch (e) {}
  if (!boss || boss.day !== day) {
    const stats = await serverStats(db, now);
    const max = Math.round(8000 + (stats.players || 1) * 3500 + (stats.avg_lv || 1) * 220);
    boss = { day, hp: max, max_hp: max, defeated: 0, contributors: 0 };
    await metaSet(db, "worldboss", JSON.stringify(boss));
  }
  const c = await db.prepare("SELECT COUNT(*) c, COALESCE(SUM(damage),0) damage FROM worldboss_hits WHERE day=?").bind(day).first();
  boss.contributors = c ? c.c : 0; boss.total_damage = c ? c.damage : 0;
  return boss;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    if (!env.DB) return json({ ok: false, error: "db_binding_missing", hint: "Worker 設定→綁定→新增綁定→D1，變數名 DB，選 zhutian-db" }, 500);
    try {
      await ensureTables(env.DB);
      const db = env.DB, now = Date.now();
      await ensureDailyEvent(db, now);      /* 智慧伺服器：每日世界事件自動生成 */
      await selfRepair(db, now, false);     /* 自我修復：每小時自動跑一次 */

      if (path === "/" || path === "/api/health") {
        return json(Object.assign({ ok: true, service: "zhutian-api", game: "我的諸天演化世界", version: API_VERSION }, worldInfo(now)));
      }
      if (path === "/api/version" && req.method === "GET") return json({ ok: true, version: API_VERSION });
      if (path === "/api/world" && req.method === "GET") {
        return json(Object.assign({ ok: true }, worldInfo(now)));
      }

      /* ===== 排行榜 ===== */
      if (path === "/api/leaderboard" && req.method === "GET") {
        const limit = clampNum(url.searchParams.get("limit") || 50, 1, 100);
        const { results } = await db.prepare(
          "SELECT name, lv, atk, kills, coins, worldline, COALESCE(honor,0) honor, COALESCE(arena_wins,0) arena_wins, COALESCE(boss_wins,0) boss_wins, updated_at FROM players WHERE COALESCE(flagged,0)=0 ORDER BY lv DESC, atk DESC LIMIT ?"
        ).bind(limit).all();
        return json({ ok: true, list: results || [] });
      }
      if (path === "/api/leaderboard" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const pid = await pidOf(b.personal);
        /* 智慧伺服器異常監控：攻擊上限依等級夾制、跳級/暴衝記錄並標記（不上榜、能玩，管理員可解除） */
        let lvIn = Math.round(clampNum(b.lv, 1, 100));
        let atkCap = 300 + lvIn * 45, atkIn = clampNum(b.atk, 0, 100000), killsIn = Math.round(clampNum(b.kills, 0, 100000000));
        let nameIn = cleanText(b.name, 32) || "諸天旅人", flag = 0;
        const prev = await db.prepare("SELECT lv,atk,kills,updated_at,flagged FROM players WHERE pid=?").bind(pid).first();
        if (atkIn > atkCap) { await recordAnomaly(db, pid, nameIn, "atk_over_cap", "Lv" + lvIn + " 攻擊 " + Math.round(atkIn) + " 超過合理上限 " + atkCap + "，已夾制", now); atkIn = atkCap; }
        if (prev) {
          const hrs = Math.max((now - prev.updated_at) / 3600000, 0.01);
          if (lvIn - prev.lv > 8 && hrs < 1) { await recordAnomaly(db, pid, nameIn, "lv_jump", prev.lv + "→" + lvIn + " 級/" + hrs.toFixed(2) + "小時", now); flag = 1; }
          if (killsIn - prev.kills > 5000 && (killsIn - prev.kills) / hrs > 30000) { await recordAnomaly(db, pid, nameIn, "kills_rate", "擊殺 +" + (killsIn - prev.kills) + "/" + hrs.toFixed(2) + "小時", now); flag = 1; }
          if (atkIn > prev.atk * 4 + 300 && hrs < 1) { await recordAnomaly(db, pid, nameIn, "atk_jump", Math.round(prev.atk) + "→" + Math.round(atkIn), now); flag = 1; }
          if (prev.flagged) flag = 1; /* 已標記維持到管理員解除 */
        }
        await db.prepare(
          "INSERT INTO players (pid,name,lv,atk,kills,coins,worldline,updated_at,flagged,honor,arena_wins,boss_wins,chronicle_count) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(pid) DO UPDATE SET name=excluded.name, lv=excluded.lv, atk=excluded.atk, kills=excluded.kills, coins=excluded.coins, worldline=excluded.worldline, updated_at=excluded.updated_at, flagged=excluded.flagged, honor=excluded.honor, arena_wins=excluded.arena_wins, boss_wins=excluded.boss_wins, chronicle_count=excluded.chronicle_count"
        ).bind(pid, nameIn, lvIn, atkIn, killsIn,
          Math.round(clampNum(b.coins, 0, 1000000000)),
          cleanText(b.worldline, 8), now, flag,
          Math.round(clampNum(b.honor, 0, 1000000)), Math.round(clampNum(b.arenaWins, 0, 100000)),
          Math.round(clampNum(b.bossWins, 0, 100000)), Math.round(clampNum(b.chronicleCount, 0, 100000))).run();
        return json({ ok: true, flagged: !!flag });
      }

      /* ===== 世界聊天 ===== */
      if (path === "/api/chat" && req.method === "GET") {
        const since = clampNum(url.searchParams.get("since") || 0, 0, 1e12);
        /* since=0（剛進遊戲）回最新 50 句，不要回最舊 50 句害新訊息要輪詢好幾輪才出現 */
        const { results } = since > 0
          ? await db.prepare("SELECT id, name, text, created_at FROM chat WHERE id > ? ORDER BY id ASC LIMIT 50").bind(since).all()
          : await db.prepare("SELECT id, name, text, created_at FROM chat ORDER BY id DESC LIMIT 50").all();
        const list = results || [];
        if (since <= 0) list.reverse();
        return json({ ok: true, list });
      }
      if (path === "/api/chat" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const text = cleanText(b.text, 60);
        if (!text) return json({ ok: false, error: "empty_text" }, 400);
        const pid = await pidOf(b.personal);
        const last = await db.prepare("SELECT created_at FROM chat WHERE pid=? ORDER BY id DESC LIMIT 1").bind(pid).first();
        if (last && now - last.created_at < 3000) return json({ ok: false, error: "too_fast", hint: "聊天冷卻 3 秒" }, 429);
        const r = await db.prepare("INSERT INTO chat (pid,name,text,created_at) VALUES (?,?,?,?)")
          .bind(pid, cleanText(b.name, 32) || "諸天旅人", text, now).run();
        return json({ ok: true, id: r.meta && r.meta.last_row_id });
      }

      /* ===== 雲端存檔（個人碼為鑰匙，只存雜湊） ===== */
      if (path === "/api/save" && req.method === "GET") {
        const personal = url.searchParams.get("personal") || "";
        if (!validPersonal(personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const row = await db.prepare("SELECT data, sig, lv, updated_at FROM saves WHERE pid=?")
          .bind(await pidOf(personal)).first();
        if (!row) return json({ ok: false, error: "not_found" }, 404);
        return json({ ok: true, data: JSON.parse(row.data), sig: row.sig, lv: row.lv, updated_at: row.updated_at });
      }
      if (path === "/api/save" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal) || !b.data || typeof b.data !== "object") return json({ ok: false, error: "bad_save" }, 400);
        if (b.data.personal !== b.personal) return json({ ok: false, error: "personal_mismatch" }, 400);
        const dataText = JSON.stringify(b.data);
        if (dataText.length > MAX_SAVE) return json({ ok: false, error: "save_too_large" }, 413);
        await db.prepare(
          "INSERT INTO saves (pid,data,sig,lv,updated_at) VALUES (?,?,?,?,?) " +
          "ON CONFLICT(pid) DO UPDATE SET data=excluded.data, sig=excluded.sig, lv=excluded.lv, updated_at=excluded.updated_at"
        ).bind(await pidOf(b.personal), dataText, cleanText(b.sig, 64),
          Math.round(clampNum(b.data.lv, 1, 100)), now).run();
        return json({ ok: true, updated_at: now });
      }

      /* ===== 影子快照（其他玩家的影子商人/隊友素材） ===== */
      if (path === "/api/shadow" && req.method === "GET") {
        const limit = clampNum(url.searchParams.get("limit") || 50, 1, 100);
        const { results } = await db.prepare(
          "SELECT name, lv, atk, def, worldline, equip, elem, updated_at FROM shadows ORDER BY updated_at DESC LIMIT ?"
        ).bind(limit).all();
        return json({ ok: true, list: (results || []).map(r => Object.assign({}, r, {
          equip: safeParse(r.equip), elem: safeParse(r.elem),
        })) });
      }
      if (path === "/api/shadow" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        await db.prepare(
          "INSERT INTO shadows (pid,name,lv,atk,def,worldline,equip,elem,updated_at) VALUES (?,?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(pid) DO UPDATE SET name=excluded.name, lv=excluded.lv, atk=excluded.atk, def=excluded.def, worldline=excluded.worldline, equip=excluded.equip, elem=excluded.elem, updated_at=excluded.updated_at"
        ).bind(await pidOf(b.personal), cleanText(b.name, 32) || "影子旅人",
          Math.round(clampNum(b.lv, 1, 100)), clampNum(b.atk, 0, 100000), clampNum(b.def, 0, 100000),
          cleanText(b.worldline, 8),
          JSON.stringify(b.equip && typeof b.equip === "object" ? b.equip : {}).slice(0, 2000),
          JSON.stringify(b.elem && typeof b.elem === "object" ? b.elem : {}).slice(0, 4000),
          now).run();
        return json({ ok: true });
      }


      /* ===== 中央三榜：排行榜 / 榮譽榜 / 世界線榜 ===== */
      if (path === "/api/boards" && req.method === "GET") {
        const lb = await db.prepare("SELECT name,lv,atk,kills,worldline,COALESCE(honor,0) honor FROM players WHERE COALESCE(flagged,0)=0 ORDER BY lv DESC,atk DESC LIMIT 20").all();
        const honor = await db.prepare("SELECT name,lv,worldline,COALESCE(honor,0) honor,COALESCE(arena_wins,0) arena_wins,COALESCE(boss_wins,0) boss_wins FROM players WHERE COALESCE(flagged,0)=0 ORDER BY honor DESC,lv DESC LIMIT 20").all();
        const wl = await db.prepare("SELECT COALESCE(NULLIF(worldline,''),'未知') worldline, COUNT(*) players, COALESCE(MAX(lv),0) max_lv, COALESCE(SUM(honor),0) honor FROM players WHERE COALESCE(flagged,0)=0 GROUP BY worldline ORDER BY players DESC,honor DESC").all();
        return json({ ok: true, leaderboard: lb.results || [], honor: honor.results || [], worldlines: wl.results || [] });
      }

      /* ===== 玩家創作世界：投稿 / 搜尋 / 精選 / 遊玩 / 評分 / 創作收益 ===== */
      if (path === "/api/worlds" && req.method === "GET") {
        const limit = clampNum(url.searchParams.get("limit") || 30, 1, 60);
        const q = cleanText(url.searchParams.get("q") || "", 40);
        const like = "%" + q + "%";
        const rows = q
          ? await db.prepare("SELECT id,owner_name,name,story,theme,tendency,npc,monster_name,quest,specialty,grid,cert_score,reward_cap,plays,rating_total,rating_count,version,created_at,updated_at FROM worlds WHERE status='approved' AND (name LIKE ? OR owner_name LIKE ? OR theme LIKE ?) ORDER BY plays DESC,rating_total DESC,updated_at DESC LIMIT ?").bind(like, like, like, limit).all()
          : await db.prepare("SELECT id,owner_name,name,story,theme,tendency,npc,monster_name,quest,specialty,grid,cert_score,reward_cap,plays,rating_total,rating_count,version,created_at,updated_at FROM worlds WHERE status='approved' ORDER BY plays DESC,rating_total DESC,updated_at DESC LIMIT ?").bind(limit).all();
        const featured = await db.prepare("SELECT id,owner_name,name,story,theme,tendency,npc,monster_name,quest,specialty,grid,cert_score,reward_cap,plays,rating_total,rating_count,version,created_at,updated_at FROM worlds WHERE status='approved' ORDER BY (rating_total*2+plays) DESC,updated_at DESC LIMIT 3").all();
        return json({ ok: true, list: (rows.results || []).map(publicWorld), featured: (featured.results || []).map(publicWorld) });
      }
      if (path === "/api/worlds" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal) || !b.world || typeof b.world !== "object") return json({ ok: false, error: "bad_world" }, 400);
        const w = b.world, grid = Array.isArray(w.grid) ? w.grid.slice(0, 36).map(x => Math.round(clampNum(x, 0, 5))) : [];
        const monsterCells = grid.filter(x => x === 3).length;
        const rewardMul = clampNum(w.rewardMul == null ? 1 : w.rewardMul, 0, 99);
        const certScore = Math.max(0, 100 - Math.max(0, monsterCells - 10) * 6 - Math.max(0, rewardMul - 1) * 25 - (grid.includes(2) ? 0 : 40));
        if (rewardMul > 2 || monsterCells > 14 || !grid.includes(2) || certScore < 50) return json({ ok: false, error: "certification_failed", cert_score: certScore }, 400);
        const pid = await pidOf(b.personal);
        const name = cleanText(w.name, 30) || "未命名世界";
        let specialty = cleanText(w.specialty, 30) || "諸天特產·玩家世界";
        if (!specialty.startsWith("諸天特產·")) specialty = "諸天特產·" + specialty.replace(/^諸天特產/, "");
        const tendency = WORLD_TENDENCIES.includes(w.tendency) ? w.tendency : "fire";
        const rewardCap = Math.round(120 + monsterCells * 15);
        const existing = await db.prepare("SELECT id,version FROM worlds WHERE owner_pid=? AND name=?").bind(pid, name).first();
        const vals = [cleanText(b.ownerName, 32) || "影子作者", name, cleanText(w.story, 500), cleanText(w.theme, 30), tendency,
          cleanText(w.npc, 30) || "世界居民", cleanText(w.monsterName, 30) || "演化怪物", cleanText(w.quest, 120) || "探索這個世界",
          specialty.slice(0, 30), JSON.stringify(grid), Math.round(certScore), rewardCap, now];
        if (existing) {
          await db.prepare("UPDATE worlds SET owner_name=?,story=?,theme=?,tendency=?,npc=?,monster_name=?,quest=?,specialty=?,grid=?,cert_score=?,reward_cap=?,status='approved',version=version+1,updated_at=? WHERE id=? AND owner_pid=?")
            .bind(vals[0], vals[2], vals[3], vals[4], vals[5], vals[6], vals[7], vals[8], vals[9], vals[10], vals[11], now, existing.id, pid).run();
          return json({ ok: true, id: existing.id, version: (existing.version || 1) + 1, cert_score: Math.round(certScore), reward_cap: rewardCap });
        }
        const r = await db.prepare("INSERT INTO worlds (owner_pid,owner_name,name,story,theme,tendency,npc,monster_name,quest,specialty,grid,cert_score,reward_cap,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
          .bind(pid, vals[0], vals[1], vals[2], vals[3], vals[4], vals[5], vals[6], vals[7], vals[8], vals[9], vals[10], vals[11], now, now).run();
        return json({ ok: true, id: r.meta && r.meta.last_row_id, version: 1, cert_score: Math.round(certScore), reward_cap: rewardCap });
      }
      if (path === "/api/worlds/play" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const id = Math.round(clampNum(b.id, 1, 1e12));
        const world = await db.prepare("SELECT id,owner_pid,name FROM worlds WHERE id=? AND status='approved'").bind(id).first();
        if (!world) return json({ ok: false, error: "world_not_found" }, 404);
        const pid = await pidOf(b.personal), day = taipeiDay(now);
        let counted = false;
        if (pid !== world.owner_pid) {
          const ins = await db.prepare("INSERT OR IGNORE INTO world_plays (pid,world_id,day,created_at) VALUES (?,?,?,?)").bind(pid, id, day, now).run();
          counted = !!((ins.meta && ins.meta.changes) || 0);
          if (counted) await db.prepare("UPDATE worlds SET plays=plays+1,revenue=revenue+25,updated_at=? WHERE id=?").bind(now, id).run();
        }
        return json({ ok: true, counted, own_world: pid === world.owner_pid });
      }
      if (path === "/api/worlds/rate" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const id = Math.round(clampNum(b.id, 1, 1e12)), rating = Math.round(clampNum(b.rating, 1, 5));
        const world = await db.prepare("SELECT id,owner_pid FROM worlds WHERE id=? AND status='approved'").bind(id).first();
        if (!world) return json({ ok: false, error: "world_not_found" }, 404);
        const pid = await pidOf(b.personal);
        if (pid === world.owner_pid) return json({ ok: false, error: "cannot_rate_own_world" }, 400);
        const ins = await db.prepare("INSERT OR IGNORE INTO world_ratings (pid,world_id,day,rating,created_at) VALUES (?,?,?,?,?)").bind(pid, id, taipeiDay(now), rating, now).run();
        if (!((ins.meta && ins.meta.changes) || 0)) return json({ ok: false, error: "already_rated_today" }, 409);
        await db.prepare("UPDATE worlds SET rating_total=rating_total+?,rating_count=rating_count+1,updated_at=? WHERE id=?").bind(rating, now, id).run();
        return json({ ok: true });
      }
      if (path === "/api/creator/claim" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const pid = await pidOf(b.personal);
        const row = await db.prepare("SELECT COALESCE(SUM(revenue),0) amount, COUNT(*) worlds FROM worlds WHERE owner_pid=?").bind(pid).first();
        const amount = Math.round(clampNum(row && row.amount, 0, 1000000));
        if (amount > 0) await db.prepare("UPDATE worlds SET revenue=0,updated_at=? WHERE owner_pid=?").bind(now, pid).run();
        return json({ ok: true, amount, worlds: row ? row.worlds : 0 });
      }

      /* ===== 影子世界王：C 雲共用血條，每人每日貢獻一次 ===== */
      if (path === "/api/worldboss" && req.method === "GET") {
        return json({ ok: true, boss: await ensureWorldBoss(db, now) });
      }
      if (path === "/api/worldboss/attack" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const pid = await pidOf(b.personal), boss = await ensureWorldBoss(db, now);
        const damage = Math.round(clampNum(b.damage, 1, 200000));
        const ins = await db.prepare("INSERT OR IGNORE INTO worldboss_hits (day,pid,name,damage,created_at) VALUES (?,?,?,?,?)")
          .bind(boss.day, pid, cleanText(b.name, 32) || "諸天旅人", damage, now).run();
        if (!((ins.meta && ins.meta.changes) || 0)) return json({ ok: false, error: "already_attacked_today", boss }, 409);
        boss.hp = Math.max(0, boss.hp - damage);
        const defeated = boss.hp <= 0 && !boss.defeated;
        if (boss.hp <= 0) boss.defeated = 1;
        await metaSet(db, "worldboss", JSON.stringify({ day: boss.day, hp: boss.hp, max_hp: boss.max_hp, defeated: boss.defeated }));
        return json({ ok: true, damage, defeated, boss: await ensureWorldBoss(db, now) });
      }

      /* ===== 智慧伺服器：公開狀態 / 世界事件 ===== */
      if (path === "/api/server" && req.method === "GET") {
        return json(Object.assign({ ok: true, service: "zhutian-api", smart: true }, worldInfo(now),
          await serverStats(db, now), { event: await activeEvent(db, now) }));
      }
      if (path === "/api/events" && req.method === "GET") {
        return json({ ok: true, event: await activeEvent(db, now) });
      }
      /* ===== 管理員 API（X-Admin-Key；未設 ADMIN_KEY 回提示，不開放） ===== */
      if (path.startsWith("/api/admin/")) {
        const auth = adminAuthed(req, env);
        if (auth === "not_set") return json({ ok: false, error: "admin_key_not_set", hint: "Cloudflare → zhutian-api → 設定 → 變數和密鑰 → 新增密鑰 ADMIN_KEY（自己取一組，不要貼聊天）" }, 503);
        if (!auth) return json({ ok: false, error: "admin_unauthorized" }, 401);
        if (path === "/api/admin/status" && req.method === "GET") {
          const an = await db.prepare("SELECT id,name,kind,detail,created_at FROM anomalies WHERE resolved=0 ORDER BY id DESC LIMIT 50").all();
          const fl = await db.prepare("SELECT name,lv,atk,kills,worldline,updated_at FROM players WHERE COALESCE(flagged,0)=1").all();
          return json(Object.assign({ ok: true }, await serverStats(db, now),
            { event: await activeEvent(db, now), anomalies: an.results || [], flagged: fl.results || [],
              last_repair_report: JSON.parse(await metaGet(db, "last_repair_report") || "null") }));
        }
        if (path === "/api/admin/action" && req.method === "POST") {
          const b = await readBody(req);
          if (b.action === "repair_now") return json({ ok: true, repair: await selfRepair(db, now, true) });
          if (b.action === "announce") {
            const title = cleanText(b.title, 40) || "📣 世界公告", detail = cleanText(b.detail, 120);
            const expMul = clampNum(b.exp_mul == null ? 1 : b.exp_mul, 0.5, 2);
            await db.prepare("INSERT INTO events (kind,title,detail,exp_mul,created_at,expires_at) VALUES (?,?,?,?,?,?)")
              .bind("announce", title, detail, expMul, now, now + clampNum(b.hours || 24, 1, 168) * 3600000).run();
            return json({ ok: true, event: await activeEvent(db, now) });
          }
          if (b.action === "unflag" || b.action === "flag") {
            const nm = cleanText(b.name, 32);
            const r = await db.prepare("UPDATE players SET flagged=? WHERE name=?").bind(b.action === "flag" ? 1 : 0, nm).run();
            if (b.action === "unflag") await db.prepare("UPDATE anomalies SET resolved=1 WHERE name=?").bind(nm).run();
            return json({ ok: true, changed: (r.meta && r.meta.changes) || 0 });
          }
          if (b.action === "world_status") {
            const id = Math.round(clampNum(b.id, 1, 1e12));
            const status = ["approved", "hidden", "rejected"].includes(b.status) ? b.status : "hidden";
            const r = await db.prepare("UPDATE worlds SET status=?,updated_at=? WHERE id=?").bind(status, now, id).run();
            return json({ ok: true, changed: (r.meta && r.meta.changes) || 0, status });
          }
          if (b.action === "clear_chat") {
            const r = await db.prepare("DELETE FROM chat").run();
            return json({ ok: true, changed: (r.meta && r.meta.changes) || 0 });
          }
          return json({ ok: false, error: "unknown_action", actions: ["repair_now", "announce", "unflag", "flag", "clear_chat", "world_status"] }, 400);
        }
        return json({ ok: false, error: "not_found", path }, 404);
      }

      return json({ ok: false, error: "not_found", path }, 404);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
  },
  /* Cron 觸發（Cloudflare 設定→觸發事件→Cron，例 0 * * * * 每小時）：生成事件＋自我修復。
     沒設 cron 也沒關係，fetch 時會自動節流執行同樣工作。 */
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    await ensureTables(env.DB);
    const now = Date.now();
    await ensureDailyEvent(env.DB, now);
    await selfRepair(env.DB, now, true);
  },
};
function safeParse(t) { try { return JSON.parse(t || "{}"); } catch (e) { return {}; } }
