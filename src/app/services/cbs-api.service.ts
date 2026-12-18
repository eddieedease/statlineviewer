import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  AppLanguage,
  CbsDataProperty,
  CbsDimensionItem,
  CbsDimensionMeta,
  CbsTableInfo,
  CbsTableSummary,
  CbsTableThemeLink,
  CbsTheme,
  ChartKind,
  DatasetMetadata,
  QuerySelection,
  QuickStartPreset,
  ThemeTreeNode,
  TopicGroupSection
} from '../models/cbs.models';

interface ODataResponse<T> {
  'odata.metadata'?: string;
  'odata.nextLink'?: string;
  value: T[];
}

const CATALOG_BASE = 'https://opendata.cbs.nl/ODataCatalog';
const API_BASE = 'https://opendata.cbs.nl/ODataApi/odata';

// Everyday Dutch & English terms mapped to official CBS statistical terminology
const SEARCH_PHRASE_SYNONYMS: Record<string, string[]> = {
  'house prices': ['house price', 'existing own homes', 'existing dwellings', 'sold dwellings', 'owner-occupied', 'purchase price'],
  'home prices': ['house price', 'existing own homes', 'existing dwellings', 'sold dwellings', 'owner-occupied'],
  'housing prices': ['house price', 'existing own homes', 'existing dwellings', 'purchase price'],
  'solar energy': ['solar', 'renewable electricity', 'renewable energy'],
  'zonne energie': ['zonnestroom', 'zonnepanelen', 'zonne-energie', 'hernieuwbare energie', 'hernieuwbare elektriciteit'],
  'elektrische auto': ['elektrisch', 'personenauto', 'motorvoertuig']
};

export const SEARCH_TERM_SYNONYMS: Record<string, string[]> = {
  huizenprijzen: ['huizenprij', 'koopwoning', 'verkoopprij', 'woningprijs', 'woningprijzen', 'woningwaarde'],
  huizenprijs: ['huizenprij', 'koopwoning', 'verkoopprij', 'woningprijs', 'woningwaarde'],
  woningprijzen: ['woningprij', 'koopwoning', 'verkoopprij', 'woningwaarde'],
  woningprijs: ['woningprij', 'koopwoning', 'verkoopprij', 'woningwaarde'],
  inflatie: ['inflatie', 'consumentenprij', 'cpi', 'hicp'],
  'zonne-energie': ['zonne-energie', 'zonnestroom', 'zonnepanelen', 'hernieuwbare energie', 'hernieuwbare elektriciteit'],
  zonneenergie: ['zonnestroom', 'zonnepanelen', 'hernieuwbare energie', 'hernieuwbare elektriciteit'],
  zonnepanelen: ['zonnepanelen', 'zonnestroom', 'hernieuwbare elektriciteit'],
  salaris: ['salaris', 'cao-lonen', 'beloning', 'loon', 'inkomen'],
  salarissen: ['salaris', 'cao-lonen', 'beloning', 'lonen', 'inkomen'],
  huurprijzen: ['huurverhoging', 'huurwoning', 'huurprijs', 'huren'],
  co2: ['co2', 'broeikasgas', 'emissie', 'uitstoot'],
  klimaat: ['klimaat', 'broeikasgas', 'emissie', 'co2', 'hernieuwbare energie'],
  inflation: ['inflation', 'consumer price', 'cpi', 'hicp'],
  solar: ['solar', 'renewable electricity', 'renewable energy'],
  salary: ['salary', 'wage', 'earnings', 'income'],
  wages: ['wage', 'earnings', 'compensation', 'income']
};

