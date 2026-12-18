import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AppLanguage, CbsArticle } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { cleanArticleHtml, parseArticleBody } from '../../utils/article-parser';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import { ExportBarComponent } from '../shared/export-bar.component';
import { ArticleFigureComponent } from './article-figure.component';

/** Reads a CBS article inside the viewer. */
@Component({
  selector: 'app-article-page',
  standalone: true,
  imports: [RouterLink, SearchHeroComponent, ExportBarComponent, ArticleFigureComponent],
  template: `
    <main class="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-9 animate-rise">
      <app-search-hero kind="news" />

      @if (article(); as a) {
        <article class="mt-8" [attr.lang]="lang()">
          <p class="text-sm text-ink-500">
            {{ i18n.formatDate(a.ReleaseTime) }}
            @if (a.Themes?.length) {
              <span> · {{ a.Themes!.join(', ') }}</span>
            }
          </p>
          <h1 class="text-2xl sm:text-4xl font-semibold tracking-tight text-ink-900 mt-1 mb-4">{{ a.Title }}</h1>
          <app-export-bar [data]="false" />

          @if (lead()) {
            <div class="article-text mt-6 font-semibold" [innerHTML]="lead()"></div>
          }
          @if (parsed().keyPoints.length > 0) {
            <ul class="mt-6 bg-cobalt-50 border border-cobalt-100 rounded-2xl px-5 py-4 space-y-1.5 list-disc list-inside text-ink-900">
              @for (point of parsed().keyPoints; track $index) {
                <li>{{ point }}</li>
              }
            </ul>
          }

          @for (block of parsed().blocks; track $index) {
            @if (block.kind === 'html') {
              <div class="article-text mt-5" [innerHTML]="block.html"></div>
            } @else {
              <app-article-figure [figure]="block.figure" [lang]="lang()" />
            }
          }

          @if (!lead() && parsed().blocks.length === 0 && parsed().keyPoints.length === 0) {
            <p class="mt-6 text-sm text-ink-500">{{ i18n.t('article.noText') }}</p>
          }

          @if (footnote()) {
            <div class="article-text mt-5 text-sm" [innerHTML]="footnote()"></div>
          }
          <p class="mt-8 pt-4 border-t border-paper-300 text-xs text-ink-500">{{ i18n.t('article.source') }}</p>

          @if (a.TaxonomyTags?.length) {
            <section class="mt-6 print:hidden">
              <h2 class="text-sm font-semibold text-ink-900 mb-2">{{ i18n.t('article.more') }}</h2>
              <ul class="space-y-1.5 text-sm">
                @for (tag of a.TaxonomyTags; track tag) {
                  <li class="flex flex-wrap gap-x-4">
                    <span class="text-ink-900 min-w-40">{{ tag }}</span>
                    <a routerLink="/nieuws" [queryParams]="{ q: tag }" class="font-semibold text-cobalt-600 hover:underline">{{ i18n.t('search.kind.news') }}</a>
                    <a routerLink="/search" [queryParams]="{ q: tag }" class="font-semibold text-cobalt-600 hover:underline">{{ i18n.t('search.kind.data') }}</a>
                  </li>
                }
              </ul>
            </section>
          }
        </article>
      } @else if (loading()) {
        <p class="mt-8 text-sm text-ink-500">{{ i18n.t('article.loading') }}</p>
      } @else {
        <div class="mt-8 bg-white border border-paper-300 rounded-2xl shadow-sheet p-8 text-center text-sm text-ink-500">
          <p class="mb-3">{{ i18n.t(failed() ? 'article.error' : 'article.notFound') }}</p>
          @if (failed()) {
            <button type="button" (click)="load()" class="font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('home.retry') }}</button>
          } @else {
            <a routerLink="/nieuws" class="font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('news.all') }}</a>
          }
        </div>
      }
    </main>
  `
})
export class ArticlePageComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  /** For /nieuws/link?url=…: a link between CBS articles, looked up by its address. */
  readonly url = input<string>();

  readonly article = signal<CbsArticle | null>(null);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly lang = computed((): AppLanguage => (this.article()?.Language?.startsWith('en') ? 'en' : 'nl'));
  readonly parsed = computed(() => {
    const a = this.article();
    return a ? parseArticleBody(a, this.lang()) : { keyPoints: [], blocks: [] };
  });
  readonly lead = computed(() => cleanArticleHtml(this.article()?.LeadText ?? null, this.article()?.Url ?? ''));
  readonly footnote = computed(() => cleanArticleHtml(this.article()?.Footnote ?? null, this.article()?.Url ?? ''));

  constructor() {
    inject(NavigationStateService).setSection('news');
    effect(() => {
      this.id();
      this.url();
      void this.load();
    });
  }

  async load(): Promise<void> {
    const id = this.id();
    const url = this.url();
    this.loading.set(true);
    this.failed.set(false);
    this.article.set(null);
    try {
      if (id === 'link') {
        const target = await this.content.findArticleIdByUrl(url ?? '');
        if (id !== this.id() || url !== this.url()) return;
        if (target) {
          await this.router.navigate(['/nieuws', target], { replaceUrl: true });
          return;
        }
      } else {
        const article = await this.content.getArticle(id);
        if (id !== this.id()) return;
        this.article.set(article);
      }
    } catch {
      if (id !== this.id()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }
}
