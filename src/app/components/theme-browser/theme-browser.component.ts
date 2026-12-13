import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CbsApiService, QUICK_START_PRESETS } from '../../services/cbs-api.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { QuickStartPreset, ThemeTreeNode } from '../../models/cbs.models';
import {
  IconComponent,
  IconName,
  resolveTopicIcon,
  resolveTopicTone
} from '../shared/icon.component';

@Component({
  selector: 'app-theme-browser',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 animate-rise">
      <!-- Compact Search & Title Strip -->
      <section class="mb-6">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
          <div>
            <h1 class="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-900">
              {{ i18n.t('home.title') }}
            </h1>
            <p class="text-sm text-ink-500 mt-1">
              {{ i18n.t('home.themesSubtitle') }}
            </p>
          </div>
        </div>

        <!-- Compact Search Bar -->
        <form (ngSubmit)="submitSearch()" class="flex items-center gap-2 bg-white border border-paper-300 rounded-2xl p-1.5 shadow-sheet focus-within:border-cobalt-600 focus-within:ring-4 focus-within:ring-cobalt-100/60 transition-all">
          <div class="pl-3 text-ink-400 shrink-0">
            <app-icon name="search" svgClass="w-4 h-4" />
          </div>
          <input
            type="text"
            name="searchQuery"
            [(ngModel)]="searchQuery"
            [placeholder]="i18n.t('home.searchPlaceholder')"
            class="flex-1 py-2 pr-2 bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
          <button
            type="submit"
            class="px-4 py-2 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white font-semibold text-xs sm:text-sm transition-colors shrink-0 inline-flex items-center gap-1.5"
          >
            <span>{{ i18n.t('home.searchButton') }}</span>
            <app-icon name="arrowRight" svgClass="w-3.5 h-3.5" />
          </button>
        </form>

        <!-- Subtle Search Chips -->
        <div class="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          <span class="text-ink-400 mr-0.5">{{ i18n.lang() === 'nl' ? 'Snel zoeken:' : 'Quick search:' }}</span>
          @for (chip of exampleQueries(); track chip) {
            <button
              type="button"
              (click)="quickSearch(chip)"
              class="px-2.5 py-0.5 rounded-full bg-white/80 hover:bg-cobalt-50 text-ink-600 hover:text-cobalt-700 border border-paper-300/80 hover:border-cobalt-200 transition-colors"
            >
              {{ chip }}
            </button>
          }
          <button
            type="button"
            (click)="browseMapDatasets()"
            class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cobalt-50 hover:bg-cobalt-600 text-cobalt-700 hover:text-white border border-cobalt-200 hover:border-cobalt-600 font-semibold transition-colors"
          >
            <app-icon name="map" svgClass="w-3 h-3" />
            <span>{{ i18n.t('home.browseMapDatasets') }}</span>
          </button>
        </div>
      </section>

      <!-- Popular Questions — Collapsed by default -->
      <section class="mb-7 bg-white border border-paper-300 rounded-2xl shadow-sheet overflow-hidden">
        <button
          type="button"
          (click)="popularOpen.set(!popularOpen())"
          class="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-paper-50 transition-colors"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-ochre-50 text-ochre-600 border border-ochre-100 flex items-center justify-center shrink-0">
              <app-icon name="sparkles" svgClass="w-4 h-4" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-semibold text-ink-900 flex items-center gap-2">
                <span>{{ i18n.t('home.popularTitle') }}</span>
                <span class="font-mono text-[11px] font-medium px-2 py-0.5 rounded-full bg-paper-100 text-ink-500">
                  {{ presets.length }}
                </span>
              </div>
              <div class="text-xs text-ink-500 truncate">
                {{ i18n.t('home.popularSubtitle') }}
              </div>
            </div>
          </div>

          <div
            class="w-7 h-7 rounded-full bg-paper-100 text-ink-500 flex items-center justify-center transition-transform shrink-0"
            [class.rotate-180]="popularOpen()"
          >
            <app-icon name="chevronDown" svgClass="w-4 h-4" />
          </div>
        </button>

        @if (popularOpen()) {
          <div class="px-4 sm:px-5 pb-4 pt-1 border-t border-paper-200 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-rise">
            @for (preset of presets; track preset.id) {
              <button
                type="button"
                (click)="openPreset(preset)"
                class="group text-left bg-paper-50/70 hover:bg-white border border-paper-200 hover:border-cobalt-400 rounded-xl p-3.5 transition-all flex items-start gap-3"
              >
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  [class]="preset.accent === 'ochre'
                    ? 'bg-ochre-50 text-ochre-600 border border-ochre-100'
                    : preset.accent === 'polder'
                      ? 'bg-polder-50 text-polder-600 border border-polder-100'
                      : 'bg-cobalt-50 text-cobalt-600 border border-cobalt-100'"
                >
                  <app-icon [name]="getPresetIcon(preset.id)" svgClass="w-5 h-5" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <span class="text-sm font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors truncate">
                        {{ i18n.lang() === 'nl' ? preset.titleNl : preset.titleEn }}
                      </span>
                      @if (preset.hasMap) {
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-cobalt-50 text-cobalt-700 border border-cobalt-200 text-[10px] font-semibold shrink-0">
                          <app-icon name="map" svgClass="w-2.5 h-2.5" />
                          <span>{{ i18n.t('datasets.mapBadge') }}</span>
                        </span>
                      }
                    </div>
                    <app-icon name="arrowRight" svgClass="w-4 h-4 text-ink-400 group-hover:text-cobalt-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                  <p class="text-xs text-ink-500 line-clamp-1 mt-0.5">
                    {{ i18n.lang() === 'nl' ? preset.questionNl : preset.questionEn }}
                  </p>
                </div>
              </button>
            }
          </div>
        }
      </section>

      <!-- CBS Themes — Clean Scannable List with Large Vector Icons -->
      <section>
        <div class="flex items-center justify-between gap-2 mb-3 px-1">
          <h2 class="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">
            {{ i18n.t('home.themesTitle') }}
          </h2>
          @if (!loading() && themes().length > 0) {
            <span class="text-xs text-ink-400 tabular-nums">
              {{ themes().length }} {{ i18n.lang() === 'nl' ? 'thema’s' : 'themes' }}
            </span>
          }
        </div>

        @if (loading()) {
          <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet divide-y divide-paper-200 overflow-hidden">
            @for (s of skeletons; track s) {
              <div class="px-5 py-4 flex items-center gap-4 animate-pulse">
                <div class="w-12 h-12 rounded-xl bg-paper-200 shrink-0"></div>
                <div class="flex-1 space-y-2">
                  <div class="h-4 bg-paper-200 rounded w-1/3"></div>
                  <div class="h-3 bg-paper-100 rounded w-1/2"></div>
                </div>
              </div>
            }
          </div>
        } @else if (error()) {
          <div class="bg-white border border-ochre-500/40 rounded-2xl p-8 text-center shadow-sheet">
            <p class="text-ink-900 font-semibold mb-1.5">{{ i18n.t('home.errorThemes') }}</p>
            <p class="text-xs text-ink-500 font-mono mb-4">{{ error() }}</p>
            <button
              type="button"
              (click)="loadThemes()"
              class="px-4 py-2 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white text-sm font-semibold transition-colors"
            >
              {{ i18n.t('home.retry') }}
            </button>
          </div>
        } @else {
          <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet divide-y divide-paper-200/90 overflow-hidden">
            @for (node of themes(); track node.theme.ID) {
              <button
                type="button"
                (click)="openTheme(node)"
                class="group w-full text-left px-4 sm:px-6 py-4 hover:bg-cobalt-50/45 transition-colors flex items-center gap-4 sm:gap-5 focus:outline-none focus:bg-cobalt-50/60"
              >
                <!-- Large Crisp Vector Icon Tile -->
                <div
                  class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 border transition-all group-hover:scale-105"
                  [class]="getToneClasses(node.theme.Title)"
                >
                  <app-icon [name]="getIcon(node.theme.Title)" svgClass="w-6 h-6 sm:w-7 sm:h-7" />
                </div>

                <!-- Theme Title & Concise Sub-theme Teaser -->
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2.5">
                    <h3 class="text-base sm:text-lg font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors truncate">
                      {{ node.theme.Title }}
                    </h3>
                  </div>

                  @if (node.children.length > 0) {
                    <p class="text-xs sm:text-sm text-ink-500 truncate mt-0.5">
                      {{ formatSubthemePreview(node) }}
                    </p>
                  }
                </div>

                <!-- Sub-theme Count & Subtle Arrow -->
                <div class="flex items-center gap-3 shrink-0">
                  <span class="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-paper-100 group-hover:bg-white text-ink-500 border border-paper-200/80 tabular-nums">
                    {{ node.children.length }} {{ i18n.t('home.subthemesCount') }}
                  </span>
                  <div class="w-8 h-8 rounded-full bg-paper-100 group-hover:bg-cobalt-600 text-ink-500 group-hover:text-white flex items-center justify-center transition-all">
                    <app-icon name="arrowRight" svgClass="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            }
          </div>
        }
      </section>
    </main>
  `
})
export class ThemeBrowserComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly cbsApi = inject(CbsApiService);
  private readonly nav = inject(NavigationStateService);
  private readonly router = inject(Router);

  readonly presets = QUICK_START_PRESETS;
  readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];

  readonly themes = signal<ThemeTreeNode[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly popularOpen = signal<boolean>(false); // Default collapsed!

  searchQuery = '';

  constructor() {
    effect(() => {
      const lang = this.i18n.lang();
      void this.loadThemes(lang);
    });
  }

  ngOnInit(): void {
    this.nav.setHome();
  }

  exampleQueries(): string[] {
    return this.i18n.lang() === 'nl'
      ? ['Huizenprijzen', 'Inflatie', 'Bevolking', 'Zonne-energie', 'Werkloosheid']
      : ['House prices', 'Inflation', 'Population', 'Energy', 'Unemployment'];
  }

  async loadThemes(lang = this.i18n.lang()): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const tree = await this.cbsApi.getThemeTree(lang);
      this.themes.set(tree);
      void this.cbsApi.getCatalogTables(lang).catch(() => {});
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.loading.set(false);
    }
  }

  submitSearch(): void {
    const q = this.searchQuery.trim();
    if (!q) return;
    this.router.navigate(['/search'], { queryParams: { q } });
  }

  quickSearch(term: string): void {
    this.searchQuery = term;
    this.submitSearch();
  }

  browseMapDatasets(): void {
    this.router.navigate(['/search'], { queryParams: { map: '1' } });
  }

  openPreset(preset: QuickStartPreset): void {
    const id = this.i18n.lang() === 'nl' ? preset.tableIdNl : preset.tableIdEn;
    this.router.navigate(['/dataset', id]);
  }

  openTheme(node: ThemeTreeNode): void {
    this.router.navigate(['/theme', node.theme.ID]);
  }

  getIcon(title: string): IconName {
    return resolveTopicIcon(title);
  }

  getPresetIcon(id: string): IconName {
    switch (id) {
      case 'population': return 'users';
      case 'inflation': return 'tag';
      case 'housing': return 'home';
      case 'labour': return 'briefcase';
      default: return 'chart';
    }
  }

  getToneClasses(title: string): string {
    const tone = resolveTopicTone(resolveTopicIcon(title));
    if (tone === 'polder') {
      return 'bg-polder-50 text-polder-600 border-polder-100 group-hover:bg-polder-600 group-hover:text-white group-hover:border-polder-600';
    }
    if (tone === 'ochre') {
      return 'bg-ochre-50 text-ochre-600 border-ochre-100 group-hover:bg-ochre-500 group-hover:text-white group-hover:border-ochre-500';
    }
    return 'bg-cobalt-50 text-cobalt-600 border-cobalt-100 group-hover:bg-cobalt-600 group-hover:text-white group-hover:border-cobalt-600';
  }

  formatSubthemePreview(node: ThemeTreeNode): string {
    const names = node.children.slice(0, 4).map((c) => c.theme.Title);
    const extra = node.children.length > 4 ? ` +${node.children.length - 4}` : '';
    return names.join(' · ') + extra;
  }
}
