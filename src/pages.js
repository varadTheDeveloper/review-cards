// HTML for every page. All values that come from the database or forms go
// through esc() before they reach the page.

export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const ICON = {
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45 6.2 20.5l1.1-6.47L2.6 9.45l6.5-.95z" fill="currentColor"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a9.5 9.5 0 0 0-8.1 14.5L2.6 21.4l4.5-1.3A9.5 9.5 0 1 0 12 2.5zm0 17.3a7.8 7.8 0 0 1-4-1.1l-.3-.2-2.7.8.8-2.6-.2-.3A7.8 7.8 0 1 1 12 19.8z"/><path fill="currentColor" d="M16.4 13.9c-.25-.13-1.45-.72-1.68-.8-.22-.08-.39-.12-.55.13-.16.25-.63.8-.78.96-.14.16-.28.18-.53.06-.25-.13-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.16 1.73 2.64 4.2 3.7.59.25 1.05.4 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.45-.59 1.66-1.17.2-.57.2-1.06.14-1.17-.06-.1-.22-.16-.47-.29z"/></svg>',
  call: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.87.25-1.46 1.5-1.46h1.6V4.46A21 21 0 0 0 14.3 4.3c-2.3 0-3.8 1.4-3.8 3.96v2.24H7.9v3h2.6V21z"/></svg>',
  dir: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>',
};

const BASE_CSS = `
*{box-sizing:border-box}
html,body{margin:0}
body{font:400 16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;color:#1d1a1c;background:#f6f1ea;-webkit-font-smoothing:antialiased}
a{color:inherit}
:focus-visible{outline:3px solid #c5a06a;outline-offset:2px}
.wrap{max-width:460px;margin:0 auto;padding:0 16px}
`;

