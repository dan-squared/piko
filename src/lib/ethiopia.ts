export interface EthiopianBankOption {
  value: string;
  label: string;
  short: string;
  logo?: string;
  popular?: boolean;
}

export const ETHIOPIAN_BANKS: ReadonlyArray<EthiopianBankOption> = [
  // Most popular first
  {
    value: 'telebirr',
    label: 'Telebirr',
    short: 'TB',
    logo: '/logos/banks/telebirr.svg',
    popular: true,
  },
  {
    value: 'cbe',
    label: 'Commercial Bank of Ethiopia (CBE)',
    short: 'CBE',
    logo: '/logos/banks/cbe.webp',
    popular: true,
  },
  {
    value: 'cbe_birr',
    label: 'CBE Birr',
    short: 'CB',
    logo: '/logos/banks/cbe_birr.svg',
    popular: true,
  },
  {
    value: 'boa',
    label: 'Bank of Abyssinia (BOA)',
    short: 'BOA',
    logo: '/logos/banks/boa.svg',
    popular: true,
  },
  {
    value: 'dashen',
    label: 'Dashen Bank',
    short: 'DB',
    logo: '/logos/banks/dashen.svg',
    popular: true,
  },
  {
    value: 'awash',
    label: 'Awash Bank',
    short: 'AW',
    logo: '/logos/banks/awash.svg',
    popular: true,
  },
  {
    value: 'coop',
    label: 'Cooperative Bank of Oromia (COOP)',
    short: 'COOP',
    logo: '/logos/banks/coop.svg',
    popular: true,
  },
  {
    value: 'mpesa',
    label: 'M-Pesa Ethiopia',
    short: 'MP',
    popular: true,
  },
  // Major Ethiopian banks & wallets
  {
    value: 'hibret',
    label: 'Hibret Bank',
    short: 'HB',
    logo: '/logos/banks/hibret.svg',
  },
  {
    value: 'zemen',
    label: 'Zemen Bank',
    short: 'ZB',
    logo: '/logos/banks/zemen.svg',
  },
  {
    value: 'oromia',
    label: 'Oromia Bank',
    short: 'OB',
    logo: '/logos/banks/oromia.webp',
  },
  {
    value: 'amhara',
    label: 'Amhara Bank',
    short: 'AM',
    logo: '/logos/banks/amhara.svg',
  },
  {
    value: 'amole',
    label: 'Amole (Dashen)',
    short: 'AML',
    logo: '/logos/banks/amole.webp',
  },
  {
    value: 'kacha',
    label: 'Kacha',
    short: 'KC',
    logo: '/logos/banks/kacha.svg',
  },
  { value: 'wegagen', label: 'Wegagen Bank', short: 'WB' },
  { value: 'nib', label: 'Nib International Bank', short: 'NIB' },
  { value: 'abay', label: 'Abay Bank', short: 'AB' },
  { value: 'enat', label: 'Enat Bank', short: 'EB' },
  { value: 'bunna', label: 'Bunna Bank', short: 'BB' },
  { value: 'berhan', label: 'Berhan Bank', short: 'BR' },
  { value: 'ahadu', label: 'Ahadu Bank', short: 'AH' },
  { value: 'lion', label: 'Lion International Bank', short: 'LB' },
  { value: 'addis', label: 'Addis International Bank', short: 'AD' },
  { value: 'tsehay', label: 'Tsehay Bank', short: 'TS' },
  { value: 'zamzam', label: 'ZamZam Bank', short: 'ZZ' },
  { value: 'hijra', label: 'Hijra Bank', short: 'HJ' },
  { value: 'other', label: 'Other Bank', short: 'ET' },
];

export const ETHIOPIAN_BANK_CODES = ETHIOPIAN_BANKS.map((b) => b.value);

export function getBankMeta(provider: string): EthiopianBankOption {
  return (
    ETHIOPIAN_BANKS.find((b) => b.value === provider) ?? {
      value: 'other',
      label: provider || 'Bank',
      short: 'ET',
    }
  );
}

export type SocialPlatform = 'instagram' | 'tiktok' | 'facebook' | 'website';

export const SOCIAL_PLATFORMS: ReadonlyArray<{
  value: SocialPlatform;
  label: string;
  placeholder: string;
}> = [
  { value: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourcafe' },
  { value: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourcafe' },
  { value: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourcafe' },
  { value: 'website', label: 'Website', placeholder: 'https://yourcafe.com' },
];

export function toTitleCase(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (!word) return '';
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export const INGREDIENT_MAX_CHARS = 24;
export const INGREDIENTS_MAX_COUNT = 8;
export const INGREDIENTS_TOTAL_MAX = 160;

export function capitalizeFirst(input: string): string {
  const clean = input.trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function parseIngredientsList(raw?: string): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    let formatted = capitalizeFirst(part);
    if (!formatted) continue;
    if (formatted.length > INGREDIENT_MAX_CHARS) {
      const cut = formatted.slice(0, INGREDIENT_MAX_CHARS);
      const lastSpace = cut.lastIndexOf(' ');
      formatted = (lastSpace > 10 ? cut.slice(0, lastSpace) : cut).trim();
    }
    const key = formatted.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(formatted);
    if (out.length >= INGREDIENTS_MAX_COUNT) break;
  }
  return out;
}

export function formatIngredients(raw: string): string {
  return parseIngredientsList(raw).join(', ');
}
