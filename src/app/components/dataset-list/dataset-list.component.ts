import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CbsApiService } from '../../services/cbs-api.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { CbsTableSummary, ThemeTreeNode } from '../../models/cbs.models';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import {
  IconComponent,
  IconName,
  resolveTopicIcon,
  resolveTopicTone
} from '../shared/icon.component';

@Component({
  selector: 'app-dataset-list',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SearchHeroComponent],
  template: `
    <main class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 animate-rise">
      @if (isSearchMode()) {
        <div class="mb-7 max-w-5xl">
          <app-search-hero [query]="searchQuery()" />
        </div>
      }

      <!-- Top Breadcrumb & Context Header -->
      <div class="mb-6">
        <a
          routerLink="/"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt-600 hover:text-cobalt-700 mb-3 group"
        >
          <span class="transform group-hover:-translate-x-0.5 transition-transform">←</span>
          <span>{{ i18n.t('datasets.backToThemes') }}</span>
        </a>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-paper-300">
          <div class="flex items-center gap-4">
            @if (!isSearchMode() && rootThemeNode()) {
              <div
                class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-sm"
                [class]="getThemeHeaderTone(rootThemeNode()!.theme.Title)"
              >
                <app-icon [name]="getIconForText(rootThemeNode()!.theme.Title)" svgClass="w-6 h-6" />
              </div>
            } @else if (isSearchMode()) {
              <div class="w-12 h-12 rounded-2xl bg-cobalt-50 text-cobalt-600 border border-cobalt-100 flex items-center justify-center shrink-0">
                <app-icon [name]="isMapCatalogMode() ? 'map' : 'search'" svgClass="w-6 h-6" />
              </div>
            }

            <div>
              @if (isMapCatalogMode()) {
                <h1 class="text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
                  {{ i18n.t('datasets.mapCatalogTitle') }}
                </h1>
              } @else if (isSearchMode()) {
                <h1 class="text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
                  {{ i18n.t('datasets.searchResultsFor') }}
                  <span class="text-cobalt-600">“{{ searchQuery() }}”</span>
                </h1>
              } @else if (rootThemeNode()) {
                <h1 class="text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
                  {{ rootThemeNode()!.theme.Title }}
                </h1>
              } @else {
                <h1 class="text-2xl font-semibold text-ink-900">...</h1>
              }
            </div>
          </div>

          @if (!loading()) {
            <span class="font-mono text-xs bg-white border border-paper-300 px-3.5 py-1.5 rounded-full text-ink-700 shadow-sm tabular-nums self-start md:self-auto">
              {{ filteredTables().length }} {{ i18n.t('datasets.countFound') }}
            </span>
          }
        </div>
      </div>

      <!-- Sub-theme Drill-Down Bar (Collapsible when many subthemes, compact by default) -->
      @if (!isSearchMode() && rootThemeNode() && rootThemeNode()!.children.length > 0) {
        <section class="bg-white border border-paper-300 rounded-2xl p-4 shadow-sheet mb-5">
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <app-icon name="sliders" svgClass="w-3.5 h-3.5 text-cobalt-600" />
              <span>{{ i18n.t('datasets.subthemesLabel') }}</span>
            </div>
            @if (rootThemeNode()!.children.length > 8) {
              <button
                type="button"
                (click)="showAllSubthemes.set(!showAllSubthemes())"
                class="text-xs font-semibold text-cobalt-600 hover:underline"
              >
                {{ showAllSubthemes()
                  ? (i18n.lang() === 'nl' ? 'Minder tonen' : 'Show fewer')
                  : (i18n.lang() === 'nl' ? 'Alle ' + rootThemeNode()!.children.length + ' tonen' : 'Show all ' + rootThemeNode()!.children.length) }}
              </button>
            }
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="selectSubTheme(null)"
              class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all"
              [class]="selectedSubTheme() === null
                ? 'bg-ink-900 text-white border-ink-900 shadow-sm'
                : 'bg-paper-50 text-ink-700 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
            >
              {{ i18n.t('datasets.allInTheme') }}
            </button>

            @for (child of visibleSubthemes(); track child.theme.ID) {
              <button
                type="button"
                (click)="selectSubTheme(child)"
                class="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all"
                [class]="selectedSubTheme()?.theme?.ID === child.theme.ID
                  ? 'bg-cobalt-600 text-white border-cobalt-600 shadow-sm'
                  : 'bg-paper-50 text-ink-700 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
              >
                {{ child.theme.Title }}
              </button>
            }
          </div>

          @if (selectedSubTheme() && selectedSubTheme()!.children.length > 0) {
            <div class="mt-3 pt-3 border-t border-paper-200 flex flex-wrap items-center gap-1.5">
              <span class="text-xs text-ink-400 font-medium mr-1">↳</span>
              <button
                type="button"
                (click)="selectDeepSubTheme(null)"
                class="px-2.5 py-1 rounded-full text-xs font-medium transition-colors"
                [class]="selectedDeepSubTheme() === null
                  ? 'bg-cobalt-100 text-cobalt-700'
                  : 'bg-paper-100 text-ink-600 hover:bg-paper-200'"
              >
                {{ selectedSubTheme()!.theme.Title }} ({{ i18n.lang() === 'nl' ? 'alle' : 'all' }})
              </button>
              @for (grand of selectedSubTheme()!.children; track grand.theme.ID) {
                <button
                  type="button"
                  (click)="selectDeepSubTheme(grand)"
                  class="px-2.5 py-1 rounded-full text-xs font-medium transition-colors"
                  [class]="selectedDeepSubTheme()?.theme?.ID === grand.theme.ID
                    ? 'bg-cobalt-600 text-white'
                    : 'bg-paper-100 text-ink-600 hover:bg-paper-200'"
                >
                  {{ grand.theme.Title }}
                </button>
              }
            </div>
          }
        </section>
      }

      <!-- Filter & Active Status Toolbar -->
      <section class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div class="relative flex-1 max-w-xl">
          <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none">
            <app-icon name="search" svgClass="w-4 h-4" />
          </div>
          <input
            type="text"
            [ngModel]="localFilter()"
            (ngModelChange)="localFilter.set($event)"
            [placeholder]="i18n.t('datasets.filterPlaceholder')"
            class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-paper-300 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-cobalt-600 focus:ring-4 focus:ring-cobalt-100/60"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="onlyWithMap.set(!onlyWithMap())"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer select-none"
            [class]="onlyWithMap()
              ? 'bg-cobalt-600 text-white border-cobalt-600 shadow-sm'
              : 'bg-white text-ink-700 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
          >
            <app-icon name="map" svgClass="w-4 h-4" />
            <span>{{ i18n.t('datasets.onlyWithMap') }}</span>
            <span
              class="font-mono text-[11px] px-2 py-0.5 rounded-full"
              [class]="onlyWithMap() ? 'bg-white/20 text-white' : 'bg-cobalt-50 text-cobalt-700'"
            >
              {{ mapSupportedCount() }}
            </span>
          </button>

          <label class="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-paper-300 text-xs sm:text-sm font-medium text-ink-700 cursor-pointer select-none">
            <input
              type="checkbox"
              [ngModel]="includeDiscontinued()"
              (ngModelChange)="includeDiscontinued.set($event)"
              class="w-4 h-4 rounded border-paper-300 text-cobalt-600 focus:ring-cobalt-500"
            />
            <span>{{ i18n.t('datasets.includeDiscontinued') }}</span>
            @if (discontinuedCount() > 0) {
              <span class="font-mono text-[11px] bg-paper-100 text-ink-500 px-2 py-0.5 rounded-full">
                {{ discontinuedCount() }}
              </span>
            }
          </label>
        </div>
      </section>

      <!-- Dataset Cards -->
      @if (loading()) {
        <div class="py-10 text-center">
          <div class="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white border border-paper-300 shadow-sm text-sm text-ink-700 mb-6">
            <span class="w-4 h-4 border-2 border-cobalt-600 border-t-transparent rounded-full animate-spin"></span>
            <span>{{ i18n.t('datasets.loading') }}</span>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            @for (s of [1, 2, 3, 4, 5, 6]; track s) {
              <div class="bg-white border border-paper-300/70 rounded-2xl p-5 animate-pulse flex gap-4">
                <div class="w-11 h-11 rounded-xl bg-paper-200 shrink-0"></div>
                <div class="flex-1 space-y-2.5">
                  <div class="h-4 bg-paper-200 rounded w-3/4"></div>
                  <div class="h-3 bg-paper-100 rounded w-full"></div>
                  <div class="h-3 bg-paper-100 rounded w-1/2"></div>
                </div>
              </div>
            }
          </div>
        </div>
      } @else if (filteredTables().length === 0) {
        <div class="bg-white border border-paper-300 rounded-2xl p-10 text-center max-w-lg mx-auto my-8 shadow-sheet">
          <div class="w-12 h-12 rounded-2xl bg-paper-100 text-ink-400 flex items-center justify-center mx-auto mb-3">
            <app-icon name="search" svgClass="w-6 h-6" />
          </div>
          <h2 class="text-xl font-semibold text-ink-900 mb-1.5">
            {{ i18n.t('datasets.emptyTitle') }}
          </h2>
          <p class="text-sm text-ink-500 mb-5">
            {{ i18n.t('datasets.emptyDesc') }}
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            @if (localFilter()) {
              <button
                type="button"
                (click)="localFilter.set('')"
                class="px-4 py-2 rounded-xl bg-paper-100 hover:bg-paper-200 text-ink-800 text-sm font-semibold"
              >
                {{ i18n.t('datasets.clearSearch') }}
              </button>
            }
            @if (onlyWithMap()) {
              <button
                type="button"
                (click)="onlyWithMap.set(false)"
                class="px-4 py-2 rounded-xl bg-paper-100 hover:bg-paper-200 text-ink-800 text-sm font-semibold"
              >
                {{ i18n.t('datasets.showAllTables') }}
              </button>
            }
            @if (!includeDiscontinued() && discontinuedCount() > 0) {
              <button
                type="button"
                (click)="includeDiscontinued.set(true)"
                class="px-4 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-700 text-white text-sm font-semibold"
              >
                {{ i18n.t('datasets.includeDiscontinued') }} ({{ discontinuedCount() }})
              </button>
            }
          </div>
        </div>
      } @else {
        @if (filteredTables().length > displayLimit) {
          <div class="mb-4 px-4 py-2.5 rounded-xl bg-cobalt-50 border border-cobalt-100 text-xs text-cobalt-700 font-medium">
            {{ i18n.t('datasets.showingCap', { shown: displayLimit, total: filteredTables().length }) }}
          </div>
        }

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @for (table of visibleTables(); track table.Identifier) {
            <article
              role="button"
              tabindex="0"
              (click)="openDataset(table)"
              (keydown.enter)="openDataset(table)"
              class="group cursor-pointer text-left bg-white border border-paper-300 rounded-2xl p-5 shadow-sheet hover:shadow-sheet-hover hover:border-cobalt-500/70 hover:-translate-y-0.5 transition-all flex flex-col justify-between relative overflow-hidden"
            >
              <!-- Subtle left accent bar on hover -->
              <div class="absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-cobalt-600 transition-colors"></div>

              <div class="flex items-start gap-4">
                <!-- Pimped Contextual Topic Icon Tile -->
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors mt-0.5"
                  [class]="getDatasetCardTone(table)"
                >
                  <app-icon [name]="getDatasetIcon(table)" svgClass="w-5 h-5" />
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2 mb-1.5">
                    <div class="flex flex-wrap items-center gap-1.5">
                      @if (cbsApi.isTableActive(table)) {
                        <span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-polder-50 text-polder-700 border border-polder-100">
                          <span class="w-1.5 h-1.5 rounded-full bg-polder-600"></span>
                          {{ i18n.t('datasets.statusActive') }}
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-paper-200 text-ink-500">
                          {{ i18n.t('datasets.statusStopped') }}
                        </span>
                      }
                      @if (cbsApi.hasMapSupport(table)) {
                        <button
                          type="button"
                          (click)="openDatasetOnMap($event, table)"
                          [title]="i18n.t('datasets.openOnMap')"
                          class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cobalt-50 hover:bg-cobalt-600 text-cobalt-700 hover:text-white border border-cobalt-200 hover:border-cobalt-600 transition-colors"
                        >
                          <app-icon name="map" svgClass="w-3 h-3" />
                          <span>{{ i18n.t('datasets.mapBadge') }}</span>
                        </button>
                      }
                    </div>

                    <span class="font-mono text-[11px] text-ink-400 group-hover:text-cobalt-600 transition-colors shrink-0">
                      {{ table.Identifier }}
                    </span>
                  </div>

                  <h3 class="text-base sm:text-[17px] font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors leading-snug mb-1.5">
                    {{ table.Title }}
                  </h3>

                  @if (table.Summary) {
                    <p class="text-xs sm:text-sm text-ink-500 leading-relaxed line-clamp-2">
                      {{ cleanSummary(table.Summary) }}
                    </p>
                  }
                </div>
              </div>

              <!-- Crisp Icon-Backed Metadata Footer -->
              <div class="mt-4 pt-3 border-t border-paper-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-ink-500 tabular-nums">
                  @if (table.Period) {
                    <span class="inline-flex items-center gap-1.5" [title]="i18n.t('datasets.period')">
                      <app-icon name="calendar" svgClass="w-3.5 h-3.5 text-ink-400" />
                      <span class="truncate max-w-[180px]">{{ table.Period }}</span>
                    </span>
                  }
                  @if (table.Frequency) {
                    <span class="inline-flex items-center gap-1.5" [title]="i18n.t('datasets.frequency')">
                      <app-icon name="repeat" svgClass="w-3.5 h-3.5 text-ink-400" />
                      <span>{{ table.Frequency }}</span>
                    </span>
                  }
                  @if (table.Updated) {
                    <span class="inline-flex items-center gap-1.5 hidden sm:inline-flex" [title]="i18n.t('datasets.updated')">
                      <app-icon name="clock" svgClass="w-3.5 h-3.5 text-ink-400" />
                      <span>{{ i18n.formatDate(table.Updated) }}</span>
                    </span>
                  }
                </div>

                <span class="font-semibold text-cobalt-600 inline-flex items-center gap-1 ml-auto">
                  <span>{{ i18n.t('datasets.openDataset') }}</span>
                  <app-icon name="arrowRight" svgClass="w-3.5 h-3.5 transform group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </article>
          }
        </div>
      }
    </main>
  `
})
export class DatasetListComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly cbsApi = inject(CbsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly nav = inject(NavigationStateService);

  readonly displayLimit = 80;

  readonly isSearchMode = signal<boolean>(false);
  readonly isMapCatalogMode = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly themeId = signal<number | null>(null);
  readonly rootThemeNode = signal<ThemeTreeNode | null>(null);
  readonly selectedSubTheme = signal<ThemeTreeNode | null>(null);
  readonly selectedDeepSubTheme = signal<ThemeTreeNode | null>(null);
  readonly showAllSubthemes = signal<boolean>(false);

  readonly rawTables = signal<CbsTableSummary[]>([]);
  readonly loading = signal<boolean>(true);
  readonly localFilter = signal<string>('');
  readonly includeDiscontinued = signal<boolean>(false);
  readonly onlyWithMap = signal<boolean>(false);

  readonly visibleSubthemes = computed(() => {
    const children = this.rootThemeNode()?.children || [];
    if (this.showAllSubthemes() || children.length <= 8) return children;
    return children.slice(0, 8);
  });

  readonly discontinuedCount = computed(
    () => this.rawTables().filter((t) => !this.cbsApi.isTableActive(t)).length
  );

  readonly mapSupportedCount = computed(() => {
    const showStopped = this.includeDiscontinued();
    return this.rawTables().filter(
      (t) => (showStopped || this.cbsApi.isTableActive(t)) && this.cbsApi.hasMapSupport(t)
    ).length;
  });

  readonly filteredTables = computed(() => {
    const query = this.localFilter().trim().toLowerCase();
    const showStopped = this.includeDiscontinued();
    const mapOnly = this.onlyWithMap();

    return this.rawTables().filter((t) => {
      if (!showStopped && !this.cbsApi.isTableActive(t)) return false;
      if (mapOnly && !this.cbsApi.hasMapSupport(t)) return false;
      if (!query) return true;
      return (
        (t.Title || '').toLowerCase().includes(query) ||
        (t.ShortTitle || '').toLowerCase().includes(query) ||
        (t.Summary || '').toLowerCase().includes(query) ||
        (t.Identifier || '').toLowerCase().includes(query)
      );
    });
  });

  readonly visibleTables = computed(() => this.filteredTables().slice(0, this.displayLimit));

  constructor() {
    effect(() => {
      const lang = this.i18n.lang();
      const searchMode = this.isSearchMode();
      const mapCatalog = this.isMapCatalogMode();
      const q = this.searchQuery();
      const tid = this.themeId();

      if (mapCatalog) {
        void this.loadAllMapCatalog(lang);
      } else if (searchMode && q) {
        void this.loadSearchResults(lang, q);
      } else if (!searchMode && tid !== null) {
        void this.loadTheme(lang, tid);
      }
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('themeId');
      if (idParam !== null) {
        this.isSearchMode.set(false);
        this.isMapCatalogMode.set(false);
        this.themeId.set(Number(idParam));
        this.selectedSubTheme.set(null);
        this.selectedDeepSubTheme.set(null);
        this.showAllSubthemes.set(false);
      }
    });

    this.route.queryParamMap.subscribe((qParams) => {
      const q = qParams.get('q');
      const mapOnly = qParams.get('map') === '1';
      if (mapOnly) {
        this.isSearchMode.set(true);
        this.isMapCatalogMode.set(true);
        this.onlyWithMap.set(true);
        this.searchQuery.set('');
        this.themeId.set(null);
        this.nav.setThemeContext(null, this.i18n.t('datasets.mapCatalogTitle'), { map: '1' });
      } else if (q !== null) {
        this.isSearchMode.set(true);
        this.isMapCatalogMode.set(false);
        this.searchQuery.set(q);
        this.themeId.set(null);
        this.nav.setThemeContext(null, `"${q}"`, { q });
      }
    });
  }

  async loadTheme(lang = this.i18n.lang(), id: number): Promise<void> {
    this.loading.set(true);
    try {
      const tree = await this.cbsApi.getThemeTree(lang);
      const found = this.findThemeNode(tree, id);
      if (!found) {
        this.router.navigate(['/']);
        return;
      }
      this.rootThemeNode.set(found);
      this.nav.setThemeContext(found.theme.ID, found.theme.Title);

      const tables = await this.cbsApi.getTablesForThemeNode(lang, found);
      this.rawTables.set(tables);
    } finally {
      this.loading.set(false);
    }
  }

  async selectSubTheme(node: ThemeTreeNode | null): Promise<void> {
    this.selectedSubTheme.set(node);
    this.selectedDeepSubTheme.set(null);
    const target = node ?? this.rootThemeNode();
    if (!target) return;

    this.loading.set(true);
    try {
      const tables = await this.cbsApi.getTablesForThemeNode(this.i18n.lang(), target);
      this.rawTables.set(tables);
    } finally {
      this.loading.set(false);
    }
  }

  async selectDeepSubTheme(node: ThemeTreeNode | null): Promise<void> {
    this.selectedDeepSubTheme.set(node);
    const target = node ?? this.selectedSubTheme() ?? this.rootThemeNode();
    if (!target) return;

    this.loading.set(true);
    try {
      const tables = await this.cbsApi.getTablesForThemeNode(this.i18n.lang(), target);
      this.rawTables.set(tables);
    } finally {
      this.loading.set(false);
    }
  }

  async loadSearchResults(lang = this.i18n.lang(), q: string): Promise<void> {
    this.loading.set(true);
    try {
      const results = await this.cbsApi.searchCatalogTables(lang, q);
      this.rawTables.set(results);
    } finally {
      this.loading.set(false);
    }
  }

  async loadAllMapCatalog(lang = this.i18n.lang()): Promise<void> {
    this.loading.set(true);
    try {
      const all = await this.cbsApi.getCatalogTables(lang);
      this.rawTables.set(all);
    } finally {
      this.loading.set(false);
    }
  }

  openDataset(table: CbsTableSummary): void {
    this.router.navigate(['/dataset', table.Identifier]);
  }

  openDatasetOnMap(event: MouseEvent, table: CbsTableSummary): void {
    event.stopPropagation();
    this.router.navigate(['/dataset', table.Identifier], {
      queryParams: { chart: 'map' }
    });
  }

  cleanSummary(summary: string): string {
    return summary.replace(/\s+/g, ' ').trim();
  }

  getIconForText(text: string): IconName {
    return resolveTopicIcon(text);
  }

  getDatasetIcon(table: CbsTableSummary): IconName {
    const specific = resolveTopicIcon(table.Title);
    if (specific !== 'chart') return specific;
    const themeTitle = this.rootThemeNode()?.theme.Title;
    return themeTitle ? resolveTopicIcon(themeTitle) : 'chart';
  }

  getThemeHeaderTone(title: string): string {
    const tone = resolveTopicTone(resolveTopicIcon(title));
    if (tone === 'polder') return 'bg-polder-50 text-polder-600 border-polder-100';
    if (tone === 'ochre') return 'bg-ochre-50 text-ochre-600 border-ochre-100';
    return 'bg-cobalt-50 text-cobalt-600 border-cobalt-100';
  }

  getDatasetCardTone(table: CbsTableSummary): string {
    const tone = resolveTopicTone(this.getDatasetIcon(table));
    if (tone === 'polder') {
      return 'bg-polder-50 text-polder-600 border-polder-100 group-hover:bg-polder-600 group-hover:text-white group-hover:border-polder-600';
    }
    if (tone === 'ochre') {
      return 'bg-ochre-50 text-ochre-600 border-ochre-100 group-hover:bg-ochre-500 group-hover:text-white group-hover:border-ochre-500';
    }
    return 'bg-cobalt-50 text-cobalt-600 border-cobalt-100 group-hover:bg-cobalt-600 group-hover:text-white group-hover:border-cobalt-600';
  }

  private findThemeNode(nodes: ThemeTreeNode[], id: number): ThemeTreeNode | null {
    for (const node of nodes) {
      if (node.theme.ID === id) return node;
      const child = this.findThemeNode(node.children, id);
      if (child) return child;
    }
    return null;
  }
}
