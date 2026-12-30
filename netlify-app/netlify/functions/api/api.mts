import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { CATS, QM } from "./qmeta.mjs";

// ---------- settings ----------
const TOTAL = 20, PASS = 17;
const PRIZE: [number, number][] = [[20, 200], [19, 150], [18, 100], [17, 50]];
const TOKEN_DAYS = 60;

const store = (name: string) => getStore({ name, consistency: "strong" });
const users = () => store("users");   // key: email -> user
const progs = () => store("prog");    // key: user id -> {miss, seen}
const days = () => store("days");     // key: date/userId -> day record
const meta = () => store("meta");     // key: "rank" -> {r: [...]}, "paid" -> {...}

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const bad = (msg: string, status = 400) => json({ error: msg }, status);

// ---------- helpers ----------
const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => Buffer.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).toString("base64url");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const prizeOf = (s: number, critOk: boolean) => { if (!critOk) return 0; for (const [n, p] of PRIZE) if (s >= n) return p; return 0; };
const h32 = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const shuf = <T,>(arr: T[], r: () => number) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const normEmail = (e: unknown) => String(e || "").trim().toLowerCase();
const normName = (n: unknown) => String(n || "").trim().replace(/\s+/g, " ");
const normMob = (v: unknown) => { const d = String(v || "").replace(/[\s().-]/g, ""); const m = d.match(/^(?:\+?63|0)?(9\d{9})$/); return m ? "0" + m[1] : ""; };

// signing key: SESSION_SECRET env var if set, otherwise a random key created once and kept in the private meta store
let KEY: CryptoKey | null = null;
async function secretKey() {
  if (KEY) return KEY;
  let s = Netlify.env.get("SESSION_SECRET") || "";
  if (s.length < 32) {
    s = (await meta().get("secret")) || "";
    if (!s) { await meta().set("secret", b64(crypto.getRandomValues(new Uint8Array(48))), { onlyIfNew: true }); s = (await meta().get("secret")) || ""; }
  }
  if (s.length < 32) throw new Error("no signing secret");
  KEY = await crypto.subtle.importKey("raw", enc.encode(s), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return KEY;
}
async function makeToken(id: string) {
  const body = id + "." + (Date.now() + TOKEN_DAYS * 864e5);
  const sig = await crypto.subtle.sign("HMAC", await secretKey(), enc.encode(body));
  return body + "." + b64(sig);
}
async function readToken(tok: string) {
  const p = tok.split(".");
  if (p.length !== 3 || +p[1] < Date.now()) return null;
  const ok = await crypto.subtle.verify("HMAC", await secretKey(), Buffer.from(p[2], "base64url"), enc.encode(p[0] + "." + p[1]));
  return ok ? p[0] : null;
}
async function hashPw(pw: string, salt?: string) {
  const s = salt || b64(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(s), iterations: 120000 }, key, 256);
  return { salt: s, hash: b64(bits) };
}
// admins: ADMIN_EMAILS env var, plus the list in the meta store (the first account to sign up is added to it)
let ADMINS: string[] | null = null;
async function loadAdmins() { if (!ADMINS || !ADMINS.length) ADMINS = ((await meta().get("admins", { type: "json" })) as string[] | null) || []; return ADMINS; }
const envAdmins = () => (Netlify.env.get("ADMIN_EMAILS") || "").split(",").map(normEmail).filter(Boolean);
const isAdmin = (email: string) => envAdmins().includes(email) || (ADMINS || []).includes(email);
const pub = (u: any) => ({ id: u.id, n: u.n, email: u.email, admin: isAdmin(u.email) });

// user index: id -> email, kept in the users store under "id:<id>"
async function userById(id: string) {
  const email = await users().get("id:" + id);
  if (!email) return null;
  return users().get(email, { type: "json" }) as Promise<any>;
}
async function auth(req: Request) {
  const h = req.headers.get("authorization") || "";
  const id = h.startsWith("Bearer ") ? await readToken(h.slice(7)) : null;
  return id ? userById(id) : null;
}

