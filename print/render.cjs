// Makes the print files for a batch of cards, in both colour versions (white and black).
//   node print/render.cjs 1 10      -> cards 0001-0010
//   node print/render.cjs 11 100    -> cards 0011-0100
// Output: print/out/Review-Cards-<from>-<to>/ (PDFs, previews, CSV, README) plus a .zip next to it.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");

const from = +process.argv[2] || 1, to = +process.argv[3] || from + 9;
const BASE = process.env.CARD_BASE || "https://go.thegrowthstep.workers.dev/c/";
const pad = (n) => String(n).padStart(4, "0");
const name = `Review-Cards-${pad(from)}-${pad(to)}`;
const OUT = path.join(__dirname, "out", name);
const card = "file://" + path.join(__dirname, "card.html");

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  const THEMES = ["white", "black"];
  for (const t of THEMES) for (const d of ["print-exact-4x4in", "print-with-3mm-bleed", "preview-png"]) fs.mkdirSync(path.join(OUT, t, d), { recursive: true });
  const browser = await chromium.launch();
  const rows = [["Card", "Link for QR and NFC"]];
  for (let i = from; i <= to; i++) {
    const code = pad(i);
    for (const t of THEMES) for (const bleed of [false, true]) {
      const p = await browser.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 3 });
      await p.goto(`${card}?code=${code}&theme=${t}&base=${encodeURIComponent(BASE)}${bleed ? "&bleed=1" : ""}`);
      await p.waitForSelector("svg#qr path, svg#qr rect");
      await p.evaluate(() => document.fonts.ready);
      const file = bleed ? `print-with-3mm-bleed/card-${code}-${t}-bleed.pdf` : `print-exact-4x4in/card-${code}-${t}.pdf`;
      await p.pdf({ path: path.join(OUT, t, file), printBackground: true, preferCSSPageSize: true });
      if (!bleed) await p.locator("#card").screenshot({ path: path.join(OUT, t, `preview-png/card-${code}-${t}.png`) });
      await p.close();
    }
    rows.push([code, BASE + code]);
    process.stdout.write(code + " ");
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, "NFC-and-QR-links.csv"), rows.map((r) => r.join(",")).join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "README-for-manufacturer.txt"), `REVIEW CARDS ${pad(from)} TO ${pad(to)}  (${to - from + 1} cards)

COLOUR
  Two versions of the same design are included: "white" and "black" folders.
  Print the version we ordered. Do not mix them up.

SIZE
  Card: 4 x 4 inch (101.6 x 101.6 mm).
  "print-exact-4x4in"   : final size, no bleed.
  "print-with-3mm-bleed": 107.6 x 107.6 mm, 3 mm bleed on every side. Trim to 101.6 mm.
  Please use the bleed files if your printer needs bleed.

QR CODE
  The QR code is already printed in each file. Do NOT replace it and do NOT make a new
  (dynamic) QR code. Every card has its own number and its own QR.

NFC TAG  (NTAG213 or NTAG215, round 20-22 mm)
  Place it behind the phone picture ("Tap with NFC"), centred about 33 mm from the
  left edge and 64 mm from the top of the 101.6 mm card.
  Write ONE link per card, as a URL (NDEF URI) record. The links are in NFC-and-QR-links.csv.
  Card No. ${pad(from)} -> ${BASE}${pad(from)}
  ...
  Card No. ${pad(to)} -> ${BASE}${pad(to)}
  The card number is printed small at the bottom right ("No. ${pad(from)}"). The NFC link MUST match it.
  After writing, LOCK the tags (make them read-only) so nobody can change them.

CHECK
  Scan the QR and tap the NFC on each card: both must open the same link ending with
  the card's number.
`);
  // One file with all cards, one card per page (needs pdfunite from poppler-utils; skipped if missing).
  const n = to - from + 1;
  for (const t of THEMES) for (const [dir, tag] of [["print-exact-4x4in", "exact-4x4in"], ["print-with-3mm-bleed", "with-3mm-bleed"]]) {
    const files = fs.readdirSync(path.join(OUT, t, dir)).sort().map((f) => path.join(OUT, t, dir, f));
    try { execFileSync("pdfunite", [...files, path.join(OUT, t, `ALL-${n}-cards-${t}-${tag}.pdf`)]); }
    catch { console.log(`\n(pdfunite not found, skipped ALL-${n}-cards-${t}-${tag}.pdf)`); }
  }
  const zip = path.join(__dirname, "out", name + ".zip");
  fs.rmSync(zip, { force: true });
  execFileSync("zip", ["-qr", zip, name], { cwd: path.join(__dirname, "out") });
  console.log("\nDone:", zip);
})();
