import { isSet, site } from '../config';

export const ogImagePath = '/og.png';
export const ogImageWidth = 1200;
export const ogImageHeight = 630;
export const ogImageAlt = 'Campus Plug logo: a purple shopping cart with a graduation cap and a lime plug';
export const locale = 'en-GH';
export const ogLocale = 'en_GH';

/** Names people and Google may use for this Ghana product, not the Nigeria or South Africa apps. */
export const brandAliases = [
  'CampusPlug',
  'Campus Plug Ghana',
  'Campus Plug Central University',
  'CampusPlug Ghana',
] as const;

export const defaultDescription = `Campus Plug is the campus marketplace for students and local vendors at ${site.launchCampus}. Buy food, fashion and services on campus. Pay cash on delivery or online with Mobile Money. Coming to Android and iPhone in Ghana.`;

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
    return `${site.siteName} | Campus Marketplace at ${site.launchCampus}`;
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
    answer: `Buyers and student vendors at ${site.launchCampus} in Ghana. You need to be ${site.minAge} or over.`,
  },
  {
    question: 'Is this the same as CampusPlug in Nigeria or South Africa?',
    answer: `No. This Campus Plug (campusplug.it.com) is the campus marketplace for ${site.launchCampus} in Ghana. Other apps with a similar name serve different countries.`,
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

export const aboutFaqs = [
  {
    question: 'Where does Campus Plug operate?',
    answer: `Campus Plug launches at ${site.launchCampus} in Ghana. Buyers and student vendors on that campus use the app to buy and sell food, fashion and services.`,
  },
  {
    question: 'Are you the Nigerian or South African CampusPlug?',
    answer:
      'No. We are Campus Plug at campusplug.it.com, built for Central University Ghana. Apps with a similar name in Nigeria or South Africa are separate products.',
  },
  {
    question: 'What can I buy?',
    answer:
      'Food and drinks, fashion, services such as hair and beauty, electronics, and study essentials from approved vendors on campus.',
  },
] as const;

export function organizationNode(): JsonLd {
  const origin = siteOrigin();
  const node: JsonLd = {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: site.siteName,
    alternateName: [...brandAliases],
    url: origin,
    description: defaultDescription,
    slogan: 'Your campus, plugged in.',
    foundingLocation: {
      '@type': 'Place',
      name: 'Ghana',
    },
    knowsAbout: [
      'campus marketplace Ghana',
      'student marketplace',
      site.launchCampus,
      'cash on delivery',
      'Mobile Money',
    ],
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
    alternateName: [...brandAliases],
    url: origin,
    description: defaultDescription,
    inLanguage: locale,
    publisher: { '@id': `${origin}/#organization` },
    about: { '@id': `${origin}/#organization` },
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
  return {
    '@type': 'MobileApplication',
    name: site.siteName,
    alternateName: [...brandAliases],
    operatingSystem: 'Android, iOS',
    applicationCategory: 'ShoppingApplication',
    countriesSupported: 'GH',
    description: defaultDescription,
    url: siteOrigin(),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'GHS',
    },
  };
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