function page(title, body, { css = "", script = "", noindex = true } = {}) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>${noindex ? '<meta name="robots" content="noindex">' : ""}
<style>${BASE_CSS}${css}</style></head><body>${body}${script ? `<script>${script}</script>` : ""}</body></html>`;
}

// ---------------------------------------------------------------- customer: shop page (Option B)

const SHOP_CSS = `
body{background:#f6f1ea}
.hero{background:var(--c);color:#fff;padding:calc(28px + env(safe-area-inset-top,0px)) 16px 64px;text-align:center;position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;inset:auto -20% -60% -20%;height:120%;background:radial-gradient(closest-side,rgba(255,255,255,.12),transparent);pointer-events:none}
.mono{width:72px;height:72px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;font:700 30px/1 Georgia,serif;color:var(--c);background:#f6ead6;border:3px solid #d9b980}
h1{margin:0;font:700 24px/1.2 Georgia,"Times New Roman",serif;letter-spacing:.005em}
.sells{margin:6px 0 0;font-size:14px;opacity:.85}
.main{max-width:460px;margin:-40px auto 0;padding:0 16px 32px;position:relative}
.review{display:block;text-decoration:none;text-align:center;background:#fff;border-radius:20px;padding:22px 18px;box-shadow:0 14px 30px -18px rgba(40,20,20,.45)}
.review .stars{display:flex;justify-content:center;gap:6px;color:#d4a640}
.review .stars svg{width:26px;height:26px}
.review b{display:block;margin-top:10px;font:700 20px/1.25 system-ui,sans-serif;color:#1d1a1c}
.review .go{display:inline-block;margin-top:14px;background:var(--c);color:#fff;font-weight:700;padding:12px 26px;border-radius:999px}
.review small{display:block;margin-top:10px;color:#6c6467;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 8px;margin:26px 0 0}
.grid a{display:flex;flex-direction:column;align-items:center;gap:7px;text-decoration:none;font-size:13px;font-weight:600;color:#3a3236}
.grid i{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#fff;color:var(--c);box-shadow:0 8px 18px -14px rgba(40,20,20,.6)}
.grid i svg{width:24px;height:24px}
.addr{margin:22px 0 0;text-align:center;color:#6c6467;font-size:14px}
.foot{margin:28px 0 0;text-align:center;color:#8a8084;font-size:13px}
.foot a{color:inherit;font-weight:600;text-decoration:none;white-space:nowrap}
`;

export function shopPage(s, code, links) {
  const c = /^#[0-9a-f]{6}$/i.test(s.color || "") ? s.color : "#421D27";
  const items = [];
  const wa = String(s.whatsapp || "").replace(/\D/g, "");
  const ph = String(s.phone || "").replace(/[^\d+]/g, "");
  if (wa) items.push(["WhatsApp", "https://wa.me/" + wa, ICON.wa]);
  if (ph) items.push(["Call", "tel:" + ph, ICON.call]);
  if (s.instagram) items.push(["Instagram", "https://www.instagram.com/" + encodeURIComponent(s.instagram) + "/", ICON.ig]);
  if (s.facebook) items.push(["Facebook", "https://www.facebook.com/" + encodeURIComponent(s.facebook), ICON.fb]);
  if (links.directions) items.push(["Directions", links.directions, ICON.dir]);
  if (ph || wa) items.push(["Save contact", `/c/${code}/contact.vcf`, ICON.save]);

  const grid = items.map(([label, href, icon]) =>
    `<a href="${esc(href)}"${/^https:/.test(href) ? ' target="_blank" rel="noopener"' : ""}><i>${icon}</i>${esc(label)}</a>`).join("");

  const body = `
<header class="hero" style="--c:${c}">
  <div class="mono" aria-hidden="true">${esc((s.name || "?").trim().charAt(0).toUpperCase())}</div>
  <h1>${esc(s.name)}</h1>
  ${s.sells ? `<p class="sells">${esc(s.sells)}</p>` : ""}
</header>
<main class="main" style="--c:${c}">
  ${links.review ? `<a class="review" href="${esc(links.review)}" target="_blank" rel="noopener">
    <span class="stars">${ICON.star.repeat(5)}</span>
    <b>Loved your visit?<br>Leave us a Google review</b>
    <span class="go">Write a review</span>
    <small>Opens Google's review box</small>
  </a>` : ""}
  ${grid ? `<nav class="grid" aria-label="Contact">${grid}</nav>` : ""}
  ${s.address ? `<p class="addr">${esc(s.address)}</p>` : ""}
  <p class="foot">by The Growth Step · <a href="https://wa.me/918237173149?text=Hi%20The%20Growth%20Step%2C%20I%20saw%20your%20review%20card%20and%20I%27d%20like%20one%20for%20my%20business." target="_blank" rel="noopener">82371 73149</a></p>
</main>`;
  return page(`${s.name} · Leave a review`, body, { css: SHOP_CSS });
}

const SIMPLE_CSS = `
.box{max-width:420px;margin:12vh auto 0;padding:28px 22px;background:#fff;border-radius:20px;text-align:center;box-shadow:0 14px 30px -20px rgba(40,20,20,.5)}
.box h1{margin:0 0 8px;font:700 22px/1.25 Georgia,serif;color:#421D27}
.box p{margin:6px 0;color:#5d5559}
.badge{display:inline-block;margin-bottom:14px;background:#f6ead6;color:#421D27;font:700 13px ui-monospace,Menlo,monospace;padding:6px 10px;border-radius:8px}
`;
export function notSetUpPage(code) {
  return page("Card not set up yet", `<div class="wrap"><div class="box"><span class="badge">Card No. ${esc(code)}</span><h1>This card isn't set up yet</h1><p>Please ask the staff, and thank you for visiting!</p></div></div>`, { css: SIMPLE_CSS });
}
export function notFoundPage() { return messagePage("Page not found", "Check the link and try again."); }
export function messagePage(title, text) {
  return page(title, `<div class="wrap"><div class="box"><h1>${esc(title)}</h1><p>${esc(text)}</p></div></div>`, { css: SIMPLE_CSS });
}
export function homePage() {
  return page("Review cards", `<div class="wrap"><div class="box"><h1>Review cards</h1><p>Tap or scan a review card at the shop to leave a review and connect with them.</p><p style="margin-top:14px;font-size:13px">by The Growth Step</p></div></div>`, { css: SIMPLE_CSS });
}

// ---------------------------------------------------------------- admin

const ADMIN_CSS = `
body{background:#f4f1ec}
.top{background:#421D27;color:#F1E7DA;padding:14px 16px}
.top .in{max-width:1000px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:12px}
.top b{font:700 18px Georgia,serif}
.top a{color:#ead0a0;font-size:14px}
.page{max-width:1000px;margin:0 auto;padding:18px 16px 60px;display:flex;flex-direction:column;gap:18px}
.card{background:#fff;border-radius:14px;padding:18px;box-shadow:0 1px 0 #e6ded3}
h2{margin:0 0 12px;font:700 17px system-ui,sans-serif;color:#421D27}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.stats div{background:#fff;border-radius:12px;padding:12px;box-shadow:0 1px 0 #e6ded3}
.stats b{display:block;font:700 24px system-ui,sans-serif;color:#421D27;font-variant-numeric:tabular-nums}
.stats span{font-size:13px;color:#6c6467}
@media (max-width:560px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
label{display:block;font-size:13px;font-weight:600;color:#5d5559;margin:12px 0 5px}
input[type=text],input[type=tel],input[type=password],input[type=number],input[type=url],select,textarea{width:100%;padding:11px 12px;border:1px solid #d9cfc2;border-radius:10px;font:inherit;background:#fff}
.hint{font-size:12.5px;color:#7a7175;margin-top:4px}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:560px){.row2{grid-template-columns:1fr}}
.choice{display:flex;gap:8px;flex-wrap:wrap}
.choice label{margin:0;display:flex;gap:8px;align-items:center;border:1px solid #d9cfc2;border-radius:10px;padding:9px 12px;font-weight:600;color:#3a3236;cursor:pointer}
.btn{display:inline-block;border:0;border-radius:10px;padding:11px 16px;background:#421D27;color:#F1E7DA;font:700 15px system-ui,sans-serif;cursor:pointer;text-decoration:none}
.btn.light{background:#f1e7da;color:#421D27}
.btn.small{padding:6px 10px;font-size:13px}
.msg{background:#e8f4ec;color:#1d6b3d;border-radius:10px;padding:10px 12px;font-weight:600}
.err{background:#fbe9e6;color:#9b2c1c;border-radius:10px;padding:10px 12px;font-weight:600}
.tbl{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px;min-width:620px}
th,td{text-align:left;padding:9px 8px;border-bottom:1px solid #eee6db;vertical-align:middle}
th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#7a7175}
td.num{font-variant-numeric:tabular-nums}
.pill{white-space:nowrap;display:inline-block;font-size:12px;font-weight:700;padding:3px 8px;border-radius:999px}
.pill.on{background:#e3f4ea;color:#1d6b3d}
.pill.off{background:#f3eee6;color:#7a6a52}
.actions{display:flex;gap:6px;flex-wrap:wrap}
.actions form{margin:0}
.copy{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.copy input{flex:1;min-width:220px;font:13px ui-monospace,Menlo,monospace}
.swatches{display:flex;gap:10px;flex-wrap:wrap}
.swatches label{margin:0;width:38px;height:38px;border-radius:50%;cursor:pointer;border:3px solid #fff;box-shadow:0 0 0 1px #d9cfc2;position:relative}
.swatches input{position:absolute;opacity:0}
.swatches input:checked+span{position:absolute;inset:-6px;border-radius:50%;border:2px solid #1d1a1c}
`;

function adminShell(title, inner, script = "", who = null) {
  const label = who && who.role === "r" ? `Review cards · ${esc(who.name)}` : "Review cards";
  return page(title, `<header class="top"><div class="in"><b>${label}</b><span><a href="/admin">Dashboard</a> · <a href="/admin/logout">Log out</a></span></div></header><div class="page">${inner}</div>`, { css: ADMIN_CSS, script });
}

export function adminLogin(error = "") {
  return page("Review cards · Admin", `<div class="wrap"><form class="box" method="post" action="/admin/login" style="text-align:left">
    <h1 style="text-align:center">Review cards</h1><p style="text-align:center">Log in</p>
    ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
    <label for="username">Reseller login ID</label><input id="username" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="e.g. ramesh.pune">
    <p class="hint">Owner: leave this empty and enter your PIN below.</p>
    <label for="pin">Password or PIN</label><input id="pin" name="pin" type="password" autocomplete="current-password" required>
    <p style="margin-top:14px"><button class="btn" type="submit" style="width:100%">Open dashboard</button></p>
  </form></div>`, { css: SIMPLE_CSS + ADMIN_CSS });
}

export function adminDashboard({ cards, shops, resellers = [], who = { role: "a" }, msg, err }) {
  const owner = who.role === "a";
  const active = cards.filter((c) => c.status === "active").length;
  const scans = cards.reduce((a, c) => a + (c.scans || 0), 0);
  const shopOptions = shops.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
  const cardRows = cards.map((c) => `<tr>
    <td class="num"><b>${esc(c.code)}</b></td>
    <td>${c.status === "active" ? '<span class="pill on">Active</span>' : '<span class="pill off">On shelf</span>'}</td>
    <td>${c.shop_name ? esc(c.shop_name) : "—"}</td>
    ${owner ? `<td>${c.reseller_name ? esc(c.reseller_name) : '<span class="hint">You</span>'}</td>` : ""}
    <td>${c.status === "active" ? (c.product === "C" ? "Custom (C)" : "Ready-made (B)") : "—"}</td>
    <td class="num">${c.scans || 0}</td>
    <td><div class="actions">
      <a class="btn light small" href="/admin/card/${esc(c.code)}/qr">QR</a>
      ${c.status === "active" ? `<a class="btn light small" href="/c/${esc(c.code)}" target="_blank" rel="noopener">Open</a>
      <form method="post" action="/admin/card/${esc(c.code)}/off" onsubmit="return confirm('Put card ${esc(c.code)} back on the shelf?')"><button class="btn light small" type="submit">Back to shelf</button></form>` : ""}
    </div></td></tr>`).join("");
  const shopRows = shops.map((s) => `<tr>
    <td><b>${esc(s.name)}</b>${owner && s.reseller_name ? `<br><span class="hint">via ${esc(s.reseller_name)}</span>` : ""}</td><td>${s.product === "C" ? "Custom (C)" : "Ready-made (B)"}</td>
    <td class="num">${s.card_count}</td><td class="num">${s.scan_total}</td>
    <td><div class="actions"><a class="btn light small" href="/admin/shop/${s.id}">Edit</a>
      <form method="post" action="/admin/shop/${s.id}/setup-link"><button class="btn light small" type="submit">Owner setup link</button></form></div></td></tr>`).join("");

  const resellerOptions = resellers.filter((r) => r.active).map((r) => `<option value="${r.id}">${esc(r.name)} (${esc(r.username)})</option>`).join("");
  const resellerRows = resellers.map((r) => `<tr>
    <td><b>${esc(r.name)}</b>${r.phone ? `<br><span class="hint">${esc(r.phone)}</span>` : ""}</td>
    <td><code>${esc(r.username)}</code></td>
    <td class="num">${r.card_count}</td><td class="num">${r.active_count}</td><td class="num">${r.scan_total}</td>
    <td>${r.active ? '<span class="pill on">Active</span>' : '<span class="pill off">Off</span>'}</td>
    <td><div class="actions">
      <form method="post" action="/admin/resellers/${r.id}/password" onsubmit="return confirm('Make a new password for ${esc(r.name)}? The old one stops working.')"><button class="btn light small" type="submit">New password</button></form>
      <form method="post" action="/admin/resellers/${r.id}/toggle" onsubmit="return confirm('${r.active ? "Switch off" : "Switch on"} ${esc(r.name)}?')"><button class="btn light small" type="submit">${r.active ? "Switch off" : "Switch on"}</button></form>
    </div></td></tr>`).join("");

  const resellerSection = owner ? `
  <section class="card" id="resellers"><h2>Resellers</h2>
    <div class="tbl"><table>
      <thead><tr><th>Reseller</th><th>Login ID</th><th>Cards</th><th>Active</th><th>Scans</th><th>Status</th><th></th></tr></thead>
      <tbody>${resellerRows || '<tr><td colspan="7">No resellers yet. Add one below.</td></tr>'}</tbody></table></div>
  </section>

  <form class="card" method="post" action="/admin/resellers/assign">
    <h2>Give cards to a reseller</h2>
    <p class="hint" style="margin:0 0 4px">They can then activate these cards themselves. Their shops stay theirs.</p>
    <label for="as_cards">Card number(s)</label>
    <input id="as_cards" name="cards" type="text" inputmode="numeric" placeholder="e.g. 0011-0015, 0036-0040" required>
    <label for="as_r">Reseller</label>
    <select id="as_r" name="reseller_id">${resellerOptions}<option value="0">Nobody (back to my own stock)</option></select>
    <p style="margin:16px 0 0"><button class="btn" type="submit">Give cards</button></p>
  </form>

  <form class="card" method="post" action="/admin/resellers/add">
    <h2>Add a reseller</h2>
    <div class="row2">
      <div><label for="r_name">Name</label><input id="r_name" name="name" type="text" maxlength="80" required placeholder="Ramesh Patil"></div>
      <div><label for="r_phone">Mobile (optional)</label><input id="r_phone" name="phone" type="tel" inputmode="tel" placeholder="98765 43210"></div>
    </div>
    <label for="r_user">Login ID</label><input id="r_user" name="username" type="text" required autocapitalize="none" spellcheck="false" placeholder="ramesh.pune" pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,29}">
    <p class="hint">A password is made for them automatically. You'll see it once, with a WhatsApp button to send it.</p>
    <p style="margin:16px 0 0"><button class="btn" type="submit">Add reseller</button></p>
  </form>` : "";

  return adminShell("Review cards · Dashboard", `
  ${msg ? `<p class="msg" role="status">${esc(msg)}</p>` : ""}
  ${err ? `<p class="err" role="alert">${esc(err)}</p>` : ""}
  <section class="stats" aria-label="Summary">
    <div><b>${cards.length}</b><span>cards</span></div><div><b>${active}</b><span>active</span></div>
    <div><b>${cards.length - active}</b><span>on shelf</span></div><div><b>${scans}</b><span>total scans</span></div>
  </section>

  <form class="card" id="activate" method="post" action="/admin/activate">
    <h2>Activate cards for a shop</h2>
    <label for="cards">Card number(s)</label>
    <input id="cards" name="cards" type="text" inputmode="numeric" placeholder="e.g. 0003   or   0003, 0004   or   0003-0005" required>
    <label>Shop</label>
    <div class="choice">
      <label><input type="radio" name="shop_mode" value="new" checked> New shop</label>
      <label><input type="radio" name="shop_mode" value="existing" ${shops.length ? "" : "disabled"}> Existing shop</label>
    </div>
    <div id="newShop">
      <label for="link">Shop's Google Maps share link</label>
      <input id="link" name="link" type="url" placeholder="https://maps.app.goo.gl/…">
      <p class="hint">Google Maps app → the shop → Share → Copy link. An "Ask for reviews" link (g.page/r/…) also works.</p>
      <label for="name">Shop name (optional, read from the link)</label>
      <input id="name" name="name" type="text" maxlength="80">
    </div>
    <div id="oldShop" hidden>
      <label for="shop_id">Choose shop</label>
      <select id="shop_id" name="shop_id">${shopOptions}</select>
    </div>
    ${owner ? `<label>Product</label>
    <div class="choice">
      <label><input type="radio" name="product" value="B" checked> Ready-made page (B)</label>
      <label><input type="radio" name="product" value="C"> Custom page (C)</label>
    </div>
    <div id="cPage" hidden><label for="page_url">Custom page link</label><input id="page_url" name="page_url" type="url" placeholder="https://client-review.thegrowthstep.workers.dev/"></div>` : `<input type="hidden" name="product" value="B">`}
    <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" name="reassign"> Move these cards even if they're active for another shop</label>
    <p style="margin:16px 0 0"><button class="btn" type="submit">Activate</button></p>
  </form>

  <section class="card"><h2>${owner ? "Cards" : "Your cards"}</h2><div class="tbl"><table>
    <thead><tr><th>Card</th><th>Status</th><th>Shop</th>${owner ? "<th>Reseller</th>" : ""}<th>Product</th><th>Scans</th><th></th></tr></thead>
    <tbody>${cardRows || `<tr><td colspan="7">${owner ? "No cards yet. Add some below." : "No cards yet. Ask The Growth Step to give you cards."}</td></tr>`}</tbody></table></div></section>

  <section class="card"><h2>${owner ? "Shops" : "Your shops"}</h2><div class="tbl"><table>
    <thead><tr><th>Shop</th><th>Product</th><th>Cards</th><th>Scans</th><th></th></tr></thead>
    <tbody>${shopRows || '<tr><td colspan="5">No shops yet. Activate a card above.</td></tr>'}</tbody></table></div></section>

  ${resellerSection}

  ${owner ? `<form class="card" method="post" action="/admin/cards/add">
    <h2>Add more cards</h2>
    <p class="hint" style="margin:0 0 8px">New cards get the next numbers. Print them with links like /c/0011.</p>
    <div class="copy"><input name="count" type="number" min="1" max="500" value="10" style="max-width:120px"><button class="btn" type="submit">Add cards</button></div>
  </form>` : ""}`,
  `(function(){var f=document.getElementById("activate");function sync(){var ex=f.shop_mode.value==="existing";document.getElementById("oldShop").hidden=!ex;document.getElementById("newShop").hidden=ex;document.getElementById("link").required=!ex;var cp=document.getElementById("cPage");if(cp)cp.hidden=f.product.value!=="C";}f.addEventListener("change",sync);sync();})();`, who);
}

export function adminResult({ title, shop, codes = [], setupUrl, origin, moved = [] }) {
  const wa = setupUrl ? `https://wa.me/?text=${encodeURIComponent(`Hi! Your review card is ready. Please add your shop details here (2 minutes): ${setupUrl}`)}` : "";
  return adminShell(title, `
  <section class="card">
    <h2>${esc(title)}</h2>
    <p><b>${esc(shop.name)}</b> · ${shop.product === "C" ? "Custom page (C)" : "Ready-made page (B)"}</p>
    ${moved.length ? `<p class="hint">Moved from another shop: ${moved.map(esc).join(", ")}</p>` : ""}
    ${codes.length ? `<p>Card links: ${codes.map((c) => `<a href="/c/${esc(c)}" target="_blank" rel="noopener">${esc(origin)}/c/${esc(c)}</a>`).join("<br>")}</p>` : ""}
    ${!shop.place_id && !shop.review_url ? `<p class="err">No Google link saved for this shop yet. Edit the shop and add its Place ID.</p>` : ""}
  </section>
  ${setupUrl ? `<section class="card">
    <h2>Send this to the shop owner</h2>
    <p class="hint" style="margin-top:0">They add their phone, WhatsApp, Instagram, Facebook and address. The link works for 14 days.</p>
    <div class="copy"><input id="su" type="text" readonly value="${esc(setupUrl)}"><button class="btn light" type="button" id="cp">Copy</button><a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Send on WhatsApp</a></div>
  </section>` : ""}
  <p><a class="btn light" href="/admin">Back to dashboard</a> <a class="btn light" href="/admin/shop/${shop.id}">Edit shop details myself</a></p>`,
  setupUrl ? `document.getElementById("cp").onclick=function(){var i=document.getElementById("su");i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(()=>this.textContent="Copied",()=>{document.execCommand&&document.execCommand("copy");this.textContent="Copied"})}` : "");
}

function shopFields(s, colors, admin) {
  const digits10 = (x) => String(x || "").replace(/\D/g, "").slice(-10);
  return `
    <label for="name">Shop name</label><input id="name" name="name" type="text" maxlength="80" required value="${esc(s.name)}">
    <div class="row2">
      <div><label for="phone">Mobile number</label><input id="phone" name="phone" type="tel" inputmode="tel" placeholder="98765 43210" value="${esc(digits10(s.phone))}"></div>
      <div><label for="whatsapp">WhatsApp number</label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" placeholder="Same as mobile? Tick below" value="${esc(digits10(s.whatsapp))}"></div>
    </div>
    <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" name="same_whatsapp" ${!s.whatsapp || s.whatsapp === s.phone ? "checked" : ""}> WhatsApp is the same as mobile</label>
    <div class="row2">
      <div><label for="instagram">Instagram (optional)</label><input id="instagram" name="instagram" type="text" placeholder="@yourshop" value="${esc(s.instagram ? "@" + s.instagram : "")}"></div>
      <div><label for="facebook">Facebook page (optional)</label><input id="facebook" name="facebook" type="text" placeholder="facebook.com/yourshop" value="${esc(s.facebook || "")}"></div>
    </div>
    <label for="address">Address (optional)</label><input id="address" name="address" type="text" maxlength="200" value="${esc(s.address)}">
    <label for="sells">What do you sell? (optional)</label><input id="sells" name="sells" type="text" maxlength="120" placeholder="e.g. Sarees, Suits, Dupattas" value="${esc(s.sells)}">
    <label>Page colour</label>
    <div class="swatches">${colors.map((c) => `<label style="background:${c}"><input type="radio" name="color" value="${c}" ${(s.color || colors[0]) === c ? "checked" : ""} aria-label="Colour ${c}"><span></span></label>`).join("")}</div>
    ${admin ? `
    <label>Product</label>
    <div class="choice">
      <label><input type="radio" name="product" value="B" ${s.product !== "C" ? "checked" : ""}> Ready-made page (B)</label>
      <label><input type="radio" name="product" value="C" ${s.product === "C" ? "checked" : ""}> Custom page (C)</label>
    </div>
    <label for="page_url">Custom page link (only for C)</label><input id="page_url" name="page_url" type="url" value="${esc(s.page_url)}">
    <label for="place_id">Google Place ID</label><input id="place_id" name="place_id" type="text" value="${esc(s.place_id)}">` : ""}`;
}

export function adminShopForm(s, colors, error = "", owner = true) {
  return adminShell(`Edit ${s.name}`, `<form class="card" method="post" action="/admin/shop/${s.id}">
    <h2>Edit shop</h2>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
    ${shopFields(s, colors, owner)}
    <p style="margin:18px 0 0"><button class="btn" type="submit">Save</button> <a class="btn light" href="/admin">Cancel</a></p></form>`);
}

export function setupForm(s, token, colors, error = "") {
  return page(`Set up ${s.name}`, `<div class="page" style="max-width:560px"><form class="card" method="post" action="/setup/${esc(token)}">
    <h2 style="font:700 22px Georgia,serif">Set up your review page</h2>
    <p class="hint" style="margin-top:0">Your Google review button is already connected. Add how customers can reach you. You can come back to this link to make changes for 14 days.</p>
    ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ""}
    ${shopFields(s, colors, false)}
    <p style="margin:18px 0 0"><button class="btn" type="submit" style="width:100%">Publish my page</button></p></form></div>`, { css: ADMIN_CSS });
}

export function setupDone(name, code) {
  return page("Your page is live", `<div class="wrap"><div class="box"><h1>Your page is live</h1><p>Thank you! Customers who tap or scan your card now see ${esc(name)}'s page.</p>${code ? `<p style="margin-top:16px"><a class="btn" href="/c/${esc(code)}">See my page</a></p>` : ""}</div></div>`, { css: SIMPLE_CSS + ADMIN_CSS });
}

export function qrPage(code, origin) {
  const link = `${origin}/c/${code}`;
  return adminShell(`QR for card ${code}`, `<section class="card" style="text-align:center">
    <h2>Card ${esc(code)}</h2>
    <img id="qr" src="/qr/${esc(code)}.svg" alt="QR code for card ${esc(code)}" width="260" height="260" style="max-width:100%;height:auto">
    <p class="hint">${esc(link)}</p>
    <p class="actions" style="justify-content:center"><a class="btn" href="/qr/${esc(code)}.svg" download="card-${esc(code)}-qr.svg">Download SVG</a><button class="btn light" type="button" id="png">Download PNG</button></p>
    <p class="hint">Same link as the printed card, so scans are counted and upgrades carry over. Use it on WhatsApp, Instagram or stickers.</p>
  </section>`,
  `document.getElementById("png").onclick=function(){var img=new Image();img.onload=function(){var c=document.createElement("canvas");c.width=c.height=1200;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,1200,1200);x.drawImage(img,0,0,1200,1200);var a=document.createElement("a");a.download="card-${esc(code)}-qr.png";a.href=c.toDataURL("image/png");a.click();};img.src="/qr/${esc(code)}.svg";};`);
}

export function resellerLoginPage({ name, phone, username, password, origin, isNew }) {
  const loginUrl = `${origin}/admin`;
  const text = `Hi ${name}, here is your login for The Growth Step review cards:\n\nLink: ${loginUrl}\nLogin ID: ${username}\nPassword: ${password}\n\nOpen the link, enter your login ID and password. You'll see your own cards and can activate them for shops.`;
  const digits = String(phone || "").replace(/\D/g, "");
  const wa = `https://wa.me/${digits ? "91" + digits.slice(-10) : ""}?text=${encodeURIComponent(text)}`;
  return adminShell(isNew ? "Reseller added" : "New password", `
  <section class="card">
    <h2>${isNew ? "Reseller added" : "New password made"}: ${esc(name)}</h2>
    <p class="hint" style="margin-top:0">Send these details to ${esc(name)} now. The password is shown only once. If it's lost, make a new one from the Resellers list.</p>
    <table style="min-width:0"><tbody>
      <tr><th>Login link</th><td><code>${esc(loginUrl)}</code></td></tr>
      <tr><th>Login ID</th><td><code>${esc(username)}</code></td></tr>
      <tr><th>Password</th><td><code style="font-size:16px">${esc(password)}</code></td></tr>
    </tbody></table>
    <p class="actions" style="margin-top:16px"><a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Send on WhatsApp</a>
      <button class="btn light" type="button" id="cp">Copy message</button></p>
    <textarea id="msgtext" readonly rows="7" style="margin-top:10px;width:100%;font:13px ui-monospace,Menlo,monospace">${esc(text)}</textarea>
  </section>
  <p><a class="btn light" href="/admin#resellers">Back to dashboard</a></p>`,
  `document.getElementById("cp").onclick=function(){var t=document.getElementById("msgtext");t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>this.textContent="Copied",()=>{document.execCommand&&document.execCommand("copy");this.textContent="Copied"})}`);
}
