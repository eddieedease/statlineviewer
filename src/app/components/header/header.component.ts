import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../services/i18n.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { AppLanguage } from '../../models/cbs.models';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="sticky top-0 z-30 border-b border-paper-300/90 bg-paper-50/92 backdrop-blur-md">
      <!-- Subtle Dutch editorial accent bar -->
      <div class="h-[3px] w-full flex">
        <div class="w-1/2 bg-cobalt-600"></div>
        <div class="w-1/4 bg-polder-600"></div>
        <div class="w-1/4 bg-ochre-500"></div>
      </div>

      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="h-16 flex items-center justify-between gap-4">
          <!-- Brand Wordmark -->
          <a
            routerLink="/"
            class="flex items-center gap-3 group focus:outline-none"
          >
            <div class="w-9 h-9 rounded-lg bg-ink-900 flex items-end justify-center gap-[3px] p-2 shadow-sm group-hover:bg-cobalt-700 transition-colors">
              <span class="w-[4px] h-2.5 rounded-[1px] bg-ochre-500"></span>
              <span class="w-[4px] h-4 rounded-[1px] bg-cobalt-100"></span>
              <span class="w-[4px] h-5 rounded-[1px] bg-polder-100"></span>
            </div>
            <div class="leading-tight">
              <div class="font-serif text-lg sm:text-xl font-semibold tracking-tight text-ink-900 flex items-center gap-1.5">
                StatLine<span class="text-cobalt-600">Viewer</span>
              </div>
              <div class="text-[11px] font-medium text-ink-400 tracking-wide uppercase hidden sm:block">
                {{ i18n.t('app.subtitle') }}
              </div>
            </div>
          </a>

          <!-- 4-Step Editorial Journey Rail (Desktop) -->
          @if (nav.section() === 'data' && nav.currentStep() > 1) {
          <nav aria-label="Stappen" class="hidden lg:flex items-center gap-1 bg-paper-100/90 border border-paper-300/80 rounded-full px-2 py-1">
            <button
              type="button"
              (click)="goStep1()"
              class="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all"
              [class]="nav.currentStep() === 1
                ? 'bg-ink-900 text-paper-50 shadow-sm'
                : 'text-ink-700 hover:bg-paper-200/80'"
            >
              <span
                class="w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center"
                [class]="nav.currentStep() === 1
                  ? 'bg-ochre-500 text-white'
                  : 'bg-polder-600 text-white'"
              >
                @if (nav.currentStep() > 1) { ✓ } @else { 1 }
              </span>
              <span>{{ i18n.t('app.step1') }}</span>
            </button>

            <span class="text-paper-300 text-xs select-none">›</span>

            <button
              type="button"
              [disabled]="nav.currentStep() < 2 && !nav.activeThemeId()"
              (click)="goStep2()"
              class="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all disabled:opacity-45 disabled:cursor-default"
              [class]="nav.currentStep() === 2
                ? 'bg-ink-900 text-paper-50 shadow-sm'
                : nav.currentStep() > 2
                  ? 'text-ink-700 hover:bg-paper-200/80'
                  : 'text-ink-400'"
            >
              <span
                class="w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center"
                [class]="nav.currentStep() === 2
                  ? 'bg-ochre-500 text-white'
                  : nav.currentStep() > 2
                    ? 'bg-polder-600 text-white'
                    : 'bg-paper-200 text-ink-500'"
              >
                @if (nav.currentStep() > 2) { ✓ } @else { 2 }
              </span>
              <span>{{ i18n.t('app.step2') }}</span>
            </button>

            <span class="text-paper-300 text-xs select-none">›</span>

            <div
              class="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all"
              [class]="nav.currentStep() === 3
                ? 'bg-ink-900 text-paper-50 shadow-sm'
                : nav.currentStep() === 4
                  ? 'text-ink-700'
                  : 'text-ink-400 opacity-50'"
            >
              <span
                class="w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center"
                [class]="nav.currentStep() === 3
                  ? 'bg-ochre-500 text-white'
                  : nav.currentStep() === 4
                    ? 'bg-polder-600 text-white'
                    : 'bg-paper-200 text-ink-500'"
              >
                @if (nav.currentStep() === 4) { ✓ } @else { 3 }
              </span>
              <span>{{ i18n.t('app.step3') }}</span>
            </div>

            <span class="text-paper-300 text-xs select-none">›</span>

            <div
              class="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all"
              [class]="nav.currentStep() === 4
                ? 'bg-cobalt-600 text-white shadow-sm'
                : 'text-ink-400 opacity-50'"
            >
              <span
                class="w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center"
                [class]="nav.currentStep() === 4
                  ? 'bg-white/20 text-white'
                  : 'bg-paper-200 text-ink-500'"
              >
                4
              </span>
              <span>{{ i18n.t('app.step4') }}</span>
            </div>
          </nav>
          }

          <!-- Right Controls: Live CBS Status + NL/EN Switch -->
          <div class="flex items-center gap-2.5">
            <div class="hidden md:flex items-center gap-1.5 text-[11px] font-medium text-polder-700 bg-polder-50 border border-polder-100 px-2.5 py-1 rounded-full">
              <span class="w-1.5 h-1.5 rounded-full bg-polder-600 animate-pulse"></span>
              <span>{{ i18n.t('app.liveBadge') }}</span>
            </div>

            <!-- Bilingual Switcher -->
            <div
              role="group"
              aria-label="Taal / Language"
              class="inline-flex items-center rounded-lg border border-paper-300 bg-paper-100 p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                (click)="switchLanguage('nl')"
                class="px-2.5 py-1 rounded-md transition-all"
                [class]="i18n.lang() === 'nl'
                  ? 'bg-ink-900 text-white shadow-sm'
                  : 'text-ink-500 hover:text-ink-900'"
              >
                NL
              </button>
              <button
                type="button"
                (click)="switchLanguage('en')"
                class="px-2.5 py-1 rounded-md transition-all"
                [class]="i18n.lang() === 'en'
                  ? 'bg-ink-900 text-white shadow-sm'
                  : 'text-ink-500 hover:text-ink-900'"
              >
                EN
              </button>
            </div>
          </div>
        </div>

        <!-- Compact Mobile Journey Bar -->
        @if (nav.currentStep() > 1) {
          <div class="lg:hidden pb-2.5 flex items-center justify-between text-xs text-ink-500 border-t border-paper-200 pt-2">
            <div class="flex items-center gap-1.5 truncate">
              <button type="button" (click)="goStep1()" class="text-cobalt-600 font-medium hover:underline">
                {{ i18n.t('app.step1') }}
              </button>
              @if (nav.activeThemeTitle()) {
                <span>/</span>
                <button type="button" (click)="goStep2()" class="truncate max-w-[140px] hover:underline">
                  {{ nav.activeThemeTitle() }}
                </button>
              }
              @if (nav.activeDatasetId()) {
                <span>/</span>
                <span class="font-mono text-ink-900">{{ nav.activeDatasetId() }}</span>
              }
            </div>
            <span class="font-mono text-[11px] bg-paper-200 px-2 py-0.5 rounded-full text-ink-700 shrink-0">
              {{ nav.currentStep() }}/4
            </span>
          </div>
        }
      </div>
    </header>
  `
})
export class HeaderComponent {
  readonly i18n = inject(I18nService);
  readonly nav = inject(NavigationStateService);
  private readonly router = inject(Router);

  goStep1(): void {
    this.router.navigate(['/']);
  }

  goStep2(): void {
    const themeId = this.nav.activeThemeId();
    if (themeId !== null) {
      this.router.navigate(['/theme', themeId]);
    } else {
      this.router.navigate(['/']);
    }
  }

  switchLanguage(lang: AppLanguage): void {
    if (this.i18n.lang() === lang) return;
    this.i18n.setLanguage(lang);

    // CBS Theme IDs differ between NL and EN catalogs, so return to theme index when on a theme route
    if (this.router.url.startsWith('/theme/')) {
      this.router.navigate(['/']);
    }
  }
}