export const QUICK_START_PRESETS: QuickStartPreset[] = [
  {
    id: 'population',
    tableIdNl: '85496NED',
    tableIdEn: '85496ENG',
    tagNl: 'Bevolking',
    tagEn: 'Population',
    titleNl: 'Bevolkingsgroei van Nederland',
    titleEn: 'Population growth of the Netherlands',
    questionNl: 'Hoe ontwikkelt het aantal inwoners, geboorten en vergrijzing zich door de jaren heen?',
    questionEn: 'How have population size, births, and demographics evolved over time?',
    accent: 'cobalt'
  },
  {
    id: 'inflation',
    tableIdNl: '86141NED',
    tableIdEn: '86141ENG',
    tagNl: 'Prijzen & Inflatie',
    tagEn: 'Prices & Inflation',
    titleNl: 'Consumentenprijzen (CPI)',
    titleEn: 'Consumer Price Index (CPI)',
    questionNl: 'Hoeveel duurder zijn boodschappen, energie en wonen geworden?',
    questionEn: 'How have consumer prices and inflation changed across spending categories?',
    accent: 'ochre'
  },
  {
    id: 'housing',
    tableIdNl: '83625NED',
    tableIdEn: '83625ENG',
    tagNl: 'Bouwen & Wonen',
    tagEn: 'Housing',
    titleNl: 'Gemiddelde huizenprijzen per regio',
    titleEn: 'Average house prices by region',
    questionNl: 'Wat kost een bestaande koopwoning gemiddeld in Nederland en per provincie?',
    questionEn: 'What is the average purchase price of existing owner-occupied homes by region?',
    accent: 'polder',
    hasMap: true
  },
  {
    id: 'labour',
    tableIdNl: '85264NED',
    tableIdEn: '85264ENG',
    tagNl: 'Arbeidsmarkt',
    tagEn: 'Labour market',
    titleNl: 'Arbeidsdeelname & werkloosheid',
    titleEn: 'Labour participation & unemployment',
    questionNl: 'Welk deel van de beroepsbevolking werkt of zoekt werk in Nederland?',
    questionEn: 'What share of the Dutch labour force is employed or unemployed?',
    accent: 'cobalt'
  }
];

@Injectable({ providedIn: 'root' })
export class CbsApiService {
  private readonly http = inject(HttpClient);

  private readonly themeTreeCache = new Map<AppLanguage, Promise<ThemeTreeNode[]>>();
  private readonly catalogTablesCache = new Map<AppLanguage, Promise<CbsTableSummary[]>>();
  private readonly themeTableIdsCache = new Map<string, Promise<Set<string>>>();
  private readonly metadataCache = new Map<string, Promise<DatasetMetadata>>();

  isTableActive(table: Pick<CbsTableSummary, 'OutputStatus' | 'Frequency'>): boolean {
    const status = (table.OutputStatus || '').toLowerCase();
    const freq = (table.Frequency || '').toLowerCase();
    if (status === 'stopgezet' || status === 'discontinued') return false;
    if (freq === 'stopgezet' || freq === 'discontinued') return false;
    return true;
  }

  hasMapSupport(table: Pick<CbsTableSummary, 'GraphTypes'>): boolean {
    if (!table.GraphTypes) return false;
    return table.GraphTypes.split(',').some((t) => t.trim().toLowerCase() === 'map');
  }

  async getThemeTree(lang: AppLanguage): Promise<ThemeTreeNode[]> {
    const cached = this.themeTreeCache.get(lang);
    if (cached) return cached;

    const promise = (async () => {
      const filter = encodeURIComponent(`Catalog eq 'CBS' and Language eq '${lang}'`);
      const url = `${CATALOG_BASE}/Themes?$format=json&$filter=${filter}`;
      const themes = await this.fetchAllPages<CbsTheme>(url, 5);
      return this.buildThemeTree(themes);
    })();

    this.themeTreeCache.set(lang, promise);
    promise.catch(() => this.themeTreeCache.delete(lang));
    return promise;
  }

  async getCatalogTables(lang: AppLanguage): Promise<CbsTableSummary[]> {
    const cached = this.catalogTablesCache.get(lang);
    if (cached) return cached;

    const promise = (async () => {
      const filter = encodeURIComponent(`Catalog eq 'CBS' and Language eq '${lang}'`);
      const select =
        'ID,Identifier,Title,ShortTitle,Summary,Period,Frequency,Updated,OutputStatus,Language,Catalog,RecordCount,ColumnCount,GraphTypes,ReasonDelivery';
      const url = `${CATALOG_BASE}/Tables?$format=json&$filter=${filter}&$select=${select}`;
      const tables = await this.fetchAllPages<CbsTableSummary>(url, 10);
      // Sort newest updated first for better defaults
      return tables.sort((a, b) => (b.Updated || '').localeCompare(a.Updated || ''));
    })();

    this.catalogTablesCache.set(lang, promise);
    promise.catch(() => this.catalogTablesCache.delete(lang));
    return promise;
  }

