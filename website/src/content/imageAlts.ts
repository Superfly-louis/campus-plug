export const imageAlts = {
  hero: 'A student smiling at her phone with a takeaway cup in her other hand',
  'cat-food': 'A customer collecting a food order from a vendor',
  'cat-fashion': 'A student showing a dress on a hanger',
  'cat-electronics': 'A laptop, phone, and headphones on a desk',
  'cat-services': "A stylist braiding a customer's hair in a salon",
  'cat-study': 'Two students studying together on campus',
  'app-home': 'The Campus Plug home screen with search, categories, and popular vendors',
  'app-order': 'The Campus Plug order screen with a meeting place and payment choice',
  'pay-cod': 'A customer signing for a parcel at handover',
  'pay-online': 'A student paying online with a phone and card',
  vendors: 'A vendor taking a payment in a clothing shop',
  safety: 'Students talking together in a campus hall',
  'promo-food': 'A student on her phone at a cafe with coffee and cake',
  'cta-bg': 'Students greeting each other outside a campus building',
} as const;

export type PhotoName = keyof typeof imageAlts;
