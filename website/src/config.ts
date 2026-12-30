export const site = {
  siteName: 'Campus Plug',
  siteUrl: 'https://campusplug.it.com',
  legalName: 'Kanamitie Louis Batsa',
  legalAddress: 'Oyibi-Dodowa road, Accra, Greater Accra Region, Ghana',
  supportEmail: 'kanamitielouis@gmail.com',
  whatsappNumber: '233545053627',
  launchCampus: 'Central University Ghana',
  stores: {
    android: null,
    ios: null,
  },
  commissionText:
    'Platform commission and Paystack fees come out of the vendor online payout. Cash on delivery orders do not take a cut at meetup.',
  lastUpdated: '30 December 2026',
  deleteAccountPath: 'Profile, then Settings, then Delete account',
  minAge: 18,
  dataProtectionStatus: 'registering with the Data Protection Commission',
  hostingRegion: 'AWS (Supabase cloud)',
  emailProvider: 'Supabase Auth',
  supportResponseTime: 'within 24 hours',
  deletionTimeline: 'within 30 days',
} as const;

/** False while a value is still a bracketed stand-in, so marketing pages can leave it out. */
export function isSet(value: string | null): value is string {
  return Boolean(value) && !value!.startsWith('[');
}

export const sellHref = isSet(site.whatsappNumber)
  ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent("Hi, I'd like to sell on Campus Plug")}`
  : isSet(site.supportEmail)
    ? `mailto:${site.supportEmail}?subject=${encodeURIComponent('Sell on Campus Plug')}`
    : '/support';
