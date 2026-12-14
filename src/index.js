// Review cards: numbered QR/NFC cards that a PIN-protected admin page connects to shops.
//
//   /c/0001            customer scans a card -> shop page (B) or custom page (C)
//   /c/0001/contact.vcf  "Save contact" for that shop
//   /admin             your dashboard (PIN), or a reseller's dashboard (mobile number + 4-digit PIN)
//   /setup/<token>     shop owner fills in their own details (link expires)
//   /qr/0001.svg       the card's QR code
//
// Data lives in Cloudflare D1 (binding DB). Secrets: ADMIN_PIN, SESSION_SECRET.

import qrcode from "qrcode-generator";
import { resolveGoogleLink, reviewLink, directionsLink } from "./google.js";
import { shopPage, notSetUpPage, notFoundPage, adminLogin, adminDashboard, adminResult, adminShopForm, setupForm, setupDone, qrPage, homePage, messagePage, resellerLoginPage } from "./pages.js";

const CARD_RE = /^\d{4}$/;
const SETUP_DAYS = 14;
const SESSION_HOURS = 12;
const COLORS = ["#421D27", "#1f3b2d", "#14206a", "#7a2e1f", "#3b2a20", "#123c40"];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      // Forms only work from our own pages (extra guard on top of the SameSite cookie).
      if (request.method === "POST") {
        const origin = request.headers.get("Origin");
        if (origin && origin !== url.origin) return html(messagePage("Not allowed", "Please use the form on this site."), 403);
      }
      if (path === "/") return html(homePage());

      let m;
      if ((m = path.match(/^\/c\/(\d{4})$/))) return cardScan(env, ctx, m[1]);
      if ((m = path.match(/^\/c\/(\d{4})\/contact\.vcf$/))) return cardContact(env, m[1]);
      if ((m = path.match(/^\/qr\/(\d{4})\.svg$/))) return qrSvg(url, m[1]);
      if ((m = path.match(/^\/setup\/([a-f0-9]{32})$/))) return request.method === "POST" ? setupSave(request, env, m[1]) : setupShow(env, m[1]);

      if (path === "/admin/login" && request.method === "POST") return adminLoginPost(request, env);
      if (path === "/admin/logout") return redirect("/admin", { "Set-Cookie": cookie("", 0) });
      if (path === "/admin" || path.startsWith("/admin/")) {
        const who = await currentUser(request, env);
        if (!who) return html(adminLogin(), 200, noStore());
        return admin(request, env, url, path, who);
      }
      return html(notFoundPage(), 404);
    } catch (err) {
      console.error(err && err.stack || err);
      return html(messagePage("Something went wrong", "Please try again in a moment."), 500);
    }
  },
};

// ---------------------------------------------------------------- customer side

async function cardScan(env, ctx, code) {
  const row = await env.DB.prepare(
    `SELECT c.code, c.status, s.* FROM cards c LEFT JOIN shops s ON s.id = c.shop_id WHERE c.code = ?`
  ).bind(code).first();
  if (!row) return html(notFoundPage(), 404);
  if (row.status !== "active" || !row.id) return html(notSetUpPage(code), 200, noStore());

  ctx.waitUntil(env.DB.prepare(`UPDATE cards SET scans = scans + 1, last_scan_at = ? WHERE code = ?`).bind(now(), code).run());

  if (row.product === "C" && row.page_url) return redirect(row.page_url, noStore(), 302);
  return html(shopPage(row, code, { review: reviewLink(row), directions: directionsLink(row) }), 200, noStore());
}

