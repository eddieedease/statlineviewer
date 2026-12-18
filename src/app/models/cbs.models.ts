export type AppLanguage = 'nl' | 'en';

export interface CbsTheme {
  ID: number;
  ParentID: number | null;
  Number: string;
  Title: string;
  Language: string;
  Catalog: string;
}

export interface ThemeTreeNode {
  theme: CbsTheme;
  children: ThemeTreeNode[];
  allDescendantIds: number[];
}

export interface CbsTableSummary {
  ID: number;
  Identifier: string;
  Title: string;
  ShortTitle: string;
  ShortDescription: string;
  Summary: string;
  Period: string;
  Frequency: string;
  Updated: string;
  Modified?: string;
  OutputStatus: string;
  Language: string;
  Catalog: string;
  RecordCount?: number;
  ColumnCount?: number;
  DefaultPresentation?: string;
  DefaultSelection?: string;
  GraphTypes?: string;
  ReasonDelivery?: string;
}

export interface CbsTableThemeLink {
  ID: number;
  TableID: number;
  TableIdentifier: string;
  ThemeID: number;
  ThemeNumber: string;
}

export interface CbsTableInfo {
  ID: number;
  Title: string;
  ShortTitle: string;
  Identifier: string;
  Summary: string;
  Modified: string;
  ReasonDelivery: string;
  ExplanatoryText: string;
  Language: string;
  Catalog: string;
  Frequency: string;
  Period: string;
  ShortDescription: string;
  Description: string;
  DefaultPresentation?: string;
  DefaultSelection?: string;
  GraphTypes?: string;
  RecordCount?: number;
  ColumnCount?: number;
}

export type DataPropertyType =
  | 'Dimension'
  | 'TimeDimension'
  | 'GeoDimension'
  | 'GeoDetail'
  | 'Topic'
  | 'TopicGroup';

export interface CbsDataProperty {
  ID: number;
  Position: number | null;
  ParentID: number | null;
  Type: DataPropertyType;
  Key: string;
  Title: string;
  Description: string;
  Datatype?: string;
  Unit?: string;
  Decimals?: number;
  Default?: string;
  ReleasePolicy?: boolean;
  MapYear?: number;
}

export interface CbsDimensionItem {
  Key: string;
  Title: string;
  Description?: string;
  CategoryGroupID?: number | null;
  Status?: string;
}

export interface CbsDimensionMeta {
  property: CbsDataProperty;
  items: CbsDimensionItem[];
  isTime: boolean;
  isGeo: boolean;
  totalCount: number;
  truncated: boolean;
}

export interface TopicGroupSection {
  id: number | null;
  title: string;
  description: string;
  topics: CbsDataProperty[];
}

export interface DatasetMetadata {
  tableInfo: CbsTableInfo;
  properties: CbsDataProperty[];
  topics: CbsDataProperty[];
  numericTopics: CbsDataProperty[];
  topicGroups: TopicGroupSection[];
  dimensions: CbsDimensionMeta[];
}

export type ChartKind = 'line' | 'bar' | 'area' | 'stackedBar' | 'donut' | 'map';

export type MapRegionLevel = 'provinces' | 'corop' | 'municipalities' | 'landsdelen' | 'custom';

export interface MapPointData {
  key: string;
  code: string;
  name: string;
  coords: [number, number];
  value: number;
  unit?: string;
  decimals?: number;
  rank: number;
  totalRanked: number;
  percentVsAvg: number | null;
  isCompared?: boolean;
}

export interface MapRenderModel {
  geoDimensionKey: string;
  geoDimensionTitle: string;
  topicKey: string;
  topicTitle: string;
  periodLabel: string;
  points: MapPointData[];
  selectedKey: string | null;
  comparedKeys: string[];
  level: MapRegionLevel;
  averageValue: number | null;
  minValue: number;
  maxValue: number;
}

export interface QuerySelection {
  selectedTopicKeys: string[];
  dimensionFilters: Record<string, string[]>;
  xAxisDimensionKey: string;
  seriesMode: 'topics' | string; // 'topics' or a dimension key
  chartType: ChartKind;
}

export interface QuickStartPreset {
  id: string;
  tableIdNl: string;
  tableIdEn: string;
  tagNl: string;
  tagEn: string;
  titleNl: string;
  titleEn: string;
  questionNl: string;
  questionEn: string;
  accent: 'cobalt' | 'ochre' | 'polder';
  hasMap?: boolean;
}

export interface CbsNewsItem {
  UniqueId: string;
  Title: string;
  ReleaseTime: string;
  MetaDescription?: string | null;
  Themes: string[] | null;
  TaxonomyTags: string[] | null;
}

export type ArticleKind = 'news' | 'background';

export interface ArchiveItem extends CbsNewsItem {
  kind: ArticleKind;
}

export interface CbsArticle extends CbsNewsItem {
  LeadText: string | null;
  Body: string | null;
  Footnote: string | null;
  Url: string;
  Language: string;
}

export interface CbsDefinitionSummary {
  UniqueId: string;
  Title: string;
  Themes: string[] | null;
}

export interface CbsDefinition extends CbsDefinitionSummary {
  LeadText: string | null;
  Description: string | null;
  Body: string | null;
}

export interface CbsCalendarItem {
  UniqueId: string;
  Title: string;
  PlannedPublicationTime: string;
  ReportingPeriod: string | null;
  Themes: string[] | null;
}

/** What the visitor is searching for; picked next to the search bar. */
export type SearchKind = 'data' | 'news' | 'definitions' | 'calendar';

/** A chart or table from a CBS article, rebuilt from the data table in the article. */
export interface ArticleFigure {
  title: string;
  headers: string[];
  labelColumns: number;
  rows: (string | number | null)[][];
  note: string;
  model: ChartRenderModel | null;
}

export type ArticleBlock =
  | { kind: 'html'; html: string }
  | { kind: 'figure'; figure: ArticleFigure };

export interface ChartSeriesData {
  name: string;
  unit?: string;
  decimals?: number;
  values: (number | null)[];
}

export interface ChartRenderModel {
  title: string;
  subtitle: string;
  sourceLabel: string;
  categories: string[];
  series: ChartSeriesData[];
  chartType: ChartKind;
  primaryUnit: string;
  decimals: number;
  locale: AppLanguage;
  map?: MapRenderModel;
}
