import { AppLanguage, SearchKind } from '../models/cbs.models';

/** Suggested searches per kind, shown on the home page. Each one gives results at CBS. */
export const POPULAR_TOPICS: Record<SearchKind, Record<AppLanguage, string[]>> = {
  data: {
    nl: ['Huizenprijzen', 'Inflatie', 'Bevolking', 'Zonne-energie', 'Werkloosheid'],
    en: ['House prices', 'Inflation', 'Population', 'Energy', 'Unemployment']
  },
  news: {
    nl: ['Woningmarkt', 'Inflatie', 'Arbeidsmarkt', 'Energie', 'Gezondheid', 'Asiel', 'Stikstof', 'Armoede'],
    en: ['Housing', 'Inflation', 'Labour market', 'Energy', 'Health', 'Asylum', 'Nitrogen', 'Poverty']
  },
  definitions: {
    nl: ['Inflatie', 'Koopkracht', 'Bruto binnenlands product', 'Handelsbalans', 'Werkloze beroepsbevolking', 'Armoede', 'Besteedbaar inkomen', 'Migratiesaldo'],
    en: ['Inflation', 'Purchasing power', 'Gross domestic product', 'Trade balance', 'Unemployed', 'Poverty', 'Disposable income', 'Net migration']
  },
  calendar: {
    nl: ['Inflatie', 'Koopwoningen', 'Economische groei', 'Faillissementen', 'Consumentenprijzen', 'Consumentenvertrouwen'],
    en: ['Inflation', 'House prices', 'Economic growth', 'Bankruptcies', 'Consumer prices', 'Consumer confidence']
  }
};
