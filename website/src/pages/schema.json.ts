import type { APIRoute } from 'astro';
import { defaultGraph, graphJsonLd } from '../lib/seo';

export const GET: APIRoute = () => {
  return new Response(graphJsonLd(defaultGraph()), {
    headers: { 'Content-Type': 'application/ld+json; charset=utf-8' },
  });
};
