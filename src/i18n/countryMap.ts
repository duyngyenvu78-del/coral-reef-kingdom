import type { Locale } from './types.ts';

const GROUPS: [Locale, string][] = [
  ['vi', 'VN'],
  ['ja', 'JP'],
  ['ko', 'KR'],
  ['zh-TW', 'TW HK MO'],
  ['zh-CN', 'CN SG'],
  ['th', 'TH'],
  ['id', 'ID'],
  ['fr', 'FR BE LU MC'],
  ['de', 'DE AT LI'],
  ['es', 'ES MX AR CO CL PE'],
  ['pt', 'BR PT AO MZ'],
  ['en', 'US GB AU CA NZ PH MY'],
];

export const COUNTRY_LOCALE: Readonly<Record<string, Locale>> = Object.fromEntries(
  GROUPS.flatMap(([locale, codes]) => codes.split(' ').map((c) => [c, locale])),
);

export const localeForCountry = (country: string): Locale | null => COUNTRY_LOCALE[country.toUpperCase()] ?? null;
