import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CbsApiService, QUICK_START_PRESETS } from '../../services/cbs-api.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { POPULAR_TOPICS } from '../../data/popular-topics.data';
import { QuickStartPreset, SearchKind, ThemeTreeNode } from '../../models/cbs.models';
import { CalendarListComponent } from '../calendar-list/calendar-list.component';
import { NewsListComponent } from '../news-list/news-list.component';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import { FoldComponent } from '../shared/fold.component';
import {
  IconComponent,
  IconName,
  resolveTopicIcon,
  resolveTopicTone
} from '../shared/icon.component';

@Component({
  selector: 'app-theme-browser',
  standalone: true,
  imports: [IconComponent, FoldComponent, SearchHeroComponent, NewsListComponent, CalendarListComponent],
  template: `
    <main class="max-w-3xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10 animate-rise">
      <h1 class="text-2xl sm:text-4xl font-semibold tracking-tight text-ink-900 mb-6">
        {{ i18n.t('home.title') }}
      </h1>

      <app-search-hero #hero [kind]="kind()" (kindChange)="kind.set($event)" [searchOnSelect]="false" />

      <div class="mt-8 bg-white border border-paper-300 rounded-2xl divide-y divide-paper-200 overflow-hidden">
        <app-fold class="block" [heading]="i18n.t('home.popular.' + kind())" [(open)]="popularOpen">
          <div class="px-4 sm:px-5 py-4">
            @if (kind() === 'data') {
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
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
            <div class="flex flex-wrap gap-2">
              @for (topic of topics(); track topic) {
                <button
                  type="button"
                  (click)="hero.search(topic)"
                  class="px-3 py-1.5 rounded-full border border-paper-300 hover:border-cobalt-500 text-sm text-ink-700 hover:text-cobalt-700 transition-colors"
                >
                  {{ topic }}
                </button>
              }
              @if (kind() === 'data') {
                <button
                  type="button"
                  (click)="browseMapDatasets()"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cobalt-200 bg-cobalt-50 hover:border-cobalt-500 text-sm text-cobalt-700 transition-colors"
                >
                  <app-icon name="map" svgClass="w-3.5 h-3.5" />
                  <span>{{ i18n.t('home.browseMapDatasets') }}</span>
                </button>
              }
            </div>
          </div>
        </app-fold>

        <app-fold class="block" [heading]="i18n.t('home.themesTitle')" [(open)]="themesOpen">
          @if (loading()) {
            <p class="px-4 sm:px-5 py-4 text-sm text-ink-500">{{ i18n.t('home.loadingThemes') }}</p>
          } @else if (error()) {
            <div class="px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-sm text-ink-500">
              <span>{{ i18n.t('home.errorThemes') }}</span>
              <button type="button" (click)="loadThemes()" class="font-semibold text-cobalt-600 hover:text-cobalt-700 shrink-0">
                {{ i18n.t('home.retry') }}
              </button>
            </div>
          } @else {
            <div class="divide-y divide-paper-200/90">
            @for (node of themes(); track node.theme.ID) {
              <button
                type="button"
                (click)="openTheme(node)"
                class="group w-full text-left px-4 sm:px-5 py-3 hover:bg-cobalt-50/45 transition-colors flex items-center gap-4 sm:gap-5 focus:outline-none focus:bg-cobalt-50/60"
              >
                <!-- Large Crisp Vector Icon Tile -->
                <div
                  class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all group-hover:scale-105"
                  [class]="getToneClasses(node.theme.Title)"
                >
                  <app-icon [name]="getIcon(node.theme.Title)" svgClass="w-4 h-4" />
                </div>

                <!-- Theme Title & Concise Sub-theme Teaser -->
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2.5">
                    <h3 class="text-sm sm:text-base font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors truncate">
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
        </app-fold>

        <app-fold class="block" [heading]="i18n.t('news.title')" [(open)]="newsOpen">
          @if (newsOpen()) {
            <app-news-list />
          }
        </app-fold>

        <app-fold class="block" [heading]="i18n.t('calendar.soon')" [(open)]="calendarOpen">
          @if (calendarOpen()) {
            <app-calendar-list />
          }
        </app-fold>
      </div>
    </main>
  `
})
export class ThemeBrowserComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly cbsApi = inject(CbsApiService);
  private readonly nav = inject(NavigationStateService);
  private readonly router = inject(Router);

  readonly presets = QUICK_START_PRESETS;

  readonly themes = signal<ThemeTreeNode[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly kind = signal<SearchKind>('data');
  readonly topics = computed(() => POPULAR_TOPICS[this.kind()][this.i18n.lang()]);

  // Everything starts folded, so the search bar is what visitors see first
  readonly popularOpen = signal(false);
  readonly themesOpen = signal(false);
  readonly newsOpen = signal(false);
  readonly calendarOpen = signal(false);

  constructor() {
    effect(() => {
      const lang = this.i18n.lang();
      void this.loadThemes(lang);
    });
  }

  ngOnInit(): void {
    this.nav.setHome();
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
