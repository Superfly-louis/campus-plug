# Campus Plug website

Static marketing, legal, and support site for the Campus Plug app. It is a separate Astro project in `website/` so it does not collide with the Expo app at the repo root.

Pages: `/`, `/privacy`, `/terms`, `/support`, `/delete-account`, and the 404 page.

## Setup

Use Node 22.23.4 or newer.

```sh
cd website
npm install
```

## Commands

```sh
npm run dev
npm run build
npm run preview
npm run check:placeholders
```

`npm run build` writes the site to `dist/`. `npm run check:placeholders` lists every remaining `PLACEHOLDER` string in `src/` and `public/`. The build still succeeds while placeholders are present.

## Where to edit content

- Contact details, legal name, commission wording, dates, and store links: `src/config.ts`
- Home page: `src/pages/index.astro`
- Privacy: `src/pages/privacy.astro`
- Terms: `src/pages/terms.astro`
- Support: `src/pages/support.astro`
- Delete account: `src/pages/delete-account.astro`
- Open legal questions: `docs/legal-review.md`

Unknown facts stay in `src/config.ts` as `PLACEHOLDER` strings until you fill them in.

## Photos

Add photographs and app screenshots to `src/assets/images/`. Use the exact file names below. Alt text lives in `src/content/imageAlts.ts`. Record source, licence, date, and consent in `docs/image-credits.md`.

| File | Ratio | Where it appears |
| --- | --- | --- |
| `hero.jpg` | 4:5 | Hero, loaded first |
| `cat-food.jpg` | 1:1 | Food and drinks tile |
| `cat-fashion.jpg` | 1:1 | Fashion and style tile |
| `cat-electronics.jpg` | 1:1 | Electronics and gadgets tile |
| `cat-services.jpg` | 1:1 | Services tile |
| `cat-study.jpg` | 1:1 | Study essentials tile |
| `step-browse.png` | about 9:19.5 | Browse step screenshot |
| `step-chat.png` | about 9:19.5 | Chat step screenshot |
| `step-order.png` | about 9:19.5 | Order step screenshot |
| `pay-cod.jpg` | 4:3 | Cash on delivery |
| `pay-online.jpg` | 4:3 | Pay online |
| `vendors.jpg` | 4:3 | Vendor section |
| `safety.jpg` | 3:2 | Trust and safety, hidden if missing |
| `promo-food.jpg` | 4:3 | Food promo |
| `cta-bg.jpg` | 2.5:1 | Closing band background, hidden if missing |
| `public/og.png` | 1200×630 | Open Graph share image |

If a file is missing, the page still builds. Category tiles fall back to the current icon. Pay, vendor, promo, safety, and closing-band photos stay hidden until the matching file is added. Other slots show a same-ratio placeholder. Keep each source file at or under 400 KB.

## Store links

When the apps are live, set the real URLs in `src/config.ts`:

```ts
stores: {
  android: 'https://play.google.com/store/apps/details?id=YOUR_PACKAGE',
  ios: 'https://apps.apple.com/app/idYOUR_APP_ID',
},
```

Leave a value as `null` to keep the “coming soon” button.

## Open Graph image

Put the share image at `public/og.png`. Use **1200×630**. You supply this file. The pages already point at `/og.png`.

## Deploy

See `docs/deploy.md`. Do not deploy until the placeholders are filled, `docs/legal-review.md` is answered, and `public/og.png` is in place.
