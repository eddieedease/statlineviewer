import { Component, ViewChild, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AppLanguage, CbsNewsItem, ChartRenderModel } from '../../models/cbs.models';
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
            <label class="text-xs text-ink-500 flex items-center gap-2 print:hidden">
              {{ i18n.t('news.year') }}
              <select
                [value]="jaar() ?? ''"
                (change)="setYear($any($event.target).value)"
                class="bg-white border border-paper-300 rounded-lg px-2 py-1 text-sm text-ink-900"
              >
                <option value="">{{ i18n.t('news.allYears') }}</option>
                @for (y of years(); track y) {
                  <option [value]="y" [selected]="y === jaar()">{{ y }}</option>
                }
              </select>
            </label>
          </div>
          <app-chart-canvas [model]="chart()" (categoryClick)="onBarClick($event)" />
          <p class="text-xs text-ink-500 mt-2">{{ i18n.t('news.archiveNote', { year: archiveStart() }) }}</p>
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
                      @if (item.Themes?.length) {
                        <span class="block text-xs text-ink-500">{{ item.Themes!.join(', ') }}</span>
                      }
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

  @ViewChild(ChartCanvasComponent) private canvas?: ChartCanvasComponent;

  readonly PAGE = PAGE;
  readonly limit = signal(PAGE);
  readonly archive = signal<CbsNewsItem[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly matches = computed(() => {
    const query = this.q()?.trim();
    if (!query) return this.archive();
    return this.archive().filter((item) =>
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

  readonly archiveStart = computed(() => this.archive()[this.archive().length - 1]?.ReleaseTime.slice(0, 4) ?? '');

  readonly years = computed(() => [...new Set(this.matches().map((i) => i.ReleaseTime.slice(0, 4)))]);

  readonly groups = computed(() => {
    const groups: { month: string; label: string; items: CbsNewsItem[] }[] = [];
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
    const archive = this.archive();
    const keys = year
      ? Array.from({ length: 12 }, (_, m) => `${year}-${String(m + 1).padStart(2, '0')}`)
      : this.yearRange(archive);
    const counts = new Map<string, number>(keys.map((k) => [k, 0]));
    for (const item of this.visible()) {
      const key = item.ReleaseTime.slice(0, year ? 7 : 4);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const query = this.q()?.trim();
    return {
      title: this.i18n.t(year ? 'news.perMonth' : 'news.perYear', { year: year ?? '' }),
      subtitle: query ? `${this.i18n.t('news.about')} “${query}”` : '',
      sourceLabel: lang === 'nl' ? 'Bron: CBS' : 'Source: CBS',
      categories: year ? keys.map((k) => this.monthLabel(k, 'short')) : keys,
      series: [{ name: this.i18n.t('news.count'), values: keys.map((k) => counts.get(k) ?? 0), decimals: 0 }],
      chartType: 'bar',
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
      this.limit.set(PAGE);
    });
  }

  async load(lang: AppLanguage): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const archive = await this.content.getNewsArchive(lang);
      if (lang !== this.i18n.lang()) return;
      this.archive.set(archive);
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  setYear(year: string): void {
    this.router.navigate([], { queryParams: { jaar: year || null }, queryParamsHandling: 'merge' });
  }

  onBarClick(category: string): void {
    if (!this.jaar()) this.setYear(category);
  }

  dayLabel(item: CbsNewsItem): string {
    return new Intl.DateTimeFormat(this.locale(), { day: 'numeric', month: 'short' }).format(new Date(item.ReleaseTime));
  }

  export(action: string): void {
    const lang = this.i18n.lang();
    const base = ['cbs', lang === 'nl' ? 'nieuws' : 'news', this.q(), this.jaar()].filter(Boolean).join('-');
    const sheet = {
      name: lang === 'nl' ? 'Nieuws' : 'News',
      headers: lang === 'nl' ? ['Datum', 'Titel', 'Thema’s', 'Trefwoorden'] : ['Date', 'Title', 'Themes', 'Keywords'],
      rows: this.visible().map((i) => [
        i.ReleaseTime.slice(0, 10),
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
