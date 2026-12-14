export const SITE_NAME = 'Piko';
export const SITE_TITLE = 'Piko - Tap. Menu. Pay.';
export const SITE_DESCRIPTION =
  'Waterproof NFC & QR table blocks connected to a fast café page in Addis Ababa. Live menu prices, Ethiopian Orthodox fasting filters, one-tap Wi-Fi, Telebirr & CBE pay bill, and private guest feedback.';
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '') || 'https://piko.et';

export const PIKO_ORDER_PHONE_HREF = 'tel:+251936475555';
export const PIKO_ORDER_PHONE_DISPLAY = '+251 936 475 555';

export const PIKO_SETUP_FEE_ETB = 18_000;
export const PIKO_BLOCK_PRICE_ETB = 850;
export const PIKO_DEFAULT_TABLES = 15;
export const PIKO_MIN_TABLES = 1;
export const PIKO_MAX_TABLES = 100;
