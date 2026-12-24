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
        item.priority = path === '/' ? 1 : 0.7;
        return item;
      },
    }),
  ],
});
