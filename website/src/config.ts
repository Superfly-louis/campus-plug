export const site = {
  siteName: 'Campus Plug',
  siteUrl: 'https://campusplug.it.com',
  legalName: '[PLACEHOLDER: registered business name]',
  legalAddress: '[PLACEHOLDER: address]',
  supportEmail: '[PLACEHOLDER: support email]',
  whatsappNumber: '[PLACEHOLDER: number in international format]',
  launchCampus: 'Central University Ghana',
  stores: {
    android: null,
    ios: null,
  },
  commissionText: '[PLACEHOLDER: commission wording]',
  lastUpdated: '23 December 2026',
  deleteAccountPath: 'Profile, then Settings, then Delete account',
  minAge: 18,
  dataProtectionStatus: '[PLACEHOLDER: registered or registering with the Data Protection Commission]',
  hostingRegion: '[PLACEHOLDER: Supabase hosting region]',
  emailProvider: '[PLACEHOLDER: email provider for sign-up codes]',
  supportResponseTime: '[PLACEHOLDER: e.g. within 24 hours]',
  deletionTimeline: '[PLACEHOLDER: e.g. within 30 days]',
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