  async getTablesForThemeNode(lang: AppLanguage, node: ThemeTreeNode): Promise<CbsTableSummary[]> {
    const [allTables, tableIdSet] = await Promise.all([
      this.getCatalogTables(lang),
      this.getTableIdentifiersForThemeIds(node.allDescendantIds)
    ]);
    return allTables.filter((t) => tableIdSet.has(t.Identifier));
  }

  async searchCatalogTables(lang: AppLanguage, query: string): Promise<CbsTableSummary[]> {
    const allTables = await this.getCatalogTables(lang);
    const normalized = query.toLowerCase().trim();
    if (!normalized) return [];

    const rawTerms = normalized.split(/\s+/).filter(Boolean);
    const phraseSyns = SEARCH_PHRASE_SYNONYMS[normalized];
    const termGroups: { raw: string; variants: string[] }[] = phraseSyns
      ? [{ raw: normalized, variants: [normalized, ...phraseSyns] }]
      : rawTerms.map((term) => ({
          raw: term,
          variants: SEARCH_TERM_SYNONYMS[term]
            ? [term, ...SEARCH_TERM_SYNONYMS[term]]
            : [term]
        }));

    const wantsCaribbean =
      normalized.includes('carib') ||
      normalized.includes('bonaire') ||
      normalized.includes('saba') ||
      normalized.includes('eustatius');

    return allTables
      .map((table) => {
        const title = (table.Title || '').toLowerCase();
        const shortTitle = (table.ShortTitle || '').toLowerCase();
        const summary = (table.Summary || '').toLowerCase();
        const id = (table.Identifier || '').toLowerCase();
        const combined = `${title} ${shortTitle} ${summary} ${id}`;

        const matchesAll = termGroups.every((group) =>
          group.variants.some((v) => combined.includes(v))
        );
        if (!matchesAll) return null;

        // Relevance scoring: exact ID > title match > shortTitle match > active > national before Caribbean
        let score = 0;
        if (id === rawTerms[0]) score += 100;
        if (termGroups.every((g) => g.variants.some((v) => title.includes(v)))) score += 40;
        if (rawTerms.every((t) => title.includes(t))) score += 12;
        if (termGroups.every((g) => g.variants.some((v) => shortTitle.includes(v)))) score += 15;
        if (this.isTableActive(table)) score += 20;
        if (
          !wantsCaribbean &&
          (title.includes('caribisch') || title.includes('caribbean'))
        ) {
          score -= 10;
        }
        return { table, score };
      })
      .filter((x): x is { table: CbsTableSummary; score: number } => x !== null)
      .sort((a, b) => b.score - a.score || (b.table.Updated || '').localeCompare(a.table.Updated || ''))
      .map((x) => x.table);
  }

