import { useI18n } from '../i18n/I18nProvider.tsx';
import { localeForCountry } from '../i18n/countryMap.ts';
import { matchNavigator } from '../i18n/detectLocale.ts';
import { LOCALE_NAMES, LOCALES } from '../i18n/types.ts';
import { FitText } from './FitText.tsx';

export function LanguageList() {
  const { t, locale, mode, country, choose, chooseAuto } = useI18n();
  const byGeo = country ? localeForCountry(country) : null;
  const byNav = matchNavigator(navigator.languages ?? [navigator.language]) ?? 'en';
  const detected = byGeo
    ? t('lang.detected', { region: country, language: LOCALE_NAMES[byGeo] })
    : t('lang.unknown', { language: LOCALE_NAMES[byNav] });

  return (
    <div className="langs">
      <button className={`btn lang auto ${mode === 'auto' ? 'active' : 'pale'}`} aria-pressed={mode === 'auto'} onClick={chooseAuto}>
        <FitText text={t('lang.auto')} />
        <FitText text={detected} className="sub" />
      </button>
      {LOCALES.map((code) => (
        <button
          key={code}
          lang={code}
          className={`btn lang ${mode === 'manual' && locale === code ? 'active' : 'pale'}`}
          aria-pressed={mode === 'manual' && locale === code}
          onClick={() => choose(code)}
        >
          <FitText text={LOCALE_NAMES[code]} />
        </button>
      ))}
    </div>
  );
}
