# Deploy

This site lives in `website/` inside the Campus Plug repo. The Expo app stays at the repo root. Set the host **root directory** to `website` so the build does not use the app `package.json`.

Nothing in this file deploys the site. Use it when you are ready.

## Shared build settings

| Setting | Value |
| --- | --- |
| Root directory | `website` |
| Node version | `22.23.4` or newer |
| Build command | `npm run build` |
| Output directory | `dist` |

`public/_headers` is copied into `dist/` and is read by both Cloudflare Pages and Netlify.

Fill `siteUrl` in `src/config.ts` with the real `https://` address before the production build. Until that value is a real URL, the sitemap is skipped and canonical tags stay off.

## Cloudflare Pages

1. In the Cloudflare dashboard, open **Workers & Pages**.
2. Create a Pages project and import the Campus Plug Git repository.
3. Set the production branch to the branch you will publish from.
4. Set **Root directory** to `website`.
5. Set **Build command** to `npm run build`.
6. Set **Build output directory** to `dist`.
7. If the build image Node version is below 22.23.4, set the environment variable `NODE_VERSION` to `22.23.4`.
8. Save and deploy. Confirm the `*.pages.dev` URL loads `/`, `/privacy`, `/terms`, `/support`, and `/delete-account`.

### Custom domain on Cloudflare Pages

1. Open the Pages project, then **Custom domains**, then **Set up a custom domain**.
2. Add the domain in the Pages dashboard first. A CNAME alone is not enough.
3. Apex domain, for example `example.com`: add the domain as a Cloudflare zone and point the registrar nameservers to the Cloudflare nameservers shown for that zone. Cloudflare then creates the Pages record.
4. Subdomain, for example `www.example.com`, when DNS is not on Cloudflare: add a CNAME.

| Type | Name | Content |
| --- | --- | --- |
| `CNAME` | `www` | `<YOUR_SITE>.pages.dev` |

5. If the zone already uses Cloudflare DNS, confirm the record Cloudflare offers. It should be a CNAME to `<YOUR_SITE>.pages.dev`.
6. Wait until the custom domain status is active.

## Netlify

1. In Netlify, add a new project and import the Campus Plug Git repository.
2. Set **Base directory** to `website`.
3. Set **Build command** to `npm run build`.
4. Set **Publish directory** to `dist`.
5. Set the environment variable `NODE_VERSION` to `22.23.4` if the site is not already on that version or newer.
6. Deploy. Confirm the `*.netlify.app` URL loads the five public pages.

### Custom domain on Netlify

1. Open **Domain management**, add the custom domain, and wait for **Pending DNS verification**. Use the values Netlify shows there if they differ from the table below.
2. Subdomain, including `www`: add a CNAME to the Netlify subdomain, for example `<YOUR_SITE>.netlify.app`.

| Type | Name | Content |
| --- | --- | --- |
| `CNAME` | `www` | `<YOUR_SITE>.netlify.app` |

3. Apex domain: prefer an ALIAS, ANAME, or flattened CNAME to `apex-loadbalancer.netlify.com`. If the DNS host cannot do that, add an A record to `75.2.60.5`.
4. If you add the apex or `www`, Netlify also adds the other. Configure both.
5. DNS can take up to a day to propagate.

| Type | Name | Content |
| --- | --- | --- |
| `ALIAS` / `ANAME` / flattened `CNAME` | `@` | `apex-loadbalancer.netlify.com` |
| `A` | `@` | `75.2.60.5` |

## HTTPS check

1. Open `https://` plus the custom domain.
2. Confirm the browser shows a valid certificate for that domain.
3. Open `http://` plus the same domain and confirm it redirects to HTTPS.
4. Repeat for both the apex and `www` if both are in use.

## Pre-launch checklist

- [ ] Every `PLACEHOLDER` in `src/config.ts` is filled, and `npm run check:placeholders` passes
- [ ] `stores.android` and `stores.ios` are real store URLs, or left `null` on purpose
- [ ] `docs/legal-review.md` questions are answered and the legal pages are updated
- [ ] Lighthouse is run on mobile for `/`, `/privacy`, `/terms`, `/support`, and `/delete-account`
- [ ] Header, footer, mailto, and WhatsApp links are tested
- [ ] `public/og.png` is added at 1200×630
- [ ] Photos and screenshots are in `src/assets/images/` with the names and ratios in `README.md`
- [ ] `docs/image-credits.md` is filled in
- [ ] Each source image is at or under 400 KB, and the home page stays under 500 KB with every image present
- [ ] After `siteUrl` is set, rebuild and confirm `/sitemap-index.xml` exists
- [ ] The sitemap is submitted in Google Search Console