  async getDatasetMetadata(tableId: string): Promise<DatasetMetadata> {
    const cached = this.metadataCache.get(tableId);
    if (cached) return cached;

    const promise = (async () => {
      const [infoRes, props] = await Promise.all([
        firstValueFrom(
          this.http.get<ODataResponse<CbsTableInfo>>(`${API_BASE}/${tableId}/TableInfos?$format=json`)
        ),
        this.fetchAllPages<CbsDataProperty>(`${API_BASE}/${tableId}/DataProperties?$format=json`, 5)
      ]);

      const tableInfo = infoRes.value?.[0];
      if (!tableInfo) {
        throw new Error(`CBS table "${tableId}" was not found.`);
      }

      const dimensionProps = props
        .filter((p) =>
          p.Type === 'Dimension' ||
          p.Type === 'TimeDimension' ||
          p.Type === 'GeoDimension' ||
          p.Type === 'GeoDetail'
        )
        .sort((a, b) => (a.Position ?? 999) - (b.Position ?? 999));

      const topics = props
        .filter((p) => p.Type === 'Topic')
        .sort((a, b) => (a.Position ?? 999) - (b.Position ?? 999));

      const numericTypes = new Set(['Integer', 'Long', 'Float', 'Double']);
      const numericTopics = topics.filter(
        (t) => !t.Datatype || numericTypes.has(t.Datatype)
      );

      const topicGroups = this.buildTopicGroups(props, numericTopics.length > 0 ? numericTopics : topics);

      // Load dimension option lists in parallel.
      // Fetch all items for TimeDimension, GeoDimension, and standard Dimensions (CBS returns up to 10,000 per page).
      // Only cap massive GeoDetail tables (e.g. 16,000+ neighborhoods), using $top=1001 to reliably detect truncation
      // since CBS OData v3 omits odata.nextLink whenever $top is present.
      const dimensions: CbsDimensionMeta[] = await Promise.all(
        dimensionProps.map(async (prop) => {
          const isTime = prop.Type === 'TimeDimension' || prop.Key === 'Perioden';
          const isGeo = prop.Type === 'GeoDimension' || prop.Type === 'GeoDetail';
          const isGeoDetail = prop.Type === 'GeoDetail';

          try {
            if (isGeoDetail) {
              const url = `${API_BASE}/${tableId}/${prop.Key}?$format=json&$top=1001`;
              // Neighbourhood lists hold 17,000+ areas, ordered per municipality. Fetch all
              // municipalities separately, or the map would only show the first few.
              const municipalitiesUrl =
                `${API_BASE}/${tableId}/${prop.Key}?$format=json&$filter=` +
                encodeURIComponent(`startswith(Key,'GM')`);
              const [res, municipalities] = await Promise.all([
                firstValueFrom(this.http.get<ODataResponse<CbsDimensionItem>>(url)),
                this.fetchAllPages<CbsDimensionItem>(municipalitiesUrl, 1).catch(() => [])
              ]);
              const raw = res.value || [];
              const truncated = raw.length > 1000 || Boolean(res['odata.nextLink']);
              const firstItems = truncated ? raw.slice(0, 1000) : raw;
              const known = new Set(firstItems.map((i) => i.Key));
              const items = [...firstItems, ...municipalities.filter((m) => !known.has(m.Key))];
              return {
                property: prop,
                items,
                isTime,
                isGeo,
                totalCount: items.length,
                truncated
              };
            }

            const url = `${API_BASE}/${tableId}/${prop.Key}?$format=json`;
            const { items, truncated } = await this.fetchPagesWithMeta<CbsDimensionItem>(url, 5);
            // Some tables list the newest period first; the viewer expects the newest one last
            if (isTime && items.length > 1 && items[0].Key > items[items.length - 1].Key) items.reverse();
            return {
              property: prop,
              items,
              isTime,
              isGeo,
              totalCount: items.length,
              truncated
            };
          } catch {
            return {
              property: prop,
              items: [],
              isTime,
              isGeo,
              totalCount: 0,
              truncated: false
            };
          }
        })
      );

      return {
        tableInfo,
        properties: props,
        topics,
        numericTopics: numericTopics.length > 0 ? numericTopics : topics,
        topicGroups,
        dimensions
      };
    })();

    this.metadataCache.set(tableId, promise);
    promise.catch(() => this.metadataCache.delete(tableId));
    return promise;
  }

