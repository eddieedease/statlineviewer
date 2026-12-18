import { Injectable, signal, computed } from '@angular/core';
import { AppLanguage } from '../models/cbs.models';

type TranslationDict = Record<string, string>;

const NL: TranslationDict = {
  'app.subtitle': 'CBS Open Data Verkenner',
  'app.liveBadge': 'Live CBS OData API',
  'app.sourceCredit': 'Bron: CBS Open Data (StatLine)',
  'app.backHome': 'Terug naar thema’s',
  'app.step1': 'Thema',
  'app.step2': 'Dataset',
  'app.step3': 'Samenstellen',
  'app.step4': 'Resultaat',
  'app.step1.desc': 'Kies onderwerp',
  'app.step2.desc': 'Kies tabel',
  'app.step3.desc': 'Kies cijfers & filters',
  'app.step4.desc': 'Grafiek & export',

  'home.eyebrow': 'Nederlandse overheidsdata, helder gemaakt',
  'home.title': 'Zoek in alles van het CBS',
  'home.lead': 'Geen ingewikkelde StatLine-tabellen of codes. Kies een thema, klik een dataset aan en bekijk direct interactieve grafieken die je met één klik exporteert.',
  'home.searchButton': 'Zoeken',
  'home.popular.data': 'Direct beginnen met populaire vragen',
  'home.popular.news': 'Populaire nieuwsonderwerpen',
  'home.popular.definitions': 'Veelgebruikte begrippen',
  'home.popular.calendar': 'Populaire publicaties',
  'home.themesTitle': 'Blader op CBS-thema',
  'home.subthemesCount': 'subthema’s',
  'home.exploreTheme': 'Open thema',
  'home.loadingThemes': 'CBS-thema’s laden vanaf opendata.cbs.nl...',
  'home.errorThemes': 'Kon de CBS-thema’s niet ophalen. Controleer je internetverbinding of probeer opnieuw.',
  'home.retry': 'Opnieuw proberen',
  'home.browseMapDatasets': 'Datasets met kaart',

  'search.kindLabel': 'Waar wil je in zoeken?',
  'search.kind.data': 'Cijfers en thema’s',
  'search.kind.news': 'Nieuws',
  'search.kind.definitions': 'Begrippen',
  'search.kind.calendar': 'Kalender',
  'search.placeholder.data': 'Zoek cijfers, bijv. huizenprijzen, inflatie, bevolking...',
  'search.placeholder.news': 'Zoek nieuws en zie wanneer het speelde, bijv. stikstof...',
  'search.placeholder.definitions': 'Zoek een begrip, bijv. handelsbalans...',
  'search.placeholder.calendar': 'Zoek geplande publicaties, bijv. inflatie...',

  'news.title': 'Laatste CBS-nieuws',
  'news.all': 'Al het nieuws',
  'news.heading': 'CBS-nieuws door de jaren heen',
  'news.about': 'Nieuws over',
  'news.error': 'Het CBS-nieuws kon niet worden geladen.',
  'news.empty': 'Er zijn nu geen nieuwsberichten.',
  'news.noMatches': 'Geen nieuwsberichten gevonden. Probeer een kortere of andere zoekterm.',
  'news.loadingArchive': 'Het nieuwsarchief wordt geladen. Dit duurt een paar seconden.',
  'news.summary': '{count} berichten, van {first} tot {last}',
  'news.summaryOne': '1 bericht, op {last}',
  'news.perYear': 'Aantal berichten per jaar',
  'news.perMonth': 'Aantal berichten per maand in {year}',
  'news.year': 'Jaar',
  'news.allYears': 'Alle jaren',
  'news.more': 'Meer tonen',
  'news.archiveNote': 'Nieuwsberichten gaan bij het CBS terug tot {news}, achtergrondartikelen tot {background}. Er wordt gezocht in titels, thema’s en trefwoorden, en bij nieuws ook in samenvattingen.',
  'news.kind': 'Soort',
  'news.kind.all': 'Alles',
  'news.kind.news': 'Nieuws',
  'news.kind.background': 'Achtergrond',
  'news.loadingOlder': 'Oudere artikelen worden geladen...',
  'news.olderError': 'De oudere artikelen konden niet worden geladen.',
  'article.noText': 'Het CBS levert van dit artikel geen tekst aan.',

  'article.loading': 'Het artikel wordt geladen...',
  'article.error': 'Het artikel kon niet worden geladen.',
  'article.notFound': 'Dit artikel is niet beschikbaar in de viewer.',
  'article.figureUnavailable': 'Deze afbeelding is niet beschikbaar: het CBS levert er geen cijfers bij.',
  'article.source': 'Bron: Centraal Bureau voor de Statistiek (CBS), CC BY 4.0. Grafieken opnieuw getekend door StatLineViewer.',
  'article.more': 'Meer over dit onderwerp',

  'definitions.heading': 'CBS-begrippen uitgelegd',
  'definitions.count': '{count} begrippen',
  'definitions.loading': 'Laden...',
  'definitions.error': 'De begrippen konden niet worden geladen.',
  'definitions.empty': 'Geen begrippen gevonden.',
  'definitions.noText': 'Voor dit begrip is geen uitleg beschikbaar.',
  'definitions.findData': 'Zoek cijfers',
  'definitions.findNews': 'Zoek nieuws',

  'calendar.heading': 'Publicatiekalender',
  'calendar.soon': 'Binnenkort bij het CBS',
  'calendar.all': 'Hele kalender',
  'calendar.about': 'periode:',
  'calendar.count': '{count} geplande publicaties',
  'calendar.loading': 'De kalender wordt geladen...',
  'calendar.error': 'De kalender kon niet worden geladen.',
  'calendar.empty': 'Geen geplande publicaties gevonden.',

  'export.print': 'Print of PDF',

  'datasets.backToThemes': 'Alle thema’s',
  'datasets.searchResultsFor': 'Zoekresultaten voor',
  'datasets.mapCatalogTitle': 'Datasets met interactieve kaart',
  'datasets.onlyWithMap': 'Alleen met kaart',
  'datasets.mapBadge': 'Kaart',
  'datasets.openOnMap': 'Direct openen op de Nederlandkaart',
  'datasets.showAllTables': 'Toon alle tabellen',
  'datasets.subthemesLabel': 'Verfijn op subthema',
  'datasets.allInTheme': 'Alles in dit thema',
  'datasets.filterPlaceholder': 'Filter deze lijst op titel of onderwerp...',
  'datasets.onlyActive': 'Alleen actuele tabellen',
  'datasets.includeDiscontinued': 'Toon ook stopgezette tabellen',
  'datasets.countFound': 'tabellen gevonden',
  'datasets.period': 'Periode',
  'datasets.frequency': 'Frequentie',
  'datasets.updated': 'Bijgewerkt',
  'datasets.statusActive': 'Actueel',
  'datasets.statusStopped': 'Stopgezet',
  'datasets.openDataset': 'Bekijk cijfers',
  'datasets.loading': 'Beschikbare CBS-tabellen ophalen...',
  'datasets.emptyTitle': 'Geen tabellen gevonden',
  'datasets.emptyDesc': 'Probeer een ander subthema, een ruimere zoekterm of schakel stopgezette tabellen in.',
  'datasets.clearSearch': 'Zoekopdracht wissen',
  'datasets.showingCap': 'Eerste {shown} van {total} tabellen getoond — verfijn met het zoekveld of een subthema.',

  'studio.loadingMeta': 'Structuur en keuzelijsten van deze CBS-tabel worden geladen...',
  'studio.loadingData': 'Cijfers ophalen bij het CBS...',
  'studio.configTitle': 'Stel je vraag samen',
  'studio.configSubtitle': 'Kies wat je wilt meten en verfijn op periode of kenmerk',
  'studio.stepA': 'A. Wat wil je meten?',
  'studio.stepA.hint': 'Kies 1 tot 5 cijfers (onderwerpen)',
  'studio.stepB': 'B. Verfijn op kenmerken',
  'studio.stepB.hint': 'Kies perioden, regio’s of categorieën',
  'studio.stepC': 'C. Grafiek-indeling',
  'studio.stepC.hint': 'Bepaal wat op de horizontale as en in de legenda staat',
  'studio.searchTopics': 'Zoek onderwerp...',
  'studio.searchOptions': 'Zoek in {count} opties...',
  'studio.selectedCount': 'geselecteerd',
  'studio.xAxis': 'Horizontale as (X-as)',
  'studio.seriesBy': 'Vergelijk per (lijnen / staven)',
  'studio.seriesTopics': 'Gekozen onderwerpen',
  'studio.preset5y': 'Laatste 5 jaar',
  'studio.preset10y': 'Laatste 10 jaar',
  'studio.preset25y': 'Laatste 25 jaar',
  'studio.presetAllYears': 'Alle jaren',
  'studio.presetLatest12': 'Laatste 12 perioden',
  'studio.onlyTotal': 'Alleen Totaal',
  'studio.selectTop5': 'Eerste 5',
  'studio.clearToFirst': 'Reset',
  'studio.applyQuery': 'Cijfers bijwerken',
  'studio.autoApplied': 'Grafiek past zich automatisch aan',
  'studio.cellBudget': 'Geschatte omvang',
  'studio.cells': 'cellen',
  'studio.cellWarning': 'CBS laat maximaal 10.000 cellen per aanvraag toe. Verklein je selectie iets voor het beste resultaat.',
  'studio.tabChart': 'Grafiek',
  'studio.tabTable': 'Tabel',
  'studio.tabInfo': 'Toelichting & Bron',
  'studio.chartLine': 'Lijn',
  'studio.chartBar': 'Staaf',
  'studio.chartArea': 'Vlak',
  'studio.chartStacked': 'Gestapeld',
  'studio.chartDonut': 'Donut',
  'studio.chartMap': 'Kaart',
  'studio.mapUnavailableTooltip': 'Deze dataset bevat geen Nederlandse regionale indeling (zoals provincies of gemeenten).',
  'studio.mapLevelLabel': 'Regio-indeling',
  'studio.mapLevelProvinces': 'Provincies',
  'studio.mapLevelCorop': 'COROP',
  'studio.mapLevelMunicipalities': 'Gemeenten',
  'studio.mapLevelLandsdelen': 'Landsdelen',
  'studio.mapResetZoom': 'Reset zoom',
  'studio.mapZoomHint': 'Scroll om in te zoomen • Sleep om te pannen • Klik op een stip',
  'studio.mapDotsShown': 'regio’s',
  'studio.mapClickPromptTitle': 'Klik op een stip op de kaart',
  'studio.mapClickPromptDesc': 'Bekijk direct het cijfer, de ranglijst, de trend door de tijd en vergelijk regio’s met elkaar.',
  'studio.mapTopRegions': 'Hoogste waarden',
  'studio.mapVsAverage': 't.o.v. gemiddelde',
  'studio.mapTrendOverTime': 'Ontwikkeling in selectie',
  'studio.mapViewTrend': 'Bekijk volledige trendgrafiek',
  'studio.mapAddCompare': '+ Toevoegen aan vergelijking',
  'studio.mapInCompare': '✓ In vergelijking',
  'studio.mapCompareTray': 'Vergelijking',
  'studio.mapCompareInChart': 'Vergelijk {count} regio’s in grafiek',
  'studio.mapClearSelection': 'Selectie wissen',
  'studio.kpiLowest': 'Laagste waarde',
  'studio.kpiSpread': 'Verschil hoog–laag',
  'studio.exportPng': 'PNG',
  'studio.exportSvg': 'SVG',
  'studio.exportCsv': 'CSV',
  'studio.exportExcel': 'Excel',
  'studio.shareLink': 'Deel link',
  'studio.linkCopied': 'Link gekopieerd!',
  'studio.kpiLatest': 'Laatste waarde',
  'studio.kpiChange': 'Verandering in selectie',
  'studio.kpiHighest': 'Hoogste waarde',
  'studio.kpiAverage': 'Gemiddelde',
  'studio.noDataTitle': 'Geen cijfers beschikbaar voor deze combinatie',
  'studio.noDataDesc': 'Het CBS heeft voor deze exacte combinatie van filters geen waarden gepubliceerd. Probeer een ruimere periode of een ander kenmerk.',
  'studio.tableSearch': 'Filter rijen in tabel...',
  'studio.showCodes': 'Toon CBS-codes',
  'studio.rowsCount': 'rijen',
  'studio.whatMeans': 'Toelichting',
  'studio.hideConfig': 'Paneel inklappen',
  'studio.showConfig': 'Filters aanpassen',
  'studio.topicDefaultGroup': 'Onderwerpen',
  'studio.errorFetch': 'Het ophalen van de CBS-gegevens is mislukt. Probeer een kleinere selectie of probeer het opnieuw.',
  'studio.largeDimNote': 'Toont eerste {shown} overeenkomsten van {total} — typ om te zoeken.',
  'studio.donutNote': 'Donut toont de verdeling voor de laatste categorie of geselecteerde uitsplitsing.'
};

