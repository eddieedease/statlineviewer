import {
  AppLanguage,
  ArticleBlock,
  ArticleFigure,
  CbsArticle,
  ChartKind,
  ChartRenderModel,
  ChartSeriesData,
  MapPointData
} from '../models/cbs.models';
import { resolveNlRegionCoords } from './nl-geo.utils';

export interface ParsedArticle {
  keyPoints: string[];
  blocks: ArticleBlock[];
}

type Cell = string | number | null;

/**
 * CBS articles embed Highcharts scripts, each followed by a data table (twice: once for screen
 * readers, once collapsible). We drop the scripts and rebuild every chart from its table.
 */
export function parseArticleBody(article: CbsArticle, lang: AppLanguage): ParsedArticle {
  const articleTitle = article.Title;
  const doc = new DOMParser().parseFromString(article.Body ?? '', 'text/html');
  const figures: ArticleFigure[] = [];

  let kind = '';
  let stacked = false;
  let container: Element | null = null;
  const place = (target: Element, figure: ArticleFigure): void => {
    const marker = doc.createElement('div');
    marker.setAttribute('data-figure', String(figures.length));
    figures.push(figure);
    target.replaceWith(marker);
  };
  const placeUnavailable = (target: Element): void =>
    place(target, { title: '', headers: [], labelColumns: 0, rows: [], note: '', model: null });

  for (const el of Array.from(doc.querySelectorAll('.highchartContainerClass, script, .chart-datatable'))) {
    if (el.matches('.highchartContainerClass')) {
      if (container) placeUnavailable(container); // previous chart had no data table
      container = el;
      kind = /hc-(?:chart-|map)(\w*)/.exec(el.querySelector('[class*="hc-"]')?.className ?? '')?.[0] ?? '';
      stacked = false;
    } else if (el.matches('script')) {
      if (/"stacking":"(normal|percent)"/.test(el.textContent ?? '')) stacked = true;
    } else {
      const table = el.querySelector('table');
      if (table) {
        place(el, parseFigure(table, kind, stacked, articleTitle, lang));
      } else {
        placeUnavailable(el);
      }
      container?.remove();
      container = null;
    }
  }
  if (container) placeUnavailable(container);

  doc
    .querySelectorAll('script, style, link, noscript, button, input, label, iframe, canvas, svg')
    .forEach((el) => el.remove());
  doc.querySelectorAll('img').forEach((img) => {
    // Older articles have their charts as gif or png. Photos (jpg) may not be reused, see cbs.nl/copyright
    const src = new URL(img.getAttribute('src') ?? '', 'https://www.cbs.nl');
    if (src.protocol === 'https:' && src.hostname === 'www.cbs.nl' && /\.(gif|png)$/i.test(src.pathname)) {
      img.setAttribute('src', src.href);
    } else {
      img.remove();
    }
  });

  const keyPoints: string[] = [];
  doc.querySelectorAll('aside').forEach((aside) => {
    aside.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    for (const line of (aside.textContent ?? '').split('\n')) {
      const text = line.replace(/^[\s\-–•]+/, '').trim();
      if (text) keyPoints.push(text);
    }
    aside.remove();
  });

  doc.querySelectorAll('a').forEach((a) => rewriteLink(a, article.Url));

  const blocks: ArticleBlock[] = [];
  doc.body.innerHTML.split(/<div data-figure="(\d+)"><\/div>/).forEach((part, i) => {
    if (i % 2 === 1) {
      blocks.push({ kind: 'figure', figure: figures[Number(part)] });
    } else if (part.replace(/<!--.*?-->|<(?!img)[^>]*>|&nbsp;|\s/gs, '')) {
      blocks.push({ kind: 'html', html: part });
    }
  });
  return { keyPoints, blocks };
}

/** Applies the same link rules to a loose piece of article text, such as a footnote. */
export function cleanArticleHtml(html: string | null, articleUrl: string): string {
  const doc = new DOMParser().parseFromString(html ?? '', 'text/html');
  doc.querySelectorAll('a').forEach((a) => rewriteLink(a, articleUrl));
  return doc.body.innerHTML;
}