// ---------- quiz ----------
function pick(d: string, uid: string, P: any) {
  const r = rng(h32(d + "|" + uid)), ids: string[] = [];
  for (const [c, n] of CATS as [string, number][]) {
    const pool = Object.keys(QM).filter(q => (QM as any)[q].cat === c).map(q => ({ q, k: (P.miss[q] > 0 ? 0 : (P.seen[q] ? 2 : 1)), m: P.miss[q] || 0, s: P.seen[q] || "", t: r() }));
    pool.sort((a, b) => a.k - b.k || b.m - a.m || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0) || a.t - b.t);
    shuf(pool.slice(0, n).map(x => x.q), r).forEach(x => ids.push(x));
  }
  return ids;
}
async function getDay(u: any) {
  const d = today(), key = d + "/" + u.id;
  let day = await days().get(key, { type: "json" }) as any;
  if (!day) {
    const P = (await progs().get(u.id, { type: "json" }) as any) || { miss: {}, seen: {} };
    day = { d, id: u.id, n: u.n, ids: pick(d, u.id, P), ans: {}, t0: Date.now(), done: false };
    await days().setJSON(key, day, { onlyIfNew: true });
    day = await days().get(key, { type: "json" });
  }
  return day;
}
const dayOut = (day: any) => ({ d: day.d, ids: day.ids, ans: day.ans, done: day.done, t0: day.t0, t1: day.t1 || null,
  s: day.s ?? null, cr: day.cr ?? null, ct: day.ct ?? null, sec: day.sec ?? null, m: day.m || [] });

async function addRank(row: any) {
  for (let i = 0; i < 6; i++) {
    const cur = await meta().getWithMetadata("rank", { type: "json" }) as any;
    const data = cur?.data || { r: [] };
    if (data.r.some((x: any) => x.id === row.id && x.d === row.d)) return;
    data.r.push(row);
    const res = cur ? await meta().setJSON("rank", data, { onlyIfMatch: cur.etag }) : await meta().setJSON("rank", data, { onlyIfNew: true });
    if (res.modified) return;
  }
  throw new Error("rank update conflict");
}