const EN: TranslationDict = {
  'app.subtitle': 'CBS Open Data Explorer',
  'app.liveBadge': 'Live CBS OData API',
  'app.sourceCredit': 'Source: Statistics Netherlands (CBS StatLine)',
  'app.backHome': 'Back to themes',
  'app.step1': 'Theme',
  'app.step2': 'Dataset',
  'app.step3': 'Configure',
  'app.step4': 'Visualize',
  'app.step1.desc': 'Pick a topic',
  'app.step2.desc': 'Pick a table',
  'app.step3.desc': 'Select metrics & filters',
  'app.step4.desc': 'Charts & export',

  'home.eyebrow': 'Dutch public statistics, made effortless',
  'home.title': 'Search everything from CBS',
  'home.lead': 'Skip raw StatLine tables and cryptic codes. Pick a theme, open a dataset, and explore interactive charts ready to export in one click.',
  'home.searchButton': 'Search',
  'home.popular.data': 'Start with popular questions',
  'home.popular.news': 'Popular news topics',
  'home.popular.definitions': 'Frequently used terms',
  'home.popular.calendar': 'Popular releases',
  'home.themesTitle': 'Browse by CBS theme',
  'home.subthemesCount': 'sub-themes',
  'home.exploreTheme': 'Explore theme',
  'home.loadingThemes': 'Loading CBS themes from opendata.cbs.nl...',
  'home.errorThemes': 'Could not fetch CBS themes. Please check your connection and try again.',
  'home.retry': 'Try again',
  'home.browseMapDatasets': 'Datasets with map',

  'search.kindLabel': 'What do you want to search?',
  'search.kind.data': 'Data and themes',
  'search.kind.news': 'News',
  'search.kind.definitions': 'Definitions',
  'search.kind.calendar': 'Calendar',
  'search.placeholder.data': 'Search data, e.g. house prices, inflation, population...',
  'search.placeholder.news': 'Search news and see when it came up, e.g. nitrogen...',
  'search.placeholder.definitions': 'Search a term, e.g. trade balance...',
  'search.placeholder.calendar': 'Search planned releases, e.g. inflation...',

  'news.title': 'Latest CBS news',
  'news.all': 'All news',
  'news.heading': 'CBS news through the years',
  'news.about': 'News about',
  'news.error': 'CBS news could not be loaded.',
  'news.empty': 'There are no news items right now.',
  'news.noMatches': 'No news items found. Try a shorter or different search term.',
  'news.loadingArchive': 'Loading the news archive. This takes a few seconds.',
  'news.summary': '{count} items, from {first} to {last}',
  'news.summaryOne': '1 item, on {last}',
  'news.perYear': 'Number of items per year',
  'news.perMonth': 'Number of items per month in {year}',
  'news.year': 'Year',
  'news.allYears': 'All years',
  'news.more': 'Show more',
  'news.archiveNote': 'At CBS, news items go back to {news} and background articles to {background}. Titles, themes and keywords are searched, and for news also summaries.',
  'news.kind': 'Kind',
  'news.kind.all': 'All',
  'news.kind.news': 'News',
  'news.kind.background': 'Background',
  'news.loadingOlder': 'Loading older articles...',
  'news.olderError': 'The older articles could not be loaded.',
  'article.noText': 'CBS does not supply any text for this article.',

  'article.loading': 'Loading the article...',
  'article.error': 'The article could not be loaded.',
  'article.notFound': 'This article is not available in the viewer.',
  'article.figureUnavailable': 'This graphic is not available: CBS does not supply data for it.',
  'article.source': 'Source: Statistics Netherlands (CBS), CC BY 4.0. Charts redrawn by StatLineViewer.',
  'article.more': 'More on this topic',

  'definitions.heading': 'CBS terms explained',
  'definitions.count': '{count} terms',
  'definitions.loading': 'Loading...',
  'definitions.error': 'The definitions could not be loaded.',
  'definitions.empty': 'No terms found.',
  'definitions.noText': 'No explanation is available for this term.',
  'definitions.findData': 'Find data',
  'definitions.findNews': 'Find news',

  'calendar.heading': 'Release calendar',
  'calendar.soon': 'Coming up at CBS',
  'calendar.all': 'Full calendar',
  'calendar.about': 'period:',
  'calendar.count': '{count} planned releases',
  'calendar.loading': 'Loading the calendar...',
  'calendar.error': 'The calendar could not be loaded.',
  'calendar.empty': 'No planned releases found.',

  'export.print': 'Print or PDF',

  'datasets.backToThemes': 'All themes',
  'datasets.searchResultsFor': 'Search results for',
  'datasets.mapCatalogTitle': 'Datasets with interactive map',
  'datasets.onlyWithMap': 'With map only',
  'datasets.mapBadge': 'Map',
  'datasets.openOnMap': 'Open directly on the Netherlands map',
  'datasets.showAllTables': 'Show all tables',
  'datasets.subthemesLabel': 'Narrow by sub-theme',
  'datasets.allInTheme': 'All in this theme',
  'datasets.filterPlaceholder': 'Filter this list by title or keyword...',
  'datasets.onlyActive': 'Active datasets only',
  'datasets.includeDiscontinued': 'Include discontinued tables',
  'datasets.countFound': 'datasets found',
  'datasets.period': 'Period',
  'datasets.frequency': 'Frequency',
  'datasets.updated': 'Updated',
  'datasets.statusActive': 'Active',
  'datasets.statusStopped': 'Discontinued',
  'datasets.openDataset': 'Explore data',
  'datasets.loading': 'Fetching available CBS datasets...',
  'datasets.emptyTitle': 'No datasets found',
  'datasets.emptyDesc': 'Try a different sub-theme, a broader keyword, or include discontinued tables.',
  'datasets.clearSearch': 'Clear search',
  'datasets.showingCap': 'Showing first {shown} of {total} datasets — narrow down using the filter or a sub-theme.',

  'studio.loadingMeta': 'Loading dataset structure and filter options from CBS...',
  'studio.loadingData': 'Querying live figures from CBS...',
  'studio.configTitle': 'Build your query',
  'studio.configSubtitle': 'Choose what to measure and filter by period or dimension',
  'studio.stepA': 'A. What do you want to measure?',
  'studio.stepA.hint': 'Pick 1 to 5 indicators (topics)',
  'studio.stepB': 'B. Refine by dimensions',
  'studio.stepB.hint': 'Filter periods, regions, or categories',
  'studio.stepC': 'C. Chart layout',
  'studio.stepC.hint': 'Choose what appears on the horizontal axis and in the legend',
  'studio.searchTopics': 'Search indicators...',
  'studio.searchOptions': 'Search {count} options...',
  'studio.selectedCount': 'selected',
  'studio.xAxis': 'Horizontal axis (X-axis)',
  'studio.seriesBy': 'Compare across (lines / bars)',
  'studio.seriesTopics': 'Selected indicators',
  'studio.preset5y': 'Last 5 years',
  'studio.preset10y': 'Last 10 years',
  'studio.preset25y': 'Last 25 years',
  'studio.presetAllYears': 'All years',
  'studio.presetLatest12': 'Latest 12 periods',
  'studio.onlyTotal': 'Total only',
  'studio.selectTop5': 'First 5',
  'studio.clearToFirst': 'Reset',
  'studio.applyQuery': 'Update chart',
  'studio.autoApplied': 'Chart updates automatically',
  'studio.cellBudget': 'Estimated size',
  'studio.cells': 'cells',
  'studio.cellWarning': 'CBS allows up to 10,000 cells per request. Narrow your selection slightly for best results.',
  'studio.tabChart': 'Chart',
  'studio.tabTable': 'Table',
  'studio.tabInfo': 'About & Source',
  'studio.chartLine': 'Line',
  'studio.chartBar': 'Bar',
  'studio.chartArea': 'Area',
  'studio.chartStacked': 'Stacked',
  'studio.chartDonut': 'Donut',
  'studio.chartMap': 'Map',
  'studio.mapUnavailableTooltip': 'This dataset does not contain a Dutch regional breakdown (such as provinces or municipalities).',
  'studio.mapLevelLabel': 'Regional level',
  'studio.mapLevelProvinces': 'Provinces',
  'studio.mapLevelCorop': 'COROP',
  'studio.mapLevelMunicipalities': 'Municipalities',
  'studio.mapLevelLandsdelen': 'Regions (LD)',
  'studio.mapResetZoom': 'Reset zoom',
  'studio.mapZoomHint': 'Scroll to zoom • Drag to pan • Click any dot',
  'studio.mapDotsShown': 'regions',
  'studio.mapClickPromptTitle': 'Click a dot on the map',
  'studio.mapClickPromptDesc': 'Inspect regional figures, ranking, trend over time, and build a side-by-side comparison.',
  'studio.mapTopRegions': 'Highest values',
  'studio.mapVsAverage': 'vs. average',
  'studio.mapTrendOverTime': 'Trend in selection',
  'studio.mapViewTrend': 'Open full trend chart',
  'studio.mapAddCompare': '+ Add to comparison',
  'studio.mapInCompare': '✓ In comparison',
  'studio.mapCompareTray': 'Comparing',
  'studio.mapCompareInChart': 'Compare {count} regions in chart',
  'studio.mapClearSelection': 'Clear selection',
  'studio.kpiLowest': 'Lowest value',
  'studio.kpiSpread': 'High–low spread',
  'studio.exportPng': 'PNG',
  'studio.exportSvg': 'SVG',
  'studio.exportCsv': 'CSV',
  'studio.exportExcel': 'Excel',
  'studio.shareLink': 'Share link',
  'studio.linkCopied': 'Link copied!',
  'studio.kpiLatest': 'Latest value',
  'studio.kpiChange': 'Change over selection',
  'studio.kpiHighest': 'Peak value',
  'studio.kpiAverage': 'Average',
  'studio.noDataTitle': 'No figures available for this combination',
  'studio.noDataDesc': 'CBS has not published values for this exact filter combination. Try widening the time period or choosing another category.',
  'studio.tableSearch': 'Filter table rows...',
  'studio.showCodes': 'Show CBS codes',
  'studio.rowsCount': 'rows',
  'studio.whatMeans': 'Definition',
  'studio.hideConfig': 'Collapse panel',
  'studio.showConfig': 'Adjust filters',
  'studio.topicDefaultGroup': 'Indicators',
  'studio.errorFetch': 'Could not retrieve data from CBS. Try a smaller selection or retry.',
  'studio.largeDimNote': 'Showing first {shown} matches of {total} — type to search.',
  'studio.donutNote': 'Donut shows the breakdown for the latest category or selected split.'
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly storageKey = 'statlineviewer_lang';

  readonly lang = signal<AppLanguage>(this.loadInitialLanguage());
  readonly dict = computed<TranslationDict>(() => (this.lang() === 'nl' ? NL : EN));

  private loadInitialLanguage(): AppLanguage {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved === 'en' || saved === 'nl') {
        return saved;
      }
    } catch {
      // Ignore storage restrictions
    }
    return 'nl';
  }

  setLanguage(language: AppLanguage): void {
    this.lang.set(language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    try {
      localStorage.setItem(this.storageKey, language);
    } catch {
      // Ignore storage restrictions
    }
  }

  t(key: string, params?: Record<string, string | number>): string {
    let text = this.dict()[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  }

  formatNumber(value: number | null | undefined, decimals?: number): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return '—';
    }
    const locale = this.lang() === 'nl' ? 'nl-NL' : 'en-US';
    const options: Intl.NumberFormatOptions = {};
    if (typeof decimals === 'number' && decimals >= 0) {
      options.minimumFractionDigits = decimals;
      options.maximumFractionDigits = decimals;
    } else {
      options.maximumFractionDigits = 2;
    }
    return new Intl.NumberFormat(locale, options).format(value);
  }

  formatDate(isoDate?: string | null): string {
    if (!isoDate) return '—';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    const locale = this.lang() === 'nl' ? 'nl-NL' : 'en-GB';
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(d);
  }
}
