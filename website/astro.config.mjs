// @ts-check
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { site } from './src/config.ts';
import { lastModifiedIso } from './src/lib/seo.ts';

function publicSite() {
  try {
    return new URL(site.siteUrl).origin;
  } catch {
    return undefined;
  }
}

export default defineConfig({
  output: 'static',
  // The CSP only allows script files, so never inline them into the page.
  vite: { build: { assetsInlineLimit: 0 } },
  site: publicSite(),
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('schema.json'),
      serialize(item) {
        const path = new URL(item.url).pathname;
        const lastmod = lastModifiedIso();
        if (lastmod) item.lastmod = lastmod;
        if (path === '/') item.priority = 1;
        else if (path.includes('campus-marketplace') || path.includes('central-university') || path.includes('about')) {
          item.priority = 0.9;
        } else item.priority = 0.7;
        return item;
      },
    }),
  ],
});
