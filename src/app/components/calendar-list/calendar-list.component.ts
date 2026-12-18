import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppLanguage, CbsCalendarItem } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { I18nService } from '../../services/i18n.service';

/** The next planned publications, for the home page. */
@Component({
  selector: 'app-calendar-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section [attr.aria-busy]="loading()">
      <div class="divide-y divide-paper-200/90">
        @if (loading()) {
          @for (s of skeletons; track s) {
            <div class="px-4 sm:px-5 py-3.5 animate-pulse"><div class="h-4 bg-paper-200 rounded w-3/4"></div></div>
          }
        } @else if (failed()) {
          <div class="px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-sm text-ink-500">
            <span>{{ i18n.t('calendar.error') }}</span>
            <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700 shrink-0">
              {{ i18n.t('home.retry') }}
            </button>
          </div>
        } @else {
          @for (item of items(); track item.UniqueId) {
            <div class="px-4 sm:px-5 py-3">
              <div class="text-sm font-semibold text-ink-900">{{ item.Title }}</div>
              <div class="text-xs text-ink-500 mt-0.5">
                {{ i18n.formatDate(item.PlannedPublicationTime) }}
                @if (item.ReportingPeriod) {
                  <span> · {{ i18n.t('calendar.about') }} {{ item.ReportingPeriod }}</span>
                }
              </div>
            </div>
          } @empty {
            <p class="px-4 sm:px-5 py-4 text-sm text-ink-500">{{ i18n.t('calendar.empty') }}</p>
          }
        }
        <a routerLink="/kalender" class="block px-4 sm:px-5 py-3 text-sm font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('calendar.all') }}</a>
      </div>
    </section>
  `
})
export class CalendarListComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);

  readonly skeletons = [1, 2, 3, 4, 5];
  readonly items = signal<CbsCalendarItem[]>([]);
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
      const now = Date.now();
      const items = (await this.content.getCalendar(lang)).filter(
        (e) => new Date(e.PlannedPublicationTime).getTime() > now
      );
      if (lang !== this.i18n.lang()) return;
      this.items.set(items.slice(0, this.skeletons.length));
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }
}