// ---------- routes ----------
export default async (req: Request, context: Context) => {
  const path = new URL(req.url).pathname.replace(/^\/api/, "").replace(/\/$/, "");
  let body: any = {};
  await loadAdmins();
  if (req.method === "POST") { try { body = await req.json(); } catch { return bad("Invalid request"); } }

  try {
    if (path === "/signup" && req.method === "POST") {
      const n = normName(body.name), email = normEmail(body.email), mob = normMob(body.mobile), pw = String(body.password || "");
      if (n.length < 4 || n.split(" ").length < 2 || !/^[\p{L} .'-]+$/u.test(n)) return bad("Ilagay ang buong pangalan: pangalan at apelyido.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return bad("Ilagay ang tamang email.");
      if (!mob) return bad("Ilagay ang tamang mobile number (hal. 0917 123 4567).");
      if (pw.length < 8 || pw.length > 100) return bad("Ang password ay dapat 8 letra o numero pataas.");
      const id = crypto.randomUUID();
      const u = { id, n, email, mob, ...(await hashPw(pw)), at: Date.now() };
      const r = await users().setJSON(email, u, { onlyIfNew: true });
      if (!r.modified) return bad("May account na ang email na ito. Mag-login na lang.", 409);
      await users().set("id:" + id, email);
      const first = await meta().setJSON("admins", [email], { onlyIfNew: true });
      if (first.modified) ADMINS = [email];
      return json({ token: await makeToken(id), user: pub(u) });
    }
    if (path === "/login" && req.method === "POST") {
      const email = normEmail(body.email), pw = String(body.password || "");
      const u = await users().get(email, { type: "json" }) as any;
      const fail = () => bad("Mali ang email o password.", 401);
      if (!u) { await hashPw(pw); return fail(); }
      const { hash } = await hashPw(pw, u.salt);
      if (hash !== u.hash) return fail();
      return json({ token: await makeToken(u.id), user: pub(u) });
    }

    const u = await auth(req);
    if (!u) return bad("Mag-login muna.", 401);

    if (path === "/me" && req.method === "GET") return json({ user: pub(u) });

    if (path === "/today" && req.method === "GET") {
      const day = await getDay(u);
      const P = (await progs().get(u.id, { type: "json" }) as any) || {};
      return json({ user: pub(u), day: dayOut(day), hist: (P.hist || []).slice(-7) });
    }

    if (path === "/answer" && req.method === "POST") {
      const qid = String(body.qid || ""), k = Number(body.k);
      const day = await getDay(u);
      if (!day.ids.includes(qid) || !Number.isInteger(k) || k < 0 || k >= (QM as any)[qid].n) return bad("Invalid answer");
      if (day.done || day.ans[qid] !== undefined) return json({ day: dayOut(day) });
      day.ans[qid] = k;
      const P = (await progs().get(u.id, { type: "json" }) as any) || { miss: {}, seen: {}, hist: [] };
      P.seen[qid] = day.d; if (k !== 0) P.miss[qid] = (P.miss[qid] || 0) + 1; else if (P.miss[qid]) P.miss[qid]--;
      if (Object.keys(day.ans).length === day.ids.length) {
        let s = 0, ct = 0, cr = 0;
        for (const q of day.ids) { const ok = day.ans[q] === 0; if (ok) s++; if ((QM as any)[q].c) { ct++; if (ok) cr++; } }
        Object.assign(day, { done: true, t1: Date.now(), s, ct, cr, sec: Math.round((Date.now() - day.t0) / 1000), m: day.ids.filter((q: string) => day.ans[q] !== 0) });
        P.hist = (P.hist || []).filter((h: any) => h.d !== day.d).concat([{ d: day.d, s, c: cr === ct }]).slice(-30);
        await addRank({ id: u.id, n: u.n, d: day.d, s, cr, ct, sec: day.sec, m: day.m, t1: day.t1 });
      }
      await days().setJSON(day.d + "/" + u.id, day);
      await progs().setJSON(u.id, P);
      return json({ day: dayOut(day), hist: (P.hist || []).slice(-7) });
    }

    if (path === "/ranking" && req.method === "GET") {
      const data = (await meta().get("rank", { type: "json" }) as any) || { r: [] };
      const paid = (await meta().get("paid", { type: "json" }) as any) || {};
      return json({ today: today(), r: data.r.map((x: any) => ({ k: x.id, n: x.n, d: x.d, s: x.s, cr: x.cr, ct: x.ct, sec: x.sec, m: x.m, paid: !!paid[x.d + "/" + x.id] })) });
    }

    // ---------- admin ----------
    if (path.startsWith("/admin")) {
      if (!isAdmin(u.email)) return bad("Para sa admin lang ito.", 403);
      if (path === "/admin" && req.method === "GET") {
        const { blobs } = await users().list();
        const list = (await Promise.all(blobs.filter(b => !b.key.startsWith("id:")).map(b => users().get(b.key, { type: "json" }))))
          .filter(Boolean).map((x: any) => ({ id: x.id, n: x.n, email: x.email, mob: x.mob, at: x.at }));
        const data = (await meta().get("rank", { type: "json" }) as any) || { r: [] };
        const paid = (await meta().get("paid", { type: "json" }) as any) || {};
        return json({ users: list, results: data.r.map((x: any) => ({ ...x, pz: prizeOf(x.s, x.cr === x.ct), paid: !!paid[x.d + "/" + x.id] })) });
      }
      if (path === "/admin/paid" && req.method === "POST") {
        const key = String(body.key || ""); if (!/^\d{4}-\d{2}-\d{2}\/[\w-]+$/.test(key)) return bad("Invalid");
        for (let i = 0; i < 6; i++) {
          const cur = await meta().getWithMetadata("paid", { type: "json" }) as any;
          const data = cur?.data || {};
          if (body.paid) data[key] = Date.now(); else delete data[key];
          const r = cur ? await meta().setJSON("paid", data, { onlyIfMatch: cur.etag }) : await meta().setJSON("paid", data, { onlyIfNew: true });
          if (r.modified) return json({ ok: true });
        }
        return bad("Subukan ulit.", 409);
      }
      if (path === "/admin/reset" && req.method === "POST") {
        const email = normEmail(body.email), pw = String(body.password || "");
        const x = await users().get(email, { type: "json" }) as any;
        if (!x) return bad("Walang account na ganitong email.", 404);
        if (pw.length < 8) return bad("Ang password ay dapat 8 letra o numero pataas.");
        await users().setJSON(email, { ...x, ...(await hashPw(pw)) });
        return json({ ok: true });
      }
    }
    return bad("Not found", 404);
  } catch (e: any) {
    console.error(e);
    return bad("May error sa server. Subukan ulit.", 500);
  }
};

export const config: Config = { path: "/api/*" };
