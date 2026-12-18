import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { AppLanguage, CbsCalendarItem } from '../../models/cbs.models';
import { CbsContentService } from '../../services/cbs-content.service';
import { ExportService } from '../../services/export.service';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { matchesQuery } from '../../utils/text-search';
import { SearchHeroComponent } from '../search-hero/search-hero.component';
import { ExportAction, ExportBarComponent } from '../shared/export-bar.component';

/** Which figures will CBS publish, and when? */
@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports: [SearchHeroComponent, ExportBarComponent],
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 animate-rise">
      <app-search-hero kind="calendar" [query]="q()" />

      <div class="mt-7 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-semibold tracking-tight text-ink-900">{{ i18n.t('calendar.heading') }}</h1>
          @if (!loading() && !failed()) {
            <p class="text-sm text-ink-500 mt-1">{{ i18n.t('calendar.count', { count: matches().length }) }}</p>
          }
        </div>
        @if (matches().length > 0) {
          <app-export-bar (action)="export($event)" />
        }
      </div>

      @if (loading()) {
        <p class="text-sm text-ink-500">{{ i18n.t('calendar.loading') }}</p>
      } @else if (failed()) {
        <div class="text-sm text-ink-500">
          <p class="mb-3">{{ i18n.t('calendar.error') }}</p>
          <button type="button" (click)="load(i18n.lang())" class="font-semibold text-cobalt-600 hover:text-cobalt-700">{{ i18n.t('home.retry') }}</button>
        </div>
      } @else {
        @for (day of days(); track day.date) {
          <section class="relative pl-6 sm:pl-8 pb-5 border-l-2 border-paper-300 ml-1.5 break-inside-avoid">
            <span class="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-polder-600" aria-hidden="true"></span>
            <h2 class="text-sm font-semibold text-ink-900 mb-1.5 first-letter:uppercase">{{ day.label }}</h2>
            <ul class="space-y-1.5">
              @for (item of day.items; track item.UniqueId) {
                <li class="text-sm text-ink-900">
                  {{ item.Title }}
                  @if (item.ReportingPeriod) {
                    <span class="text-ink-500"> · {{ i18n.t('calendar.about') }} {{ item.ReportingPeriod }}</span>
                  }
                </li>
              }
            </ul>
          </section>
        } @empty {
          <p class="text-sm text-ink-500">{{ i18n.t('calendar.empty') }}</p>
        }
      }
    </main>
  `
})
export class CalendarPageComponent {
  readonly i18n = inject(I18nService);
  private readonly content = inject(CbsContentService);
  private readonly exporter = inject(ExportService);

  readonly q = input<string>();

  readonly all = signal<CbsCalendarItem[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly matches = computed(() => {
    const query = this.q()?.trim();
    if (!query) return this.all();
    return this.all().filter((e) => matchesQuery([e.Title, ...(e.Themes ?? [])].join(' '), query));
  });

  readonly days = computed(() => {
    const format = new Intl.DateTimeFormat(this.i18n.lang() === 'nl' ? 'nl-NL' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const days: { date: string; label: string; items: CbsCalendarItem[] }[] = [];
    for (const item of this.matches()) {
      const date = item.PlannedPublicationTime.slice(0, 10);
      if (days[days.length - 1]?.date !== date) {
        days.push({ date, label: format.format(new Date(item.PlannedPublicationTime)), items: [] });
      }
      days[days.length - 1].items.push(item);
    }
    return days;
  });

  constructor() {
    inject(NavigationStateService).setSection('calendar');
    effect(() => {
      void this.load(this.i18n.lang());
    });
  }

  async load(lang: AppLanguage): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    try {
      const all = await this.content.getCalendar(lang);
      if (lang !== this.i18n.lang()) return;
      this.all.set(all);
    } catch {
      if (lang !== this.i18n.lang()) return;
      this.failed.set(true);
    }
    this.loading.set(false);
  }

  export(action: ExportAction): void {
    const lang = this.i18n.lang();
    const nl = lang === 'nl';
    const base = ['cbs', nl ? 'kalender' : 'calendar', this.q()].filter(Boolean).join('-');
    const sheet = {
      name: nl ? 'Kalender' : 'Calendar',
      headers: nl ? ['Datum', 'Publicatie', 'Periode', 'Thema’s'] : ['Date', 'Publication', 'Period', 'Themes'],
      rows: this.matches().map((e) => [
        e.PlannedPublicationTime.slice(0, 10),
        e.Title.trim(),
        e.ReportingPeriod,
        (e.Themes ?? []).join(', ')
      ])
    };
    if (action === 'csv') {
      this.exporter.exportSheetCsv(base, sheet, nl ? 'Bron: CBS' : 'Source: CBS', lang);
    } else {
      this.exporter.exportSheetsExcel(
        base,
        [sheet],
        [[nl ? 'Bron' : 'Source', 'Centraal Bureau voor de Statistiek (CBS)']],
        lang
      );
    }
  }
}
