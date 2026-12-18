import { Component, ViewChild, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AppLanguage, ArchiveItem, ArticleKind, CbsNewsItem, ChartRenderModel } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { ExportService } from '../../services/export.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { matchesQuery } from '../../utils/text-search';
import { ChartCanvasComponent } from '../chart-canvas/chart-canvas.component';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import { ExportBarComponent } from '../shared/export-bar.component';

const PAGE = 40;

/** News search with a timeline: when was a subject in the CBS news? */
@Component({
  selector: 'app-news-page',
  standalone: true,
  imports: [RouterLink, ChartCanvasComponent, SearchHeroComponent, ExportBarComponent],
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 animate-rise">
      <app-search-hero kind="news" [query]="q()" />

      <div class="mt-7 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-900">
            @if (q()) {
              {{ i18n.t('news.about') }} <span class="text-cobalt-600">“{{ q() }}”</span>
            } @else {
              {{ i18n.t('news.heading') }}
            }
          </h1>
          @if (!loading() && !failed()) {
            <p class="text-sm text-ink-500 mt-1">{{ summary() }}</p>
          }
          @if (backgroundState() === 'loading') {
            <p class="text-sm text-ink-500 mt-1 print:hidden" role="status">{{ i18n.t('news.loadingOlder') }}</p>
          } @else if (backgroundState() === 'failed') {
            <p class="text-sm text-ink-500 mt-1 print:hidden">
              {{ i18n.t('news.olderError') }}
              <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('home.retry') }}</button>
            </p>
          }
        </div>
        @if (visible().length > 0) {
          <app-export-bar [image]="true" (action)="export($event)" />
        }
      </div>

      @if (loading()) {
        <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet p-8 text-center text-sm text-ink-500">
          {{ i18n.t('news.loadingArchive') }}
        </div>
      } @else if (failed()) {
        <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet p-8 text-center text-sm text-ink-500">
          <p class="mb-3">{{ i18n.t('news.error') }}</p>
          <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700">
            {{ i18n.t('home.retry') }}
          </button>
        </div>
      } @else if (matches().length === 0) {
        <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet p-8 text-center text-sm text-ink-500">
          {{ i18n.t('news.noMatches') }}
        </div>
      } @else {
        <section class="bg-white border border-paper-300 rounded-2xl shadow-sheet p-4 sm:p-5 mb-7">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 class="text-sm font-semibold text-ink-900">{{ chart().title }}</h2>
            <div class="flex flex-wrap gap-x-4 gap-y-2 print:hidden">
            <label class="text-xs text-ink-500 flex items-center gap-2">
              {{ i18n.t('news.kind') }}
              <select
                (change)="setParam('soort', $any($event.target).value)"
                class="bg-white border border-paper-300 rounded-lg px-2 py-1 text-sm text-ink-900"
              >
                <option value="" [selected]="!kindFilter()">{{ i18n.t('news.kind.all') }}</option>
                <option value="nieuws" [selected]="kindFilter() === 'news'">{{ i18n.t('news.kind.news') }}</option>
                <option value="achtergrond" [selected]="kindFilter() === 'background'">{{ i18n.t('news.kind.background') }}</option>
              </select>
            </label>
            <label class="text-xs text-ink-500 flex items-center gap-2">
              {{ i18n.t('news.year') }}
              <select
                [value]="jaar() ?? ''"
                (change)="setParam('jaar', $any($event.target).value)"
                class="bg-white border border-paper-300 rounded-lg px-2 py-1 text-sm text-ink-900"
              >
                <option value="">{{ i18n.t('news.allYears') }}</option>
                @for (y of years(); track y) {
                  <option [value]="y" [selected]="y === jaar()">{{ y }}</option>
                }
              </select>
            </label>
            </div>
          </div>
          <app-chart-canvas [model]="chart()" (categoryClick)="onBarClick($event)" />
          <p class="text-xs text-ink-500 mt-2">
            {{ i18n.t('news.archiveNote', { news: startYear('news'), background: startYear('background') }) }}
          </p>
        </section>

        @for (group of groups(); track group.month) {
          <section class="relative pl-6 sm:pl-8 pb-6 border-l-2 border-paper-300 ml-1.5">
            <span class="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-cobalt-600" aria-hidden="true"></span>
            <h2 class="text-sm font-semibold text-ink-900 mb-2 first-letter:uppercase">{{ group.label }}</h2>
            <ul class="space-y-1">
              @for (item of group.items; track item.UniqueId) {
                <li>
                  <a
                    [routerLink]="['/nieuws', item.UniqueId]"
                    class="group flex gap-3 rounded-xl px-3 py-2 -mx-3 hover:bg-white focus:bg-white focus:outline-none transition-colors"
                  >
                    <span class="w-14 shrink-0 text-xs text-ink-500 tabular-nums pt-0.5">{{ dayLabel(item) }}</span>
                    <span class="min-w-0">
                      <span class="block text-sm font-semibold text-ink-900 group-hover:text-cobalt-600">{{ item.Title }}</span>
                      <span class="block text-xs text-ink-500">{{ itemDetails(item) }}</span>
                    </span>
                  </a>
                </li>
              }
            </ul>
          </section>
        }

        @if (visible().length > limit()) {
          <button
            type="button"
            (click)="limit.set(limit() + PAGE)"
            class="print:hidden px-4 py-2 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white text-sm font-semibold transition-colors"
          >
            {{ i18n.t('news.more') }}
          </button>
        }
      }
    </main>
  `
})
export class NewsPageComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);
  private readonly exporter = inject(ExportService);
  private readonly router = inject(Router);

  // Bound to the URL (?q=…&jaar=…), so a timeline can be shared
  readonly q = input<string>();
  readonly jaar = input<string>();
  readonly soort = input<string>();

  @ViewChild(ChartCanvasComponent) private canvas?: ChartCanvasComponent;

  readonly PAGE = PAGE;
  readonly limit = signal(PAGE);
  readonly archive = signal<ArchiveItem[]>([]);
  readonly backgroundState = signal<'loading' | 'ready' | 'failed'>('loading');
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly kindFilter = computed((): ArticleKind | null => {
    const soort = this.soort();
    return soort === 'nieuws' ? 'news' : soort === 'achtergrond' ? 'background' : null;
  });

  readonly inKind = computed(() => {
    const kind = this.kindFilter();
    return kind ? this.archive().filter((i) => i.kind === kind) : this.archive();
  });

  readonly matches = computed(() => {
    const query = this.q()?.trim();
    if (!query) return this.inKind();
    return this.inKind().filter((item) =>
      matchesQuery(
        [item.Title, item.MetaDescription, ...(item.Themes ?? []), ...(item.TaxonomyTags ?? [])].join(' '),
        query
      )
    );
  });

  readonly visible = computed(() => {
    const year = this.jaar();
    return year ? this.matches().filter((i) => i.ReleaseTime.startsWith(year)) : this.matches();
  });

  readonly years = computed(() => [...new Set(this.matches().map((i) => i.ReleaseTime.slice(0, 4)))]);

  readonly groups = computed(() => {
    const groups: { month: string; label: string; items: ArchiveItem[] }[] = [];
    for (const item of this.visible().slice(0, this.limit())) {
      const month = item.ReleaseTime.slice(0, 7);
      if (groups[groups.length - 1]?.month !== month) {
        groups.push({ month, label: this.monthLabel(month, 'long'), items: [] });
      }
      groups[groups.length - 1].items.push(item);
    }
    return groups;
  });

  /** Items per year, or per month once a year is picked. */
  readonly chart = computed((): ChartRenderModel => {
    const lang = this.i18n.lang();
    const year = this.jaar();
    const keys = year
      ? Array.from({ length: 12 }, (_, m) => `${year}-${String(m + 1).padStart(2, '0')}`)
      : this.yearRange(this.inKind());
    const count = (kind: ArticleKind): number[] => {
      const counts = new Map<string, number>();
      for (const item of this.visible()) {
        if (item.kind !== kind) continue;
        const key = item.ReleaseTime.slice(0, year ? 7 : 4);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return keys.map((k) => counts.get(k) ?? 0);
    };
    const filter = this.kindFilter();
    const kinds: ArticleKind[] = filter ? [filter] : ['news', 'background'];
    const query = this.q()?.trim();
    return {
      title: this.i18n.t(year ? 'news.perMonth' : 'news.perYear', { year: year ?? '' }),
      subtitle: query ? `${this.i18n.t('news.about')} “${query}”` : '',
      sourceLabel: lang === 'nl' ? 'Bron: CBS' : 'Source: CBS',
      categories: year ? keys.map((k) => this.monthLabel(k, 'short')) : keys,
      series: kinds.map((k) => ({ name: this.i18n.t(`news.kind.${k}`), values: count(k), decimals: 0 })),
      chartType: 'stackedBar',
      primaryUnit: '',
      decimals: 0,
      locale: lang
    };
  });

  readonly summary = computed(() => {
    const items = this.visible();
    if (items.length === 0) return '';
    return this.i18n.t(items.length === 1 ? 'news.summaryOne' : 'news.summary', {
      count: this.i18n.formatNumber(items.length),
      first: this.i18n.formatDate(items[items.length - 1].ReleaseTime),
      last: this.i18n.formatDate(items[0].ReleaseTime)
    });
  });

  constructor() {
    inject(NavigationStateService).setSection('news');
    effect(() => {
      void this.load(this.i18n.lang());
    });
    effect(() => {
      this.q();
      this.jaar();
      this.soort();
      this.limit.set(PAGE);
    });
  }

  async load(lang: AppLanguage): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const news = await this.content.getArchive(lang, 'news');
      if (lang !== this.i18n.lang()) return;
      this.archive.set(news);
      void this.loadBackground(lang, news);
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  /** Adds the much longer list of background articles once the news is on screen. */
  private async loadBackground(lang: AppLanguage, news: ArchiveItem[]): Promise<void> {
    this.backgroundState.set('loading');
    try {
      const background = await this.content.getArchive(lang, 'background');
      if (lang !== this.i18n.lang()) return;
      this.archive.set(
        [...news, ...background].sort(
          (a, b) => new Date(b.ReleaseTime).getTime() - new Date(a.ReleaseTime).getTime()
        )
      );
      this.backgroundState.set('ready');
    } catch {
      if (lang === this.i18n.lang()) this.backgroundState.set('failed');
    }
  }

  setParam(name: 'jaar' | 'soort', value: string): void {
    this.router.navigate([], { queryParams: { [name]: value || null }, queryParamsHandling: 'merge' });
  }

  startYear(kind: ArticleKind): string {
    const items = this.archive().filter((i) => i.kind === kind);
    return items[items.length - 1]?.ReleaseTime.slice(0, 4) ?? '…';
  }

  itemDetails(item: ArchiveItem): string {
    const label = item.kind === 'background' ? [this.i18n.t('news.kind.background')] : [];
    return [...label, ...(item.Themes ?? [])].join(' · ');
  }

  onBarClick(category: string): void {
    if (!this.jaar()) this.setParam('jaar', category);
  }

  dayLabel(item: CbsNewsItem): string {
    return new Intl.DateTimeFormat(this.locale(), { day: 'numeric', month: 'short' }).format(new Date(item.ReleaseTime));
  }

  export(action: string): void {
    const lang = this.i18n.lang();
    const base = ['cbs', lang === 'nl' ? 'nieuws' : 'news', this.q(), this.jaar()].filter(Boolean).join('-');
    const sheet = {
      name: lang === 'nl' ? 'Nieuws' : 'News',
      headers: lang === 'nl' ? ['Datum', 'Soort', 'Titel', 'Thema’s', 'Trefwoorden'] : ['Date', 'Kind', 'Title', 'Themes', 'Keywords'],
      rows: this.visible().map((i) => [
        i.ReleaseTime.slice(0, 10),
        this.i18n.t(`news.kind.${i.kind}`),
        i.Title,
        (i.Themes ?? []).join(', '),
        (i.TaxonomyTags ?? []).join(', ')
      ])
    };
    const source = this.chart().sourceLabel;
    if (action === 'png') {
      const url = this.canvas?.exportPngDataUrl();
      if (url) this.exporter.downloadDataUrl(url, `${this.exporter.sanitizeFilename(base)}.png`);
    } else if (action === 'svg') {
      const svg = this.canvas?.exportSvgMarkup();
      if (svg) this.exporter.downloadSvgString(svg, base);
    } else if (action === 'csv') {
      this.exporter.exportSheetCsv(base, sheet, source, lang);
    } else if (action === 'excel') {
      this.exporter.exportSheetsExcel(
        base,
        [sheet],
        [
          [lang === 'nl' ? 'Zoekterm' : 'Search term', this.q() || '—'],
          [lang === 'nl' ? 'Bron' : 'Source', 'Centraal Bureau voor de Statistiek (CBS)']
        ],
        lang
      );
    }
  }

  private yearRange(archive: CbsNewsItem[]): string[] {
    if (archive.length === 0) return [];
    const first = Number(archive[archive.length - 1].ReleaseTime.slice(0, 4));
    const last = Number(archive[0].ReleaseTime.slice(0, 4));
    return Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
  }

  private monthLabel(key: string, style: 'long' | 'short'): string {
    const [year, month] = key.split('-').map(Number);
    const options: Intl.DateTimeFormatOptions = style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' };
    return new Intl.DateTimeFormat(this.locale(), options).format(new Date(year, month - 1, 1));
  }

  private locale(): string {
    return this.i18n.lang() === 'nl' ? 'nl-NL' : 'en-GB';
  }
}
