import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppLanguage, CbsNewsItem } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { I18nService } from '../../services/i18n.service';

/** The latest news items, for the home page. */
@Component({
  selector: 'app-news-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section [attr.aria-busy]="loading()">
      <div class="divide-y divide-paper-200/90">
        @if (loading()) {
          @for (s of skeletons; track s) {
            <div class="px-4 sm:px-5 py-3.5 space-y-2 animate-pulse">
              <div class="h-4 bg-paper-200 rounded w-2/3"></div>
              <div class="h-3 bg-paper-100 rounded w-1/4"></div>
            </div>
          }
        } @else if (failed()) {
          <div class="px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-sm text-ink-500">
            <span>{{ i18n.t('news.error') }}</span>
            <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700 shrink-0">
              {{ i18n.t('home.retry') }}
            </button>
          </div>
        } @else {
          @for (item of items(); track item.UniqueId) {
            <a
              [routerLink]="['/nieuws', item.UniqueId]"
              class="group block px-4 sm:px-5 py-3 hover:bg-cobalt-50/45 focus:outline-none focus:bg-cobalt-50/60 transition-colors"
            >
              <h3 class="text-sm font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors">{{ item.Title }}</h3>
              <p class="text-xs text-ink-500 mt-0.5">
                {{ i18n.formatDate(item.ReleaseTime) }}
                @if (item.Themes?.length) {
                  <span> · {{ item.Themes!.join(', ') }}</span>
                }
              </p>
            </a>
          } @empty {
            <p class="px-4 sm:px-5 py-4 text-sm text-ink-500">{{ i18n.t('news.empty') }}</p>
          }
        }
        <a routerLink="/nieuws" class="block px-4 sm:px-5 py-3 text-sm font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('news.all') }}</a>
      </div>
    </section>
  `
})
export class NewsListComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);

  readonly skeletons = [1, 2, 3, 4, 5];
  readonly items = signal<CbsNewsItem[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  constructor() {
    effect(() => {
      void this.load(this.i18n.lang());
    });
  }

  async load(lang: AppLanguage): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const items = await this.content.getLatestNews(lang, this.skeletons.length);
      if (lang !== this.i18n.lang()) return; // language switched while loading
      this.items.set(items);
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }
}
