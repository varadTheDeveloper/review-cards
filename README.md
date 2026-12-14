# review-cards

Ready-made review cards (Option B) by The Growth Step.

Every card is printed with a fixed link, `https://go.thegrowthstep.workers.dev/c/0001`, in both
the QR code and the NFC tag. Nothing on the card ever changes. When a card is sold, it is
connected to a shop in the admin page, and from then on it opens that shop's page.

- **Option B (ready-made):** opens a simple page: one big "Write a review" button that goes
  straight to Google's review box, plus WhatsApp, Call, Instagram, Facebook, Directions,
  and Save contact.
- **Option C (custom):** the card redirects to the shop's own custom page. A B card can be
  upgraded to C later without reprinting.
- A card that is not connected yet says "This card isn't set up yet".

## Daily use

1. Open `https://go.thegrowthstep.workers.dev/admin` and enter the PIN.
2. **Activate cards for a shop:** type the card number(s) (`0003`, `0003, 0004` or
   `0003-0005`), paste the shop's Google Maps share link (Maps app → shop → Share →
   Copy link), choose B or C, press Activate.
3. Press **Send on WhatsApp** to send the shop owner their setup link. They fill in their
   phone, WhatsApp, Instagram, Facebook, address and what they sell. The link works
   for 14 days; make a new one from the Shops list any time.
4. More cards for the same shop: activate more numbers and choose **Existing shop**.
5. **Back to shelf** disconnects a card so it can be sold again.
6. **QR** shows a card's QR code to download as SVG or PNG (for WhatsApp, Instagram,
   stickers). It is the same link as the printed card.

The admin locks for 15 minutes after 8 wrong PINs.

## Resellers

Resellers get their own login and only see and activate the cards you give them.

1. Admin → **Add a reseller**: name, mobile, login ID (e.g. `ramesh.pune`). A password is made
   automatically and shown once, with a **Send on WhatsApp** button (link, login ID, password).
2. Admin → **Give cards to a reseller**: e.g. `0011-0015, 0036-0040` → Ramesh. "Nobody" puts cards
   back in your own stock.
3. The reseller opens the same admin link, enters their **login ID + password** and can:
   activate their cards for a shop (Google Maps link), send the owner the setup link, edit their
   shops, put their cards back on the shelf and download QR codes.
   They can't see other cards or shops, add card numbers, make custom (C) pages or manage resellers.
4. **New password** makes a fresh one (the old one stops working). **Switch off** blocks the
   reseller at once; their cards keep working for customers.

The owner logs in with the Login ID field empty and the PIN.

Database change for existing installs: `npx wrangler d1 execute review-cards --remote --file=migrations/0002_resellers.sql`
(already applied to the live database on 14 Dec 2026).

## Printing a new batch

1. In admin → **Add more cards**, add e.g. 90 (cards 0011–0100 are created).
2. Make the print files:

   ```sh
   npm install
   npm install --no-save playwright && npx playwright install chromium   # first time only
   npm run print -- 11 100
   ```

   This writes `print/out/Review-Cards-0011-0100.zip` with exact 4×4 in PDFs, 3 mm bleed
   PDFs, one merged PDF of each kind, PNG previews, the NFC link list (CSV) and a README for
   the manufacturer, in two colour versions (white and black). The design is
   `print/card.html` ("Review & Connect", gold frame).

Tell the manufacturer: use the QR in the file as it is (no dynamic QR), write each card's own
link to its NFC tag (NTAG213/215), and lock the tags.

## Code

- `src/index.js` — routes, admin, owner setup, login, scan counting
- `src/pages.js` — all HTML pages
- `src/google.js` — reads the Place ID from a Google Maps link, makes review and directions links
- `schema.sql` — database tables (`shops`, `cards`, `auth_fails`)
- `print/` — card design and batch print script

Runs on Cloudflare Workers with a D1 database (free plan is plenty).

```sh
npm install
npx wrangler d1 execute review-cards --local --file=schema.sql   # once
printf 'ADMIN_PIN=12345678\nSESSION_SECRET=any-long-random-text\n' > .dev.vars
npm run dev                                                      # http://localhost:8787
npm run deploy
```

Secrets on Cloudflare: `ADMIN_PIN` and `SESSION_SECRET`
(`npx wrangler secret put ADMIN_PIN`). To change the PIN, run that command again.
