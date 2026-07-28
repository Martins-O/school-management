export interface RegionContext {
  region: string;
  country: string;
  continent: string;
}

const REGION_MAP: Record<string, RegionContext> = {
  US: { region: 'iad1', country: 'US', continent: 'NA' },
  GB: { region: 'lhr1', country: 'GB', continent: 'EU' },
  DE: { region: 'lhr1', country: 'DE', continent: 'EU' },
  FR: { region: 'lhr1', country: 'FR', continent: 'EU' },
  NG: { region: 'lhr1', country: 'NG', continent: 'AF' },
  KE: { region: 'lhr1', country: 'KE', continent: 'AF' },
  ZA: { region: 'lhr1', country: 'ZA', continent: 'AF' },
  SG: { region: 'sin1', country: 'SG', continent: 'AS' },
  IN: { region: 'sin1', country: 'IN', continent: 'AS' },
  JP: { region: 'sin1', country: 'JP', continent: 'AS' },
  AU: { region: 'sin1', country: 'AU', continent: 'OC' },
};

const DEFAULT_REGION: RegionContext = {
  region: 'iad1',
  country: 'US',
  continent: 'NA',
};

export function detectRegion(headers: Headers): RegionContext {
  const country = headers.get('x-vercel-ip-country');

  if (country && REGION_MAP[country]) {
    return REGION_MAP[country];
  }

  if (country) {
    return {
      region: 'iad1',
      country,
      continent: guessContinent(country),
    };
  }

  const acceptLanguage = headers.get('accept-language');
  if (acceptLanguage) {
    const lang = acceptLanguage.split(',')[0]?.split('-')[0]?.trim();
    if (lang) {
      const countryFromLang = languageToCountry(lang);
      if (countryFromLang && REGION_MAP[countryFromLang]) {
        return REGION_MAP[countryFromLang];
      }
    }
  }

  return DEFAULT_REGION;
}

function guessContinent(countryCode: string): string {
  const europe = ['GB', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'CH', 'SE', 'NO', 'DK', 'FI', 'PL', 'CZ', 'PT', 'IE', 'RO', 'HU', 'BG', 'HR', 'SK', 'SI', 'LT', 'LV', 'EE', 'LU', 'MT', 'CY', 'GR'];
  const africa = ['NG', 'KE', 'ZA', 'GH', 'ET', 'TZ', 'UG', 'EG', 'MA', 'TN', 'DZ', 'CM', 'CI', 'SN', 'ML', 'BF', 'NE', 'TD', 'MG', 'MZ', 'ZW', 'ZM', 'BW', 'NA', 'RW', 'BI'];
  const asia = ['SG', 'IN', 'JP', 'CN', 'KR', 'TH', 'VN', 'MY', 'ID', 'PH', 'TW', 'HK', 'AE', 'SA', 'QA', 'BH', 'KW', 'OM', 'IL', 'TR', 'PK', 'BD', 'LK', 'NP', 'MM', 'KH', 'LA'];
  const oceania = ['AU', 'NZ', 'FJ', 'PG'];

  if (europe.includes(countryCode)) return 'EU';
  if (africa.includes(countryCode)) return 'AF';
  if (asia.includes(countryCode)) return 'AS';
  if (oceania.includes(countryCode)) return 'OC';
  return 'NA';
}

function languageToCountry(lang: string): string | null {
  const map: Record<string, string> = {
    en: 'US',
    de: 'DE',
    fr: 'FR',
    es: 'ES',
    it: 'IT',
    pt: 'PT',
    nl: 'NL',
    ja: 'JP',
    ko: 'KR',
    zh: 'CN',
    th: 'TH',
    vi: 'VN',
    ms: 'MY',
    id: 'ID',
    hi: 'IN',
    ar: 'SA',
    sw: 'KE',
    yo: 'NG',
    ig: 'NG',
    ha: 'NG',
  };
  return map[lang] ?? null;
}
