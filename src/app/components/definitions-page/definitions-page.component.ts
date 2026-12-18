import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppLanguage, CbsDefinition, CbsDefinitionSummary } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import { ExportBarComponent } from '../shared/export-bar.component';

const PAGE = 60;

/** Explanations of CBS terms. */
@Component({
  selector: 'app-definitions-page',
  standalone: true,
  imports: [RouterLink, SearchHeroComponent, ExportBarComponent],
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 animate-rise">
      <app-search-hero kind="definitions" [query]="q()" />

      <div class="mt-7 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-900">{{ i18n.t('definitions.heading') }}</h1>
          @if (!loading() && !failed()) {
            <p class="text-sm text-ink-500 mt-1">{{ i18n.t('definitions.count', { count: i18n.formatNumber(matches().length) }) }}</p>
          }
        </div>
        <app-export-bar [data]="false" />
      </div>

      <div class="bg-white border border-paper-300 rounded-2xl shadow-sheet divide-y divide-paper-200/90 overflow-hidden">
        @if (loading()) {
          <p class="p-8 text-center text-sm text-ink-500">{{ i18n.t('definitions.loading') }}</p>
        } @else if (failed()) {
          <div class="p-8 text-center text-sm text-ink-500">
            <p class="mb-3">{{ i18n.t('definitions.error') }}</p>
            <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('home.retry') }}</button>
          </div>
        } @else {
          @for (d of matches().slice(0, limit()); track d.UniqueId) {
            <div>
              <button
                type="button"
                (click)="toggle(d)"
                [attr.aria-expanded]="openId() === d.UniqueId"
                class="w-full text-left px-4 sm:px-6 py-3 hover:bg-cobalt-50/45 focus:outline-none focus:bg-cobalt-50/60 transition-colors"
              >
                <span class="block text-sm font-semibold text-ink-900">{{ d.Title }}</span>
                @if (d.Themes?.length) {
                  <span class="block text-xs text-ink-500 mt-0.5">{{ d.Themes!.join(', ') }}</span>
                }
              </button>
              @if (openId() === d.UniqueId) {
                <div class="px-4 sm:px-6 pb-4">
                  @if (detail(); as text) {
                    <div class="article-text text-sm" [innerHTML]="text"></div>
                  } @else {
                    <p class="text-sm text-ink-500">{{ i18n.t(detailLoading() ? 'definitions.loading' : 'definitions.noText') }}</p>
                  }
                  <div class="flex gap-4 mt-3 text-sm font-semibold text-cobalt-600 print:hidden">
                    <a routerLink="/search" [queryParams]="{ q: d.Title.trim() }" class="hover:underline">{{ i18n.t('definitions.findData') }}</a>
                    <a routerLink="/nieuws" [queryParams]="{ q: d.Title.trim() }" class="hover:underline">{{ i18n.t('definitions.findNews') }}</a>
                  </div>
                </div>
              }
            </div>
          } @empty {
            <p class="p-8 text-center text-sm text-ink-500">{{ i18n.t('definitions.empty') }}</p>
          }
        }
      </div>

      @if (matches().length > limit()) {
        <button
          type="button"
          (click)="limit.set(limit() + PAGE)"
          class="mt-5 print:hidden px-4 py-2 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white text-sm font-semibold transition-colors"
        >
          {{ i18n.t('news.more') }}
        </button>
      }
    </main>
  `
})
export class DefinitionsPageComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);

  readonly q = input<string>();

  readonly PAGE = PAGE;
  readonly limit = signal(PAGE);
  readonly all = signal<CbsDefinitionSummary[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly openId = signal<string | null>(null);
  readonly detail = signal<string | null>(null);
  readonly detailLoading = signal(false);

  readonly matches = computed(() => {
    const terms = (this.q() ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return this.all();
    const query = terms.join(' ');
    // Terms that start with the query come first
    const rank = (d: CbsDefinitionSummary): number => (d.Title.trim().toLowerCase().startsWith(query) ? 0 : 1);
    return this.all()
      .filter((d) => terms.every((t) => d.Title.toLowerCase().includes(t)))
      .sort((a, b) => rank(a) - rank(b));
  });

  constructor() {
    inject(NavigationStateService).setSection('definitions');
    effect(() => {
      void this.load(this.i18n.lang());
    });
    effect(() => {
      this.q();
      this.limit.set(PAGE);
      this.openId.set(null);
    });
  }

  async load(lang: AppLanguage): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const all = await this.content.getDefinitions(lang);
      if (lang !== this.i18n.lang()) return;
      this.all.set(all);
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  async toggle(summary: CbsDefinitionSummary): Promise<void> {
    const id = summary.UniqueId;
    if (this.openId() === id) {
      this.openId.set(null);
      return;
    }
    this.openId.set(id);
    this.detail.set(null);
    this.detailLoading.set(true);
    let definition: CbsDefinition | null = null;
    try {
      definition = await this.content.getDefinition(id);
    } catch {
      // Shown as "no explanation available"; opening it again retries
    }
    if (this.openId() !== id) return;
    const text = [definition?.LeadText, definition?.Body ?? definition?.Description].filter(Boolean).join('<br><br>');
    // CBS links lead out of the viewer, so keep only their text
    this.detail.set(text.replace(/<\/?a\b[^>]*>/gi, '') || null);
    this.detailLoading.set(false);
  }
}
