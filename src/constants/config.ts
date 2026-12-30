const siteOrigin = 'https://campusplug.it.com';

/** Opens the public support page when EXPO_PUBLIC_SUPPORT_URL is unset. */
export const SUPPORT_URL = process.env.EXPO_PUBLIC_SUPPORT_URL?.trim() || `${siteOrigin}/support/`;

export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || `${siteOrigin}/privacy/`;

export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL?.trim() || `${siteOrigin}/terms/`;

/** Cedis amount shown on the verify button. The Paystack plan is the amount that is charged. */
export const VERIFICATION_FEE_GHS = process.env.EXPO_PUBLIC_VERIFICATION_FEE_GHS ?? '';

/** Empty until a shop is chosen for the Explore featured card. */
export const FEATURED_VENDOR_ID = '';