async function cardContact(env, code) {
  const s = await env.DB.prepare(
    `SELECT s.* FROM cards c JOIN shops s ON s.id = c.shop_id WHERE c.code = ? AND c.status = 'active'`
  ).bind(code).first();
  if (!s) return html(notFoundPage(), 404);
  const v = (x) => String(x || "").replace(/([,;\\])/g, "\\$1").replace(/\r?\n/g, " ");
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:;${v(s.name)};;;`, `FN:${v(s.name)}`, `ORG:${v(s.name)}`];
  if (s.phone) lines.push(`TEL;TYPE=WORK,VOICE:${s.phone}`);
  if (s.whatsapp && s.whatsapp !== s.phone) lines.push(`TEL;TYPE=CELL:${s.whatsapp}`);
  if (s.address) lines.push(`ADR;TYPE=WORK:;;${v(s.address)};;;;`);
  if (s.instagram) lines.push(`URL:https://www.instagram.com/${s.instagram}/`);
  lines.push("END:VCARD");
  const fname = (s.name || "contact").replace(/[^\w\- ]+/g, "").trim() || "contact";
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${fname}.vcf"` },
  });
}

function qrSvg(url, code) {
  const q = qrcode(0, "M");
  q.addData(`${url.origin}/c/${code}`);
  q.make();
  const svg = q.createSvgTag({ cellSize: 10, margin: 4, scalable: true });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}

// ---------------------------------------------------------------- shop owner setup

async function shopByToken(env, token) {
  const s = await env.DB.prepare(`SELECT * FROM shops WHERE setup_token = ?`).bind(token).first();
  if (!s || !s.setup_expires || s.setup_expires < now()) return null;
  return s;
}

async function setupShow(env, token) {
  const s = await shopByToken(env, token);
  if (!s) return html(messagePage("This link has expired", "Please ask the person who gave you the card for a new setup link."), 410, noStore());
  return html(setupForm(s, token, COLORS), 200, noStore());
}

async function setupSave(request, env, token) {
  const s = await shopByToken(env, token);
  if (!s) return html(messagePage("This link has expired", "Please ask the person who gave you the card for a new setup link."), 410, noStore());
  const f = await request.formData();
  const d = cleanShopFields(f, COLORS);
  if (d.error) return html(setupForm({ ...s, ...d.values }, token, COLORS, d.error), 400, noStore());
  await updateShop(env, s.id, d.values);
  const card = await env.DB.prepare(`SELECT code FROM cards WHERE shop_id = ? AND status = 'active' ORDER BY code LIMIT 1`).bind(s.id).first();
  return html(setupDone(d.values.name || s.name, card && card.code), 200, noStore());
}

// ---------------------------------------------------------------- admin

// who = { role: "a" } for the owner, or { role: "r", id, name } for a reseller.
// Resellers only ever see and change their own cards and shops.
async function admin(request, env, url, path, who) {
  const post = request.method === "POST";
  const owner = who.role === "a";
  let m;
  if (path === "/admin" && !post) return html(await dashboard(env, url, who), 200, noStore());
  if (path === "/admin/activate" && post) return activate(request, env, url, who);

  // owner only
  if (owner && path === "/admin/cards/add" && post) return addCards(request, env);
  if (owner && path === "/admin/resellers/add" && post) return addReseller(request, env, url);
  if (owner && path === "/admin/resellers/assign" && post) return assignCards(request, env);
  if (owner && (m = path.match(/^\/admin\/resellers\/(\d+)\/password$/)) && post) return resetResellerPassword(env, url, +m[1]);
  if (owner && (m = path.match(/^\/admin\/resellers\/(\d+)\/toggle$/)) && post) {
    await env.DB.prepare(`UPDATE resellers SET active = 1 - active WHERE id = ?`).bind(+m[1]).run();
    return redirect(`/admin?msg=${encodeURIComponent("Reseller updated.")}#resellers`);
  }

  if ((m = path.match(/^\/admin\/card\/(\d{4})\/off$/)) && post) {
    if (!(await ownsCard(env, who, m[1]))) return redirect("/admin");
    await env.DB.prepare(`UPDATE cards SET status = 'blank', shop_id = NULL, activated_at = NULL WHERE code = ?`).bind(m[1]).run();
    return redirect(`/admin?msg=${encodeURIComponent("Card " + m[1] + " is back on the shelf.")}`);
  }
  if ((m = path.match(/^\/admin\/card\/(\d{4})\/qr$/))) {
    if (!(await ownsCard(env, who, m[1]))) return redirect("/admin");
    return html(qrPage(m[1], url.origin), 200, noStore());
  }
  if ((m = path.match(/^\/admin\/shop\/(\d+)$/))) {
    const s = await shopFor(env, who, +m[1]);
    if (!s) return redirect("/admin");
    if (!post) return html(adminShopForm(s, COLORS, "", owner), 200, noStore());
    const f = await request.formData();
    const d = cleanShopFields(f, COLORS, owner);
    if (d.error) return html(adminShopForm({ ...s, ...d.values }, COLORS, d.error, owner), 400, noStore());
    await updateShop(env, s.id, d.values);
    return redirect(`/admin?msg=${encodeURIComponent("Saved " + (d.values.name || s.name) + ".")}`);
  }
  if ((m = path.match(/^\/admin\/shop\/(\d+)\/setup-link$/)) && post) {
    if (!(await shopFor(env, who, +m[1]))) return redirect("/admin");
    const token = randomHex(16);
    await env.DB.prepare(`UPDATE shops SET setup_token = ?, setup_expires = ? WHERE id = ?`).bind(token, now() + SETUP_DAYS * 86400, +m[1]).run();
    const s = await env.DB.prepare(`SELECT * FROM shops WHERE id = ?`).bind(+m[1]).first();
    return html(adminResult({ title: "New setup link", shop: s, setupUrl: `${url.origin}/setup/${token}`, origin: url.origin }), 200, noStore());
  }
  return redirect("/admin");
}

