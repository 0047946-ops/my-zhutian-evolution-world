/* 《我的諸天演化世界》後端 Worker（Cloudflare Workers + D1）
   Worker 名：zhutian-api（https://zhutian-api.0047946.workers.dev）
   D1 綁定：變數名 DB → 資料庫 zhutian-db（設定→綁定→新增綁定→D1）
   貼法：Workers & Pages → zhutian-api → 編輯程式碼 → 全選刪除舊的 Hello World
         → 貼上本檔全部內容 → 部署。第一次呼叫 API 會自動建表，不用手動建。
   功能：排行榜 / 世界聊天 / 雲端存檔 / 世界等級 / 影子快照，全部 JSON + CORS。
   顯示名 name＝創角名字（有稱號帶稱號，最多32字截斷）；改名同步更新排行榜/影子，舊聊天保留舊名。
   安全：個人碼只存 SHA-256 雜湊（pid），排行榜/聊天/影子永遠不回傳個人碼；
         雲存檔以個人碼為鑰匙——個人碼不要給別人。數值有上限夾制，防灌爆排行榜。
   前端連不上本 Worker 時自動退回本地模式，遊戲照常玩。 */

const OPEN_AT = Date.UTC(2026, 11, 21, 16, 0, 0); // 開服 2026-12-22 00:00（台北時間 UTC+8）
const MAX_BODY = 300000;      // 請求上限（雲存檔約數十 KB）
const MAX_SAVE = 250000;      // 單筆雲存檔上限
let tablesReady = false;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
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
  ]);
  tablesReady = true;
}
async function readBody(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error("body_too_large");
  return text ? JSON.parse(text) : {};
}
function validPersonal(p) { return typeof p === "string" && p.length >= 6 && p.length <= 64; }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    if (!env.DB) return json({ ok: false, error: "db_binding_missing", hint: "Worker 設定→綁定→新增綁定→D1，變數名 DB，選 zhutian-db" }, 500);
    try {
      await ensureTables(env.DB);
      const db = env.DB, now = Date.now();

      if (path === "/" || path === "/api/health") {
        return json(Object.assign({ ok: true, service: "zhutian-api", game: "我的諸天演化世界" }, worldInfo(now)));
      }
      if (path === "/api/world" && req.method === "GET") {
        return json(Object.assign({ ok: true }, worldInfo(now)));
      }

      /* ===== 排行榜 ===== */
      if (path === "/api/leaderboard" && req.method === "GET") {
        const limit = clampNum(url.searchParams.get("limit") || 50, 1, 100);
        const { results } = await db.prepare(
          "SELECT name, lv, atk, kills, coins, worldline, updated_at FROM players ORDER BY lv DESC, atk DESC LIMIT ?"
        ).bind(limit).all();
        return json({ ok: true, list: results || [] });
      }
      if (path === "/api/leaderboard" && req.method === "POST") {
        const b = await readBody(req);
        if (!validPersonal(b.personal)) return json({ ok: false, error: "bad_personal" }, 400);
        const pid = await pidOf(b.personal);
        await db.prepare(
          "INSERT INTO players (pid,name,lv,atk,kills,coins,worldline,updated_at) VALUES (?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(pid) DO UPDATE SET name=excluded.name, lv=excluded.lv, atk=excluded.atk, kills=excluded.kills, coins=excluded.coins, worldline=excluded.worldline, updated_at=excluded.updated_at"
        ).bind(pid, cleanText(b.name, 32) || "諸天旅人",
          Math.round(clampNum(b.lv, 1, 100)), clampNum(b.atk, 0, 100000),
          Math.round(clampNum(b.kills, 0, 100000000)), Math.round(clampNum(b.coins, 0, 1000000000)),
          cleanText(b.worldline, 8), now).run();
        return json({ ok: true });
      }

      /* ===== 世界聊天 ===== */
      if (path === "/api/chat" && req.method === "GET") {
        const since = clampNum(url.searchParams.get("since") || 0, 0, 1e12);
        const { results } = await db.prepare(
          "SELECT id, name, text, created_at FROM chat WHERE id > ? ORDER BY id ASC LIMIT 50"
        ).bind(since).all();
        return json({ ok: true, list: results || [] });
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

      return json({ ok: false, error: "not_found", path }, 404);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
  },
};
function safeParse(t) { try { return JSON.parse(t || "{}"); } catch (e) { return {}; } }
