import { createI18n } from "ziran/i18n/i18n";
import { languageCodes } from "ziran/i18n/languages";
import { dayOrdinal, weekday } from "ziran/time/calendar";
import { isoDate } from "./calendar";
import en from "./i18n/en.txt";
import de from "./i18n/de.txt";
import es from "./i18n/es.txt";
import fr from "./i18n/fr.txt";
import pt from "./i18n/pt.txt";
import cs from "./i18n/cs.txt";
import ru from "./i18n/ru.txt";
import ja from "./i18n/ja.txt";
import ko from "./i18n/ko.txt";
import zh from "./i18n/zh.txt";
const catalogs: Record<string, string> = {
  en,
  de,
  es,
  fr,
  pt,
  cs,
  ru,
  ja,
  ko,
  zh,
};
export const t = createI18n(languageCodes.map((code) => catalogs[code] ?? en));
export function dateLabel(locale: number, date: number): string {
  return t(locale, "day" + weekday(dayOrdinal(date))) + ", " + isoDate(date);
}