async function ownsCard(env, who, code) {
  if (who.role === "a") return true;
  const c = await env.DB.prepare(`SELECT reseller_id FROM cards WHERE code = ?`).bind(code).first();
  return !!c && c.reseller_id === who.id;
}
async function shopFor(env, who, id) {
  const s = await env.DB.prepare(`SELECT * FROM shops WHERE id = ?`).bind(id).first();
  if (!s) return null;
  return who.role === "a" || s.reseller_id === who.id ? s : null;
}

async function dashboard(env, url, who) {
  const owner = who.role === "a";
  const cardWhere = owner ? "" : "WHERE c.reseller_id = ?";
  const shopWhere = owner ? "" : "WHERE s.reseller_id = ?";
  const bindIf = (stmt) => (owner ? stmt : stmt.bind(who.id));
  const cards = (await bindIf(env.DB.prepare(
    `SELECT c.*, s.name AS shop_name, s.product, r.name AS reseller_name FROM cards c
     LEFT JOIN shops s ON s.id = c.shop_id LEFT JOIN resellers r ON r.id = c.reseller_id ${cardWhere} ORDER BY c.code`
  )).all()).results;
  const shops = (await bindIf(env.DB.prepare(
    `SELECT s.*, r.name AS reseller_name,
            (SELECT COUNT(*) FROM cards c WHERE c.shop_id = s.id AND c.status = 'active') AS card_count,
            (SELECT COALESCE(SUM(scans),0) FROM cards c WHERE c.shop_id = s.id) AS scan_total
     FROM shops s LEFT JOIN resellers r ON r.id = s.reseller_id ${shopWhere} ORDER BY s.updated_at DESC`
  )).all()).results;
  const resellers = owner ? (await env.DB.prepare(
    `SELECT r.id, r.name, r.phone, r.username, r.active,
            (SELECT COUNT(*) FROM cards c WHERE c.reseller_id = r.id) AS card_count,
            (SELECT COUNT(*) FROM cards c WHERE c.reseller_id = r.id AND c.status = 'active') AS active_count,
            (SELECT COALESCE(SUM(scans),0) FROM cards c WHERE c.reseller_id = r.id) AS scan_total
     FROM resellers r ORDER BY r.name`
  ).all()).results : [];
  return adminDashboard({ cards, shops, resellers, who, msg: url.searchParams.get("msg") || "", err: url.searchParams.get("err") || "", origin: url.origin });
}

