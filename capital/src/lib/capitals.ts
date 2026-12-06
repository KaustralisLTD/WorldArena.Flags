import names from './capitalNames.json';
import type { Country } from './gameStore';
const localized = names as Record<string, Record<string, string>>;
export function capitalName(country: Country, language: string): string {
  const lang = language.split('-')[0];
  // Multi-capital countries retain every accepted capital from the catalog.
  if ((country.capital?.length || 0) > 1) return country.capital!.join(' / ');
  return localized[country.code]?.[lang] || country.capital?.join(' / ') || '';
}
export function capitalQuestion(language: string): string {
  const labels: Record<string,string> = {ru:'Какая столица у этой страны?',uk:'Яка столиця цієї країни?',en:'What is the capital of this country?',es:'¿Cuál es la capital de este país?',ca:'Quina és la capital d’aquest país?',zh:'这个国家的首都是哪里？',fr:'Quelle est la capitale de ce pays?',de:'Wie heißt die Hauptstadt dieses Landes?'};
  return labels[language.split('-')[0]] || labels.en;
}
