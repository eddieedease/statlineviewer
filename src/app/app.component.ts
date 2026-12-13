import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';
import { I18nService } from './services/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent],
  template: `
    <div class="min-h-screen flex flex-col">
      <app-header />

      <div class="flex-1">
        <router-outlet />
      </div>

      <footer class="mt-16 border-t border-paper-300/80 bg-paper-50/80">
        <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-500">
          <div class="flex items-center gap-2">
            <span class="font-serif font-semibold text-ink-900">StatLineViewer</span>
            <span>•</span>
            <span>{{ i18n.t('app.sourceCredit') }}</span>
          </div>
          <div class="flex items-center gap-4">
            <a
              href="https://opendata.cbs.nl/#/CBS/nl/"
              target="_blank"
              rel="noopener noreferrer"
              class="hover:text-cobalt-600 transition-colors"
            >
              opendata.cbs.nl ↗
            </a>
            <span class="font-mono text-[11px] text-ink-400">OData v3 API</span>
          </div>
        </div>
      </footer>
    </div>
  `
})
export class AppComponent {
  readonly i18n = inject(I18nService);
}