function parseCardList(text) {
  const out = new Set();
  for (const part of String(text || "").split(/[\s,]+/).filter(Boolean)) {
    const r = part.match(/^(\d{1,4})-(\d{1,4})$/);
    if (r) {
      let a = +r[1], b = +r[2];
      if (a > b) [a, b] = [b, a];
      if (b - a > 200) return { error: "That range is too big. Activate at most 200 cards at once." };
      for (let i = a; i <= b; i++) out.add(String(i).padStart(4, "0"));
    } else if (/^\d{1,4}$/.test(part)) out.add(part.padStart(4, "0"));
    else return { error: `"${part}" isn't a card number. Use numbers like 0003, or a range like 0003-0005.` };
  }
  if (!out.size) return { error: "Enter at least one card number." };
  return { codes: [...out].sort() };
}

async function activate(request, env, url, who) {
  const owner = who.role === "a";
  const f = await request.formData();
  const list = parseCardList(f.get("cards"));
  const back = (msg) => redirect(`/admin?err=${encodeURIComponent(msg)}#activate`);
  if (list.error) return back(list.error);

  const placeholders = list.codes.map(() => "?").join(",");
  const existing = (await env.DB.prepare(`SELECT c.code, c.status, c.reseller_id, s.name AS shop_name FROM cards c LEFT JOIN shops s ON s.id = c.shop_id WHERE c.code IN (${placeholders})`).bind(...list.codes).all()).results;
  const missing = list.codes.filter((c) => !existing.some((e) => e.code === c && (owner || e.reseller_id === who.id)));
  if (missing.length) return back(owner ? `Card ${missing.join(", ")} doesn't exist yet. Add more cards first.` : `Card ${missing.join(", ")} isn't one of your cards.`);
  const busy = existing.filter((e) => e.status === "active");
  const reassign = f.get("reassign") === "on";
  if (busy.length && !reassign) return back(`Card ${busy.map((b) => b.code + " (" + b.shop_name + ")").join(", ")} is already active. Tick "move these cards" to reassign.`);

  const product = owner && f.get("product") === "C" ? "C" : "B";   // custom pages (C) are made by the owner only
  const pageUrl = String(f.get("page_url") || "").trim();
  if (product === "C" && !/^https:\/\/[^\s]+$/.test(pageUrl)) return back("For a custom page (C), paste its link starting with https://");

  let shop;
  const existingShopId = +f.get("shop_id") || 0;
  if (f.get("shop_mode") === "existing" && existingShopId) {
    shop = await shopFor(env, who, existingShopId);
    if (!shop) return back("That shop wasn't found.");
    if (product === "C") await env.DB.prepare(`UPDATE shops SET product = 'C', page_url = ?, updated_at = ? WHERE id = ?`).bind(pageUrl, now(), shop.id).run();
  } else {
    const g = await resolveGoogleLink(String(f.get("link") || ""));
    if (g.error) return back(g.error);
    const name = String(f.get("name") || "").trim().slice(0, 80) || g.name || "";
    if (!name) return back("Couldn't read the shop's name from that link. Type the shop name too.");
    const token = randomHex(16);
    const t = now();
    const res = await env.DB.prepare(
      `INSERT INTO shops (name, place_id, review_url, product, page_url, color, setup_token, setup_expires, reseller_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(name, g.placeId || null, g.reviewUrl || null, product, product === "C" ? pageUrl : null, COLORS[0], token, t + SETUP_DAYS * 86400, owner ? null : who.id, t, t).run();
    shop = await env.DB.prepare(`SELECT * FROM shops WHERE id = ?`).bind(res.meta.last_row_id).first();
  }

  const t = now();
  await env.DB.batch(list.codes.map((code) =>
    env.DB.prepare(`UPDATE cards SET shop_id = ?, status = 'active', activated_at = ? WHERE code = ?`).bind(shop.id, t, code)
  ));
  const setupUrl = shop.setup_token && shop.setup_expires > now() ? `${url.origin}/setup/${shop.setup_token}` : "";
  return html(adminResult({ title: `Activated ${list.codes.length === 1 ? "card " + list.codes[0] : list.codes.length + " cards"}`, shop, codes: list.codes, setupUrl, origin: url.origin, moved: busy.map((b) => b.code) }), 200, noStore());
}

async function addCards(request, env) {
  const f = await request.formData();
  const n = Math.max(1, Math.min(500, parseInt(f.get("count"), 10) || 0));
  const last = await env.DB.prepare(`SELECT code FROM cards ORDER BY code DESC LIMIT 1`).first();
  const start = last ? parseInt(last.code, 10) + 1 : 1;
  if (start + n - 1 > 9999) return redirect(`/admin?err=${encodeURIComponent("Card numbers only go up to 9999.")}`);
  const t = now();
  const stmts = [];
  for (let i = start; i < start + n; i++) stmts.push(env.DB.prepare(`INSERT INTO cards (code, status, created_at) VALUES (?, 'blank', ?)`).bind(String(i).padStart(4, "0"), t));
  await env.DB.batch(stmts);
  const a = String(start).padStart(4, "0"), b = String(start + n - 1).padStart(4, "0");
  return redirect(`/admin?msg=${encodeURIComponent(`Added cards ${a}${n > 1 ? "–" + b : ""}. Print them with the same links: /c/${a}…`)}`);
}

// ---------------------------------------------------------------- resellers (owner only)

// Resellers log in with their 10-digit mobile number and a 4-digit PIN made by the system.
function newPin() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  return String(n).padStart(4, "0");
}
const RESELLER_DAILY_FAILS = 10;   // wrong PINs per mobile number per 24 h before that login locks
async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// A 4-digit PIN is short, so guessing is stopped by the login limits instead: 8 wrong tries per
// device per 15 minutes, and 10 wrong PINs per mobile number per day (then locked for 24 h).
async function hashPassword(salt, password) { return sha256Hex(salt + ":" + password); }

async function addReseller(request, env, url) {
  const f = await request.formData();
  const name = String(f.get("name") || "").trim().slice(0, 80);
  const digits = String(f.get("phone") || "").replace(/\D/g, "");
  const phone = digits.slice(-10);
  const back = (msg) => redirect(`/admin?err=${encodeURIComponent(msg)}#resellers`);
  if (!name) return back("Enter the reseller's name.");
  if (phone.length !== 10) return back("Enter the reseller's 10-digit mobile number. It's their login ID.");
  if (await env.DB.prepare(`SELECT id FROM resellers WHERE username = ?`).bind(phone).first()) return back(`A reseller with mobile ${phone} already exists.`);
  const pin = newPin(), salt = randomHex(16);
  const res = await env.DB.prepare(`INSERT INTO resellers (name, phone, username, pass_salt, pass_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)`)
    .bind(name, "+91" + phone, phone, salt, await hashPassword(salt, pin), now()).run();
  return html(resellerLoginPage({ name, phone, pin, origin: url.origin, isNew: true, id: res.meta.last_row_id }), 200, noStore());
}

async function resetResellerPassword(env, url, id) {
  const r = await env.DB.prepare(`SELECT * FROM resellers WHERE id = ?`).bind(id).first();
  if (!r) return redirect("/admin#resellers");
  const pin = newPin(), salt = randomHex(16);
  await env.DB.batch([
    env.DB.prepare(`UPDATE resellers SET pass_salt = ?, pass_hash = ? WHERE id = ?`).bind(salt, await hashPassword(salt, pin), id),
    env.DB.prepare(`DELETE FROM auth_fails WHERE ip = ?`).bind("u:" + r.username),   // a new PIN also unlocks the login
  ]);
  return html(resellerLoginPage({ name: r.name, phone: r.username, pin, origin: url.origin, isNew: false, id }), 200, noStore());
}

async function assignCards(request, env) {
  const f = await request.formData();
  const list = parseCardList(f.get("cards"));
  const back = (k, msg) => redirect(`/admin?${k}=${encodeURIComponent(msg)}#resellers`);
  if (list.error) return back("err", list.error);
  const rid = +f.get("reseller_id") || 0;   // 0 = back to the owner's own stock
  let r = null;
  if (rid) { r = await env.DB.prepare(`SELECT id, name FROM resellers WHERE id = ?`).bind(rid).first(); if (!r) return back("err", "Choose a reseller."); }
  const placeholders = list.codes.map(() => "?").join(",");
  const rows = (await env.DB.prepare(`SELECT c.code, c.status, s.name AS shop_name FROM cards c LEFT JOIN shops s ON s.id = c.shop_id WHERE c.code IN (${placeholders})`).bind(...list.codes).all()).results;
  const missing = list.codes.filter((c) => !rows.some((x) => x.code === c));
  if (missing.length) return back("err", `Card ${missing.join(", ")} doesn't exist yet. Add more cards first.`);
  // Cards already working for a shop stay with whoever sold them: never hand them to a reseller by mistake.
  const busy = rows.filter((x) => x.status === "active");
  if (rid && busy.length) return back("err", `Card ${busy.map((b) => b.code + " (" + (b.shop_name || "a shop") + ")").join(", ")} is already active for a shop, so it can't be given to a reseller. Leave it out.`);
  await env.DB.batch(list.codes.map((c) => env.DB.prepare(`UPDATE cards SET reseller_id = ? WHERE code = ?`).bind(rid || null, c)));
  return back("msg", `${list.codes.length} card${list.codes.length > 1 ? "s" : ""} (${list.codes[0]}${list.codes.length > 1 ? "…" + list.codes[list.codes.length - 1] : ""}) ${r ? "given to " + r.name : "returned to your own stock"}.`);
}

// ---------------------------------------------------------------- shop fields

function cleanShopFields(f, colors, isAdmin = false) {
  const str = (k, max) => String(f.get(k) || "").trim().slice(0, max);
  const digits = (k) => String(f.get(k) || "").replace(/\D/g, "");
  const handle = (k) => str(k, 200).replace(/^https?:\/\/(www\.)?(instagram|facebook)\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "").replace(/[^\w.\-]/g, "").slice(0, 60);
  const v = {
    name: str("name", 80),
    phone: "", whatsapp: "",
    instagram: handle("instagram"),
    facebook: handle("facebook"),
    address: str("address", 200),
    sells: str("sells", 120),
    color: colors.includes(str("color", 7)) ? str("color", 7) : colors[0],
  };
  const p = digits("phone");
  if (p) v.phone = "+91" + p.slice(-10);
  const w = f.get("same_whatsapp") === "on" ? p : digits("whatsapp");
  if (w) v.whatsapp = "+91" + w.slice(-10);
  if (isAdmin) {
    v.product = f.get("product") === "C" ? "C" : "B";
    v.page_url = str("page_url", 300);
    const pid = str("place_id", 80);
    if (pid) v.place_id = pid;
  }
  if (!v.name) return { error: "Please enter the shop name.", values: v };
  if (p && p.length < 10) return { error: "The mobile number needs 10 digits.", values: v };
  if (w && w.length < 10) return { error: "The WhatsApp number needs 10 digits.", values: v };
  if (isAdmin && v.product === "C" && !/^https:\/\/\S+$/.test(v.page_url)) return { error: "A custom page (C) needs its https:// link.", values: v };
  return { values: v };
}

async function updateShop(env, id, v) {
  const cols = Object.keys(v);
  await env.DB.prepare(`UPDATE shops SET ${cols.map((c) => c + " = ?").join(", ")}, updated_at = ? WHERE id = ?`)
    .bind(...cols.map((c) => v[c] === "" ? null : v[c]), now(), id).run();
}

// ---------------------------------------------------------------- admin login

async function adminLoginPost(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "?";
  const since = now() - 15 * 60;
  const fails = await env.DB.prepare(`SELECT COUNT(*) AS n FROM auth_fails WHERE ip = ? AND ts > ?`).bind(ip, since).first();
  if (fails.n >= 8) return html(adminLogin("Too many wrong tries. Wait 15 minutes and try again."), 429, noStore());
  const f = await request.formData();
  const typed = String(f.get("username") || "").replace(/\D/g, "");
  const username = typed ? typed.slice(-10) : "";      // mobile number; +91 or spaces are fine
  const secret = String(f.get("pin") || "").trim();

  let session = null;
  if (!username) {
    // owner
    if (env.ADMIN_PIN && (await sameText(secret, env.ADMIN_PIN))) session = "a.0";
  } else {
    const ufails = await env.DB.prepare(`SELECT COUNT(*) AS n FROM auth_fails WHERE ip = ? AND ts > ?`).bind("u:" + username, now() - 86400).first();
    if (ufails.n >= RESELLER_DAILY_FAILS) return html(adminLogin("This number is locked after too many wrong PINs. Ask The Growth Step for a new PIN, or try again tomorrow."), 429, noStore());
    const r = await env.DB.prepare(`SELECT id, pass_salt, pass_hash, active FROM resellers WHERE username = ?`).bind(username).first();
    const hash = await hashPassword(r ? r.pass_salt : "x", secret);
    if (r && r.active && (await sameText(hash, r.pass_hash))) session = "r." + r.id;
  }
  if (!session) {
    const stmts = [
      env.DB.prepare(`INSERT INTO auth_fails (ip, ts) VALUES (?, ?)`).bind(ip, now()),
      env.DB.prepare(`DELETE FROM auth_fails WHERE ts < ?`).bind(now() - 86400),
    ];
    if (username) stmts.push(env.DB.prepare(`INSERT INTO auth_fails (ip, ts) VALUES (?, ?)`).bind("u:" + username, now()));
    await env.DB.batch(stmts);
    return html(adminLogin(username ? "Wrong mobile number or PIN." : "Wrong PIN."), 401, noStore());
  }
  const exp = now() + SESSION_HOURS * 3600;
  const body = `${session}.${exp}`;
  return redirect("/admin", { "Set-Cookie": cookie(`${body}.${await hmac(env.SESSION_SECRET, body)}`, SESSION_HOURS * 3600) });
}

// Cookie: <role>.<id>.<expiry>.<hmac>. Resellers are re-checked on every request,
// so switching a reseller off logs them out at once.
async function currentUser(request, env) {
  const c = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)gs_admin=([^;]+)/);
  if (!c || !env.SESSION_SECRET) return null;
  const parts = c[1].split(".");
  if (parts.length !== 4) return null;
  const [role, id, exp, sig] = parts;
  if (+exp < now() || !(await sameText(sig, await hmac(env.SESSION_SECRET, `${role}.${id}.${exp}`)))) return null;
  if (role === "a") return { role: "a" };
  if (role !== "r") return null;
  const r = await env.DB.prepare(`SELECT id, name, active FROM resellers WHERE id = ?`).bind(+id).first();
  return r && r.active ? { role: "r", id: r.id, name: r.name } : null;
}

function cookie(value, maxAge) {
  return `gs_admin=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret || ""), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// constant-time comparison via hashing both sides
async function sameText(a, b) {
  const h = async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)));
  const [x, y] = await Promise.all([h(String(a)), h(String(b))]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

// ---------------------------------------------------------------- helpers

function now() { return Math.floor(Date.now() / 1000); }
function randomHex(bytes) { return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join(""); }
function noStore() { return { "Cache-Control": "no-store" }; }
function html(body, status = 200, headers = {}) {
  return new Response(body, { status, headers: {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    ...headers,
  } });
}
function redirect(to, headers = {}, status = 303) { return new Response(null, { status, headers: { Location: to, ...headers } }); }