/** Keeps visitors in the viewer: links go to our own pages, or become plain text. */
function rewriteLink(a: HTMLAnchorElement, articleUrl: string): void {
  const href = a.getAttribute('href') ?? '';
  const dataset = /\b(\d{5}(?:ned|eng))\b/i.exec(href);
  const definition = /cbs\.nl\/[a-z-]+\/(?:onze-diensten\/methoden\/begrippen|our-services\/methods\/definitions)\/([^/?#]+)/i.exec(href);
  Array.from(a.attributes).forEach((attr) => a.removeAttribute(attr.name));
  if (dataset) {
    a.setAttribute('href', `#/dataset/${dataset[1].toUpperCase()}`);
  } else if (definition) {
    const term = decodeURIComponent(definition[1]).replace(/-+/g, ' ').trim();
    a.setAttribute('href', `#/begrippen?q=${encodeURIComponent(term)}`);
  } else if (!href.startsWith(articleUrl) && /cbs\.nl\/(nl-nl|en-gb)\/[a-z-]+\/\d{4}\/\d{1,2}\//i.test(href)) {
    // Resolved to an article id when clicked, see ArticlePageComponent
    a.setAttribute('href', `#/nieuws/link?url=${encodeURIComponent(href)}`);
  } else {
    a.replaceWith(...Array.from(a.childNodes));
  }
}

function cellText(cell: Element): string {
  const copy = cell.cloneNode(true) as Element;
  copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function parseCell(text: string, lang: AppLanguage): Cell {
  if (!text) return null;
  const compact = text.replace(/\s/g, '').replace(/^[−–]/, '-');
  const normalized = lang === 'nl' ? compact.replace(',', '.') : compact.replace(/,/g, '');
  return /^-?(\d+(\.\d+)?|\.\d+)$/.test(normalized) ? Number(normalized) : text;
}

/** Splits "Export (x mln euro (2025))" into its name and its last bracketed part, the unit. */
function splitUnit(header: string): { name: string; unit: string } {
  if (!header.endsWith(')')) return { name: header, unit: '' };
  let depth = 0;
  for (let i = header.length - 1; i >= 0; i--) {
    if (header[i] === ')') depth++;
    if (header[i] === '(' && --depth === 0) {
      return { name: header.slice(0, i).trim(), unit: header.slice(i + 1, -1).trim() };
    }
  }
  return { name: header, unit: '' };
}

function parseFigure(
  table: Element,
  kind: string,
  stacked: boolean,
  articleTitle: string,
  lang: AppLanguage
): ArticleFigure {
  const caption = table.querySelector('caption');
  // Footnote markers such as 1) only add noise in a chart title
  caption?.querySelectorAll('sup').forEach((sup) => sup.remove());
  const title = (caption && cellText(caption)) || articleTitle;
  const headers = Array.from(table.querySelectorAll('thead th, thead td')).map(cellText);
  const note = Array.from(table.querySelectorAll('tfoot td, tfoot th')).map(cellText).filter(Boolean).join(' ');

  const bodyRows = Array.from(table.querySelectorAll('tbody tr')).filter((tr) => cellText(tr));
  const labelColumns = Math.max(1, bodyRows[0]?.querySelectorAll('th').length ?? 1);
  let previous: Cell[] = [];
  const rows = bodyRows.map((tr) => {
    const row = Array.from(tr.querySelectorAll('th, td')).map((cell, i): Cell =>
      i < labelColumns ? cellText(cell) : parseCell(cellText(cell), lang)
    );
    // "2025 | January", " | February": repeat the group label on every row
    for (let i = 0; i < labelColumns - 1; i++) row[i] = row[i] || previous[i] || '';
    previous = row;
    return row;
  });

  const figure: ArticleFigure = { title, headers, labelColumns, rows, note, model: null };
  figure.model = buildModel(figure, kind, stacked, articleTitle, lang);
  return figure;
}

function buildModel(
  figure: ArticleFigure,
  kind: string,
  stacked: boolean,
  articleTitle: string,
  lang: AppLanguage
): ChartRenderModel | null {
  const { headers, labelColumns, rows, title } = figure;
  const numericColumns = headers
    .map((_, i) => i)
    .filter(
      (i) =>
        i >= labelColumns &&
        rows.some((r) => typeof r[i] === 'number') &&
        rows.every((r) => r[i] == null || typeof r[i] === 'number')
    );
  const chartRows = rows.filter((r) => numericColumns.some((i) => typeof r[i] === 'number'));
  if (numericColumns.length === 0 || chartRows.length === 0) return null;

  const decimalsOf = (i: number): number =>
    Math.max(...chartRows.map((r) => String(r[i] ?? '').split('.')[1]?.length ?? 0));
  const series: ChartSeriesData[] = numericColumns.map((i) => {
    const { name, unit } = splitUnit(headers[i]);
    return {
      name: name || title,
      unit,
      decimals: decimalsOf(i),
      values: chartRows.map((r) => (typeof r[i] === 'number' ? (r[i] as number) : null))
    };
  });
  const units = new Set(series.map((s) => s.unit));

  const model: ChartRenderModel = {
    title,
    subtitle: articleTitle,
    sourceLabel: lang === 'nl' ? 'Bron: CBS' : 'Source: CBS',
    categories: chartRows.map((r) => r.slice(0, labelColumns).filter(Boolean).join(' ')),
    series,
    chartType: chartKind(kind, stacked),
    primaryUnit: units.size === 1 ? (series[0].unit ?? '') : '',
    decimals: Math.max(...series.map((s) => s.decimals ?? 0)),
    locale: lang
  };
  if (kind.startsWith('hc-map')) addMap(model);
  return model;
}

function chartKind(kind: string, stacked: boolean): ChartKind {
  if (kind === 'hc-chart-line' || kind === 'hc-chart-spline') return 'line';
  if (kind === 'hc-chart-area') return 'area';
  if (kind === 'hc-chart-pie') return 'donut';
  return stacked ? 'stackedBar' : 'bar';
}

/** Plots region tables on the viewer's own map when nearly all regions are recognised. */
function addMap(model: ChartRenderModel): void {
  const { name, unit, decimals, values } = model.series[0];
  const isMunicipal = model.categories.length > 50;
  const found = model.categories.flatMap((region, i) => {
    const value = values[i];
    // These two names are also provinces; in a table of municipalities they mean the city
    const code = isMunicipal ? { groningen: 'GM0014', utrecht: 'GM0344' }[region.toLowerCase()] : undefined;
    const coords = value === null ? null : resolveNlRegionCoords(code ?? '', region);
    return value === null || !coords ? [] : [{ region, value, coords }];
  });
  if (found.length < 5 || found.length < model.categories.length * 0.8) return;

  const average = found.reduce((sum, p) => sum + p.value, 0) / found.length;
  const points = [...found]
    .sort((a, b) => b.value - a.value)
    .map(
      (p, i): MapPointData => ({
        key: p.region,
        code: '',
        name: p.region,
        coords: p.coords,
        value: p.value,
        unit,
        decimals,
        rank: i + 1,
        totalRanked: found.length,
        percentVsAvg: average ? ((p.value - average) / Math.abs(average)) * 100 : null
      })
    );
  model.chartType = 'map';
  model.map = {
    geoDimensionKey: '',
    geoDimensionTitle: '',
    topicKey: '',
    topicTitle: name,
    periodLabel: '',
    points,
    selectedKey: null,
    comparedKeys: [],
    level: points.length > 50 ? 'municipalities' : 'custom',
    averageValue: average,
    minValue: points[points.length - 1].value,
    maxValue: points[0].value
  };
}
