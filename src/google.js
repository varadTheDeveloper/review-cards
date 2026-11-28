// Turns a Google Maps link (or a Place ID, or an "Ask for reviews" link) into
// what a card needs: the shop's Place ID, name, and review link.

const SHORT_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|share\.google|g\.co|g\.page)$/i;

// Google listing id "0x...:0x..." -> Place ID "ChIJ..." (protobuf of two fixed64s, base64url)
export function toPlaceId(listingId) {
  const [a, b] = listingId.split(":").map((h) => BigInt(h));
  const buf = new Uint8Array(20);
  const dv = new DataView(buf.buffer);
  buf.set([0x0a, 0x12, 0x09]);
  dv.setBigUint64(3, a, true);
  buf[11] = 0x11;
  dv.setBigUint64(12, b, true);
  let s = "";
  for (const x of buf) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromText(text) {
  let t = text;
  try { t = decodeURIComponent(text); } catch { /* keep as is */ }
  const pid = t.match(/placeid=(ChIJ[\w-]{10,})/) || t.match(/(?:^|[^\w])(ChIJ[\w-]{10,})/);
  if (pid) return { placeId: pid[1] };
  const fid = t.match(/0x[0-9a-f]{6,16}:0x[0-9a-f]{6,16}/i);
  if (fid) {
    let name = (t.match(/\/place\/([^/?]+)/) || [])[1] || "";
    name = name.replace(/\+/g, " ").trim();
    // "Flat No. 1, Renuka Stamps, B-Wing, ..." -> pick the part that looks like a business name
    const parts = name.split(",").map((x) => x.trim()).filter(Boolean);
    const pick = parts.find((p) => !/^(flat|shop|plot|s\.?\s*no|sr\.?\s*no|no\.|\d)/i.test(p)) || parts[0] || "";
    return { placeId: toPlaceId(fid[0].toLowerCase()), name: pick.slice(0, 80) };
  }
  return null;
}

export async function resolveGoogleLink(input) {
  const text = String(input || "").trim();
  if (!text) return { error: "Paste the shop's Google Maps share link." };

  // "Ask for reviews" links (g.page/r/.../review) already open the review box.
  if (/^https:\/\/g\.page\/r\/[\w-]+\/review/i.test(text)) return { reviewUrl: text.split(/\s/)[0] };

  const direct = fromText(text);
  if (direct) return direct;

  let url;
  try { url = new URL(text.match(/https?:\/\/\S+/)?.[0] || text); } catch { return { error: "That doesn't look like a link. Copy it from Google Maps → the shop → Share." }; }
  if (/google\.[a-z.]+$/i.test(url.hostname) && url.pathname.startsWith("/search")) {
    return { error: "That's a Google Search link, which doesn't contain the shop. Open the Google Maps app → the shop → Share → Copy link." };
  }
  if (!SHORT_HOSTS.test(url.hostname)) return { error: "Please paste a Google Maps share link (maps.app.goo.gl/…)." };

  // Follow the short link's redirects (only read the Location headers).
  let next = url.toString();
  for (let hop = 0; hop < 5; hop++) {
    let res;
    try {
      res = await fetch(next, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile" } });
    } catch {
      return { error: "Couldn't open that link right now. Try again, or paste the full link from your browser's address bar." };
    }
    const loc = res.headers.get("Location");
    if (!loc) break;
    next = new URL(loc, next).toString();
    const found = fromText(next);
    if (found) return found;
  }
  if (/google\.[a-z.]+\/search/.test(next)) {
    return { error: "That link leads to Google Search, not the shop. Use the Google Maps app → the shop → Share → Copy link." };
  }
  return { error: "Couldn't find the shop in that link. Use the Google Maps app → the shop → Share → Copy link." };
}

export function reviewLink(shop) {
  if (shop.review_url) return shop.review_url;
  if (shop.place_id) return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(shop.place_id)}`;
  return "";
}

export function directionsLink(shop) {
  if (!shop.place_id) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.name || "Shop")}&query_place_id=${encodeURIComponent(shop.place_id)}`;
}
