import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, retry, timeout } from 'rxjs';
import {
  AppLanguage,
  ArchiveItem,
  ArticleKind,
  CbsArticle,
  CbsCalendarItem,
  CbsDefinition,
  CbsDefinitionSummary,
  CbsNewsItem
} from '../models/cbs.models';

const CONTENT_BASE = 'https://www.cbs.nl/odata/v1';
const ARTICLE_TYPES: Record<ArticleKind, number> = { news: 4, background: 2 };
const DEFINITION_TYPE = 3;
const PAGE_SIZE = 1000;
const MIN_ITEMS_PER_YEAR = 30;
// The CBS content API can take ~30s to wake up after being idle.
const REQUEST_TIMEOUT_MS = 35_000;

// Always $select lists: full articles are 250 KB+ each. The API answers HTTP 500 when Image,
// LeadText or an event's Description is selected, and for contains()/$count, so text search
// happens in the browser.
const ARTICLE_FIELDS = 'UniqueId,Title,ReleaseTime,Themes,TaxonomyTags';

@Injectable({ providedIn: 'root' })
export class CbsContentService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Promise<unknown>>();

  getLatestNews(lang: AppLanguage, count: number): Promise<CbsNewsItem[]> {
    return this.cached(`latest:${lang}:${count}`, () =>
      this.list<CbsNewsItem>('Articles', this.articleQuery(lang, 'news', count, 0))
    );
  }

  /**
   * All articles of one kind, newest first. News only goes back to 2020 at CBS; background
   * articles go back to 1998. The few stray items from before an archive really starts are
   * dropped, because a timeline would otherwise suggest that hardly anything happened.
   */
  getArchive(lang: AppLanguage, kind: ArticleKind): Promise<ArchiveItem[]> {
    return this.cached(`archive:${lang}:${kind}`, async () => {
      const items = await this.allPages<CbsNewsItem>(
        'Articles',
        (skip) => this.articleQuery(lang, kind, PAGE_SIZE, skip),
        4
      );
      const perYear = new Map<string, number>();
      for (const item of items) {
        const year = item.ReleaseTime.slice(0, 4);
        perYear.set(year, (perYear.get(year) ?? 0) + 1);
      }
      const firstFullYear = [...perYear.keys()].sort().find((y) => perYear.get(y)! >= MIN_ITEMS_PER_YEAR);
      return items
        .filter((i) => !firstFullYear || i.ReleaseTime >= firstFullYear)
        .map((i) => ({ ...i, kind }));
    });
  }

  getArticle(id: string): Promise<CbsArticle | null> {
    return this.cached(`article:${id}`, () => this.entity<CbsArticle>('Articles', id));
  }

  /** Finds the article behind a cbs.nl link such as /nl-nl/nieuws/2026/51/some-title/subpage. */
  async findArticleIdByUrl(href: string): Promise<string | null> {
    const match = /cbs\.nl\/(nl-nl|en-gb)\/[a-z-]+\/(\d{4})\/(\d{1,2})\/([^/?#]+)/i.exec(href);
    if (!match) return null;
    const [, locale, year, week, slug] = match;
    const weekStart = Date.UTC(Number(year), 0, 1 + (Number(week) - 1) * 7);
    const day = 86_400_000;
    const from = new Date(weekStart - 10 * day).toISOString();
    const to = new Date(weekStart + 14 * day).toISOString();
    const items = await this.list<{ UniqueId: string; Url: string }>('Articles', {
      $top: String(PAGE_SIZE),
      $filter: `ReleaseTime gt ${from} and ReleaseTime lt ${to}`,
      $select: 'UniqueId,Url'
    });
    const suffix = `/${slug}`.toLowerCase();
    return (
      items.find(
        (item) =>
          item.Url.toLowerCase().endsWith(suffix) &&
          item.UniqueId.toLowerCase().endsWith(locale.toLowerCase())
      )?.UniqueId ?? null
    );
  }

  getDefinitions(lang: AppLanguage): Promise<CbsDefinitionSummary[]> {
    return this.cached(`definitions:${lang}`, async () => {
      const items = await this.allPages<CbsDefinitionSummary & { Url: string }>(
        'Definitions',
        (skip) => ({
          $top: String(PAGE_SIZE),
          $skip: String(skip),
          $filter: `DefinitionTypeInt eq ${DEFINITION_TYPE} and Language eq '${this.locale(lang)}'`,
          $select: 'UniqueId,Title,Themes,Url'
        }),
        4
      );
      const seen = new Set<string>();
      return items
        .filter((d) => {
          // The same list also holds settings of the CBS website, at other addresses
          if (!d.Title?.trim() || !/\/(begrippen|definitions)\//.test(d.Url)) return false;
          const title = d.Title.trim().toLowerCase();
          if (seen.has(title)) return false;
          seen.add(title);
          return true;
        })
        .sort((a, b) => a.Title.trim().localeCompare(b.Title.trim(), lang));
    });
  }

  getDefinition(id: string): Promise<CbsDefinition | null> {
    return this.cached(`definition:${id}`, () => this.entity<CbsDefinition>('Definitions', id));
  }

  /** Planned CBS publications from today onwards, soonest first. */
  getCalendar(lang: AppLanguage): Promise<CbsCalendarItem[]> {
    return this.cached(`calendar:${lang}`, async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const items = await this.list<CbsCalendarItem>('Events', {
        $top: String(PAGE_SIZE),
        $orderby: 'PlannedPublicationTime',
        $filter: `PlannedPublicationTime ge ${today.toISOString()} and Language eq '${this.locale(lang)}'`,
        $select: 'UniqueId,Title,PlannedPublicationTime,ReportingPeriod,Themes'
      });
      return items.filter((e) => e.Title?.trim());
    });
  }

  private articleQuery(lang: AppLanguage, kind: ArticleKind, top: number, skip: number): Record<string, string> {
    return {
      $top: String(top),
      $skip: String(skip),
      $orderby: 'ReleaseTime desc',
      $filter: `ArticleTypeInt eq ${ARTICLE_TYPES[kind]} and Language eq '${this.locale(lang)}'`,
      // Summaries would double the size of the 10,000 background articles
      $select: kind === 'news' ? `${ARTICLE_FIELDS},MetaDescription` : ARTICLE_FIELDS
    };
  }

  private locale(lang: AppLanguage): string {
    return lang === 'nl' ? 'nl-NL' : 'en-GB';
  }

  private async allPages<T>(
    set: string,
    query: (skip: number) => Record<string, string>,
    parallel: number
  ): Promise<T[]> {
    const all: T[] = [];
    for (let page = 0; ; page += parallel) {
      const batch = await Promise.all(
        Array.from({ length: parallel }, (_, i) => this.list<T>(set, query((page + i) * PAGE_SIZE)))
      );
      batch.forEach((items) => all.push(...items));
      if (batch[parallel - 1].length < PAGE_SIZE) return all;
    }
  }

  private async list<T>(set: string, query: Record<string, string>): Promise<T[]> {
    const params = Object.entries(query)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join('&');
    const res = await this.get<{ value: T[] }>(`${CONTENT_BASE}/${set}?${params}`);
    return res?.value ?? [];
  }

  /** Resolves to null when CBS has no such item (HTTP 204). */
  private entity<T>(set: string, id: string): Promise<T | null> {
    const key = encodeURIComponent(id.replace(/'/g, "''"));
    return this.get<T | null>(`${CONTENT_BASE}/${set}('${key}')`);
  }

  private get<T>(url: string): Promise<T> {
    return firstValueFrom(this.http.get<T>(url).pipe(timeout(REQUEST_TIMEOUT_MS), retry({ count: 1, delay: 1000 })));
  }

  private cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key) as Promise<T> | undefined;
    if (hit) return hit;
    const promise = load();
    this.cache.set(key, promise);
    promise.catch(() => this.cache.delete(key));
    return promise;
  }
}