  async searchDimensionItems(
    tableId: string,
    dimensionKey: string,
    searchText: string
  ): Promise<CbsDimensionItem[]> {
    const escaped = searchText.trim().toLowerCase().replace(/'/g, "''");
    if (!escaped) return [];
    const filter = encodeURIComponent(`substringof('${escaped}', tolower(Title))`);
    const url = `${API_BASE}/${tableId}/${dimensionKey}?$format=json&$filter=${filter}&$top=100`;
    const res = await firstValueFrom(this.http.get<ODataResponse<CbsDimensionItem>>(url));
    return res.value || [];
  }

  buildSmartDefaultSelection(metadata: DatasetMetadata): QuerySelection {
    const availableTopics = metadata.numericTopics.length > 0 ? metadata.numericTopics : metadata.topics;
    const primaryTopic = availableTopics[0];
    const selectedTopicKeys = primaryTopic ? [primaryTopic.Key] : [];

    const dimensionFilters: Record<string, string[]> = {};
    const timeDim = metadata.dimensions.find((d) => d.isTime);

    let xAxisDimensionKey = timeDim?.property.Key || metadata.dimensions[0]?.property.Key || '';

    for (const dim of metadata.dimensions) {
      if (dim.items.length === 0) {
        dimensionFilters[dim.property.Key] = [];
        continue;
      }

      if (dim.isTime) {
        // Prefer yearly periods (ending with JJ00) for crisp default trendlines
        const yearly = dim.items.filter((item) => item.Key.trim().endsWith('JJ00'));
        const pool = yearly.length >= 2 ? yearly : dim.items;
        const latest = pool.slice(-12);
        dimensionFilters[dim.property.Key] = latest.map((i) => i.Key);
      } else if (dim.property.Key === xAxisDimensionKey) {
        // No time dimension — pick up to 8 items for immediate visual comparison
        const nonTotal = dim.items.filter((i) => !this.isTotalLikeItem(i));
        const slice = (nonTotal.length >= 2 ? nonTotal : dim.items).slice(0, 8);
        dimensionFilters[dim.property.Key] = slice.map((i) => i.Key);
      } else {
        // Secondary dimension: pick the Total / Nederland item if present, else first item
        const totalItem = dim.items.find((i) => this.isTotalLikeItem(i)) || dim.items[0];
        dimensionFilters[dim.property.Key] = [totalItem.Key];
      }
    }

    const xCount = dimensionFilters[xAxisDimensionKey]?.length ?? 0;
    const chartType: ChartKind = timeDim && xCount >= 3 ? 'line' : 'bar';

    return {
      selectedTopicKeys,
      dimensionFilters,
      xAxisDimensionKey,
      seriesMode: 'topics',
      chartType
    };
  }

  estimateCellCount(selection: QuerySelection, metadata: DatasetMetadata): number {
    const topicCount = Math.max(1, selection.selectedTopicKeys.length);
    let combinations = 1;
    for (const dim of metadata.dimensions) {
      const selected = selection.dimensionFilters[dim.property.Key]?.length ?? 0;
      const effective = selected > 0 ? selected : Math.max(1, dim.items.length);
      combinations *= effective;
    }
    return combinations * topicCount;
  }

  async queryTypedDataSet(
    tableId: string,
    selection: QuerySelection,
    metadata: DatasetMetadata
  ): Promise<Record<string, unknown>[]> {
    const filterClauses: string[] = [];

    for (const dim of metadata.dimensions) {
      const keys = selection.dimensionFilters[dim.property.Key] || [];
      if (keys.length === 0) continue;
      // If user selected every single item of a non-truncated large dimension, skip filter clause to keep URL shorter
      if (!dim.truncated && keys.length === dim.items.length && dim.items.length > 40) {
        continue;
      }
      // Compact OData prefix filter for large CBS geo levels (e.g. all GM municipalities or CR COROP regions)
      if (dim.isGeo && keys.length > 25) {
        const prefixes = new Set(keys.map((k) => k.trim().slice(0, 2).toUpperCase()));
        if (prefixes.size === 1) {
          const prefix = Array.from(prefixes)[0];
          if (prefix === 'GM' || prefix === 'CR' || prefix === 'PV' || prefix === 'LD') {
            filterClauses.push(`startswith(${dim.property.Key},'${prefix}')`);
            continue;
          }
        }
      }
      const orClause = keys
        .map((k) => `${dim.property.Key} eq '${k.replace(/'/g, "''")}'`)
        .join(' or ');
      filterClauses.push(keys.length > 1 ? `(${orClause})` : orClause);
    }

    const selectFields = [
      ...metadata.dimensions.map((d) => d.property.Key),
      ...selection.selectedTopicKeys
    ];

    const params: string[] = ['$format=json'];
    if (selectFields.length > 0) {
      params.push(`$select=${encodeURIComponent(selectFields.join(','))}`);
    }
    if (filterClauses.length > 0) {
      params.push(`$filter=${encodeURIComponent(filterClauses.join(' and '))}`);
    }

    const url = `${API_BASE}/${tableId}/TypedDataSet?${params.join('&')}`;
    return this.fetchAllPages<Record<string, unknown>>(url, 4);
  }

  isTotalLikeItem(item: CbsDimensionItem): boolean {
    const k = item.Key.trim().toUpperCase();
    const t = (item.Title || '').trim().toLowerCase();
    return (
      k.startsWith('T00') ||
      k === 'NL01' ||
      k === 'NL00' ||
      t === 'totaal' ||
      t === 'total' ||
      t === 'nederland' ||
      t === 'the netherlands' ||
      t.startsWith('totaal ') ||
      t.startsWith('total ') ||
      t.includes('alle bestedingen') ||
      t.includes('all items')
    );
  }

  private async getTableIdentifiersForThemeIds(themeIds: number[]): Promise<Set<string>> {
    const cacheKey = [...themeIds].sort((a, b) => a - b).join(',');
    const cached = this.themeTableIdsCache.get(cacheKey);
    if (cached) return cached;

    const promise = (async () => {
      const chunkSize = 25;
      const chunks: number[][] = [];
      for (let i = 0; i < themeIds.length; i += chunkSize) {
        chunks.push(themeIds.slice(i, i + chunkSize));
      }

      const idSet = new Set<string>();
      await Promise.all(
        chunks.map(async (chunk) => {
          const filter = encodeURIComponent(chunk.map((id) => `ThemeID eq ${id}`).join(' or '));
          const url = `${CATALOG_BASE}/Tables_Themes?$format=json&$filter=${filter}&$select=TableIdentifier`;
          const rows = await this.fetchAllPages<Pick<CbsTableThemeLink, 'TableIdentifier'>>(url, 5);
          for (const row of rows) {
            if (row.TableIdentifier) {
              idSet.add(row.TableIdentifier);
            }
          }
        })
      );
      return idSet;
    })();

    this.themeTableIdsCache.set(cacheKey, promise);
    promise.catch(() => this.themeTableIdsCache.delete(cacheKey));
    return promise;
  }

  private buildThemeTree(themes: CbsTheme[]): ThemeTreeNode[] {
    const byParent = new Map<number | null, CbsTheme[]>();
    for (const theme of themes) {
      const parent = theme.ParentID ?? null;
      const list = byParent.get(parent) || [];
      list.push(theme);
      byParent.set(parent, list);
    }

    const buildNode = (theme: CbsTheme): ThemeTreeNode => {
      const childThemes = (byParent.get(theme.ID) || []).sort((a, b) =>
        a.Title.localeCompare(b.Title)
      );
      const children = childThemes.map(buildNode);
      const allDescendantIds = [
        theme.ID,
        ...children.flatMap((c) => c.allDescendantIds)
      ];
      return { theme, children, allDescendantIds };
    };

    const roots = (byParent.get(null) || []).sort((a, b) => a.Title.localeCompare(b.Title));
    return roots.map(buildNode);
  }

  private buildTopicGroups(
    allProps: CbsDataProperty[],
    topics: CbsDataProperty[]
  ): TopicGroupSection[] {
    const groupMap = new Map<number, CbsDataProperty>();
    for (const p of allProps) {
      if (p.Type === 'TopicGroup') {
        groupMap.set(p.ID, p);
      }
    }

    const getGroupPath = (groupId: number | null): string => {
      const parts: string[] = [];
      let current = groupId;
      let guard = 0;
      while (current !== null && groupMap.has(current) && guard < 8) {
        const g = groupMap.get(current)!;
        parts.unshift(g.Title.trim());
        current = g.ParentID ?? null;
        guard++;
      }
      return parts.join(' › ');
    };

    const grouped = new Map<number | null, TopicGroupSection>();
    for (const topic of topics) {
      const gid = topic.ParentID ?? null;
      let section = grouped.get(gid);
      if (!section) {
        const g = gid !== null ? groupMap.get(gid) : undefined;
        section = {
          id: gid,
          title: gid !== null ? getGroupPath(gid) : '',
          description: g?.Description || '',
          topics: []
        };
        grouped.set(gid, section);
      }
      section.topics.push(topic);
    }

    return Array.from(grouped.values());
  }

  private async fetchAllPages<T>(initialUrl: string, maxPages: number): Promise<T[]> {
    const { items } = await this.fetchPagesWithMeta<T>(initialUrl, maxPages);
    return items;
  }

  private async fetchPagesWithMeta<T>(
    initialUrl: string,
    maxPages: number
  ): Promise<{ items: T[]; truncated: boolean }> {
    const results: T[] = [];
    let nextUrl: string | undefined = initialUrl;
    let page = 0;

    while (nextUrl && page < maxPages) {
      const res: ODataResponse<T> = await firstValueFrom(this.http.get<ODataResponse<T>>(nextUrl));
      if (Array.isArray(res.value)) {
        results.push(...res.value);
      }
      nextUrl = res['odata.nextLink'];
      page++;
    }

    return { items: results, truncated: Boolean(nextUrl) };
  }
}
