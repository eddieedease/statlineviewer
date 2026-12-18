import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SearchKind } from '../../models/cbs.models';
import { I18nService } from '../../services/i18n.service';
import { IconComponent, IconName } from '../shared/icon.component';

const KINDS: { kind: SearchKind; icon: IconName; path: string }[] = [
  { kind: 'data', icon: 'chart', path: '/search' },
  { kind: 'news', icon: 'clock', path: '/nieuws' },
  { kind: 'definitions', icon: 'info', path: '/begrippen' },
  { kind: 'calendar', icon: 'calendar', path: '/kalender' }
];

/** Search bar with a choice of what to search for. Used on the home page and every result page. */
@Component({
  selector: 'app-search-hero',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="print:hidden">
      <div role="group" [attr.aria-label]="i18n.t('search.kindLabel')" class="flex flex-wrap gap-1.5 mb-2.5">
        @for (k of kinds; track k.kind) {
          <button
            type="button"
            (click)="select(k.kind)"
            [attr.aria-pressed]="active() === k.kind"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-sm font-semibold transition-colors"
            [class]="active() === k.kind
              ? 'bg-ink-900 text-white border-ink-900'
              : 'bg-white text-ink-700 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
          >
            <app-icon [name]="k.icon" svgClass="w-4 h-4" />
            <span>{{ i18n.t('search.kind.' + k.kind) }}</span>
          </button>
        }
      </div>

      <form
        (ngSubmit)="submit()"
        class="flex items-center gap-2 bg-white border border-paper-300 rounded-2xl p-1.5 shadow-sheet focus-within:border-cobalt-600 focus-within:ring-4 focus-within:ring-cobalt-100/60 transition-all"
      >
        <div class="pl-3 text-ink-400 shrink-0">
          <app-icon name="search" svgClass="w-4 h-4" />
        </div>
        <input
          type="search"
          name="searchText"
          [ngModel]="text()"
          (ngModelChange)="text.set($event)"
          [placeholder]="i18n.t('search.placeholder.' + active())"
          [attr.aria-label]="i18n.t('search.placeholder.' + active())"
          class="flex-1 min-w-0 py-2 pr-2 bg-transparent text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
        />
        <button
          type="submit"
          class="px-4 py-2 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white font-semibold text-xs sm:text-sm transition-colors shrink-0 inline-flex items-center gap-1.5"
        >
          <span>{{ i18n.t('home.searchButton') }}</span>
          <app-icon name="arrowRight" svgClass="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  `
})
export class SearchHeroComponent {
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly kind = input<SearchKind>('data');
  readonly query = input<string | undefined>('');
  /** On result pages, picking another kind repeats the search right away. */
  readonly searchOnSelect = input(true);

  readonly kindChange = output<SearchKind>();

  readonly kinds = KINDS;
  readonly active = signal<SearchKind>('data');
  readonly text = signal('');

  constructor() {
    effect(() => this.active.set(this.kind()));
    effect(() => this.text.set(this.query() ?? ''));
  }

  select(kind: SearchKind): void {
    this.active.set(kind);
    this.kindChange.emit(kind);
    if (this.searchOnSelect()) this.submit();
  }

  search(text: string): void {
    this.text.set(text);
    this.submit();
  }

  submit(): void {
    const q = this.text().trim();
    const { kind, path } = KINDS.find((k) => k.kind === this.active())!;
    // The dataset list needs a search term; without one, browse by theme on the home page
    if (kind === 'data' && !q) {
      this.router.navigate(['/']);
      return;
    }
    this.router.navigate([path], { queryParams: q ? { q } : {} });
  }
}
