import type { APIRoute } from 'astro';
import { site } from '../config';

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /404'];

  try {
    const origin = new URL(site.siteUrl).origin;
    lines.push(`Sitemap: ${origin}/sitemap-index.xml`);
  } catch {
    // Keep robots.txt valid until siteUrl is a real URL.
  }

  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
