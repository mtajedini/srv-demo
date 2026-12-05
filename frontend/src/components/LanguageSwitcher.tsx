import { useI18n } from "../i18n/i18n";
import { LOCALES } from "../i18n/translations";

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  return (
    <select
      className="lang-switch"
      aria-label="Language"
      value={locale}
      onChange={(e) => setLocale(e.target.value as typeof locale)}
    >
      {LOCALES.map((item) => (
        <option key={item.code} value={item.code}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
