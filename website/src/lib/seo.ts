import { isSet, site } from '../config';

export const ogImagePath = '/og.png';
export const ogImageWidth = 1200;
export const ogImageHeight = 630;
export const ogImageAlt = 'Campus Plug logo: a purple shopping cart with a graduation cap and a lime plug';
export const locale = 'en-GH';
export const ogLocale = 'en_GH';

export const defaultDescription = `Buy and sell food, fashion and services from student vendors at ${site.launchCampus}. Cash on delivery or online. Coming to Android and iPhone.`;

export type JsonLd = Record<string, unknown>;

export function siteOrigin(): string {
  return new URL(site.siteUrl).origin;
}

export function absoluteUrl(path = '/'): string {
  return new URL(path, `${siteOrigin()}/`).href;
}

export function lastModifiedIso(): string | undefined {
  const date = new Date(site.lastUpdated);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
}

export function pageTitle(title: string): string {
  if (title === site.siteName) {
    return `${site.siteName} | Marketplace at ${site.launchCampus}`;
  }
  return title.includes(site.siteName) ? title : `${title} · ${site.siteName}`;
}

export function canonicalHref(pathname: string): string | null {
  try {
    const url = new URL(pathname, `${siteOrigin()}/`);
    if (url.pathname.includes('404')) return null;
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    return url.href;
  } catch {
    return null;
  }
}

export const homeFaqs = [
  {
    question: 'Who can use Campus Plug?',
    answer: `Buyers and student vendors at ${site.launchCampus}. You need to be ${site.minAge} or over.`,
  },
  {
    question: 'How do I become a vendor?',
    answer: 'Apply, get approved by our team, then list your products and start selling.',
  },
  {
    question: 'How do payments work?',
    answer:
      'Pay cash when you meet the vendor, or pay online through Paystack with mobile money or card after the vendor accepts your order.',
  },
  {
    question: 'Is my data safe?',
    answer: 'The Privacy Policy explains what the app collects and how it is used.',
  },
  {
    question: 'How do I delete my account?',
    answer: `In the app, go to ${site.deleteAccountPath}. The delete account page explains what is removed.`,
  },
] as const;

export const supportFaqs = [
  {
    question: 'How do I pay?',
    answer:
      'Pay cash when you meet the vendor, or pay online through Paystack with mobile money or card after the vendor accepts the order.',
  },
  {
    question: 'Can I cancel a paid order in the app?',
    answer: 'No. Once an order is paid, contact support. Refunds are handled case by case.',
  },
  {
    question: 'When can I sell?',
    answer: 'After you apply and our team approves your shop. You can then list products and start selling.',
  },
  {
    question: 'How do online payments reach me?',
    answer: 'Online payments are settled to the vendor through Paystack.',
  },
] as const;

export function organizationNode(): JsonLd {
  const origin = siteOrigin();
  const node: JsonLd = {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: site.siteName,
    url: origin,
    description: defaultDescription,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/logo.png'),
    },
    image: absoluteUrl(ogImagePath),
    areaServed: [
      { '@type': 'Country', name: 'Ghana' },
      { '@type': 'Place', name: site.launchCampus },
    ],
  };
  if (isSet(site.legalName)) node.legalName = site.legalName;
  if (isSet(site.supportEmail)) node.email = site.supportEmail;
  if (isSet(site.legalAddress)) {
    node.address = {
      '@type': 'PostalAddress',
      streetAddress: site.legalAddress,
      addressCountry: 'GH',
    };
  }
  return node;
}

export function websiteNode(): JsonLd {
  const origin = siteOrigin();
  return {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: site.siteName,
    url: origin,
    description: defaultDescription,
    inLanguage: locale,
    publisher: { '@id': `${origin}/#organization` },
  };
}

export function webPageNode(opts: { url: string; title: string; description: string }): JsonLd {
  const origin = siteOrigin();
  const node: JsonLd = {
    '@type': 'WebPage',
    '@id': `${opts.url}#webpage`,
    url: opts.url,
    name: opts.title,
    description: opts.description,
    inLanguage: locale,
    isPartOf: { '@id': `${origin}/#website` },
    about: { '@id': `${origin}/#organization` },
    primaryImageOfPage: absoluteUrl(ogImagePath),
  };
  const modified = lastModifiedIso();
  if (modified) node.dateModified = modified;
  return node;
}

export function breadcrumbNode(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqNode(faqs: readonly { question: string; answer: string }[]): JsonLd {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function mobileAppNode(): JsonLd {
  const node: JsonLd = {
    '@type': 'MobileApplication',
    name: site.siteName,
    operatingSystem: 'Android, iOS',
    applicationCategory: 'ShoppingApplication',
    description: defaultDescription,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'GHS',
    },
  };
  return node;
}

export function graphJsonLd(nodes: JsonLd[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': nodes,
  });
}

export function defaultGraph(): JsonLd[] {
  return [organizationNode(), websiteNode()];
}
