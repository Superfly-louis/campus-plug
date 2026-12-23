// @ts-check
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { site } from './src/config.ts';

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
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('schema.json'),
    }),
  ],
});
