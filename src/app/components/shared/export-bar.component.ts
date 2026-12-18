import { Component, inject, input, output, signal } from '@angular/core';
import { I18nService } from '../../services/i18n.service';
import { IconComponent } from './icon.component';

export type ExportAction = 'png' | 'svg' | 'csv' | 'excel';

/** Download buttons, plus print and share, which work the same on every page. */
@Component({
  selector: 'app-export-bar',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="flex flex-wrap gap-1.5 print:hidden">
      @if (image()) {
        <button type="button" (click)="action.emit('png')" [class]="style"><app-icon name="image" svgClass="w-3.5 h-3.5" />PNG</button>
        <button type="button" (click)="action.emit('svg')" [class]="style"><app-icon name="download" svgClass="w-3.5 h-3.5" />SVG</button>
      }
      @if (data()) {
        <button type="button" (click)="action.emit('csv')" [class]="style"><app-icon name="table" svgClass="w-3.5 h-3.5" />CSV</button>
        <button type="button" (click)="action.emit('excel')" [class]="style"><app-icon name="download" svgClass="w-3.5 h-3.5" />Excel</button>
      }
      @if (page()) {
        <button type="button" (click)="print()" [class]="style"><app-icon name="download" svgClass="w-3.5 h-3.5" />{{ i18n.t('export.print') }}</button>
        <button type="button" (click)="share()" [class]="style">
          <app-icon [name]="copied() ? 'check' : 'share'" svgClass="w-3.5 h-3.5" />
          {{ i18n.t(copied() ? 'studio.linkCopied' : 'studio.shareLink') }}
        </button>
      }
    </div>
  `
})
export class ExportBarComponent {
  readonly i18n = inject(I18nService);
  readonly image = input(false);
  readonly data = input(true);
  readonly page = input(true);
  readonly action = output<ExportAction>();
  readonly copied = signal(false);

  readonly style =
    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-paper-200/70 hover:bg-cobalt-100 text-ink-700 hover:text-cobalt-700 text-xs font-semibold transition-colors';

  print(): void {
    window.print();
  }

  async share(): Promise<void> {
    try {
      await navigator.clipboard.writeText(window.location.href);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      window.prompt(this.i18n.t('studio.shareLink'), window.location.href);
    }
  }
}
