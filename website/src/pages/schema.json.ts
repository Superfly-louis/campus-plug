import type { APIRoute } from 'astro';
import { site } from '../config';

export const GET: APIRoute = () => {
  const body = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: site.siteName,
        legalName: site.legalName,
        email: site.supportEmail,
        url: site.siteUrl,
        address: site.legalAddress,
      },
      {
        '@type': 'WebSite',
        name: site.siteName,
        url: site.siteUrl,
      },
    ],
  };

  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/ld+json' },
  });
};
