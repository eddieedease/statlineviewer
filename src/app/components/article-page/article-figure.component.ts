import { Component, ViewChild, computed, effect, inject, input, signal } from '@angular/core';
import { AppLanguage, ArticleFigure, ChartKind, ChartRenderModel } from '../../models/cbs.models';
import { ExportService } from '../../services/export.service';
import { I18nService } from '../../services/i18n.service';
import { ChartCanvasComponent } from '../chart-canvas/chart-canvas.component';
import { ExportAction, ExportBarComponent } from '../shared/export-bar.component';

type FigureView = ChartKind | 'table';

const VIEW_LABELS: Record<FigureView, string> = {
  line: 'studio.chartLine',
  bar: 'studio.chartBar',
  stackedBar: 'studio.chartStacked',
  area: 'studio.chartArea',
  donut: 'studio.chartDonut',
  map: 'studio.chartMap',
  table: 'studio.tabTable'
};

/** One chart from an article, with the viewer's own chart types, table and downloads. */
@Component({
  selector: 'app-article-figure',
  standalone: true,
  imports: [ChartCanvasComponent, ExportBarComponent],
  template: `
    @let fig = figure();
    <figure class="my-7 bg-white border border-paper-300 rounded-2xl shadow-sheet p-4 sm:p-5 break-inside-avoid">
      @if (fig.rows.length === 0) {
        <p class="text-sm text-ink-500">{{ i18n.t('article.figureUnavailable') }}</p>
      } @else {
        <figcaption class="text-base font-semibold text-ink-900 mb-3">{{ fig.title }}</figcaption>
        <div class="flex flex-wrap gap-1.5 mb-4 print:hidden">
          @for (v of views(); track v) {
            <button
              type="button"
              (click)="view.set(v)"
              [attr.aria-pressed]="view() === v"
              class="px-3 py-1 rounded-lg border text-xs font-semibold transition-colors"
              [class]="view() === v
                ? 'bg-ink-900 text-white border-ink-900'
                : 'bg-white text-ink-700 border-paper-300 hover:border-cobalt-500'"
            >
              {{ i18n.t(label(v)) }}
            </button>
          }
        </div>

        @if (chart(); as model) {
          <app-chart-canvas [model]="model" />
        } @else {
          <div class="max-h-[460px] overflow-auto custom-scroll print:max-h-none print:overflow-visible">
            <table class="w-full text-sm">
              <thead>
                <tr>
                  @for (h of fig.headers; track $index) {
                    <th class="sticky top-0 bg-paper-100 px-3 py-2 text-xs font-semibold text-ink-700" [class]="$index < fig.labelColumns ? 'text-left' : 'text-right'">{{ h }}</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-paper-200">
                @for (row of fig.rows; track $index) {
                  <tr>
                    @for (cell of row; track $index) {
                      <td class="px-3 py-1.5 text-ink-900" [class]="$index < fig.labelColumns ? 'text-left' : 'text-right tabular-nums'">{{ format(cell) }}</td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        @if (fig.note) {
          <p class="text-xs text-ink-500 mt-3">{{ fig.note }}</p>
        }
        <div class="mt-4 pt-3 border-t border-paper-200 flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs text-ink-500">{{ source() }}</span>
          <app-export-bar [image]="!!chart()" [page]="false" (action)="export($event)" />
        </div>
      }
    </figure>
  `
})
export class ArticleFigureComponent {
  readonly i18n = inject(I18nService);
  private readonly exporter = inject(ExportService);

  readonly figure = input.required<ArticleFigure>();
  readonly lang = input.required<AppLanguage>();

  @ViewChild(ChartCanvasComponent) private canvas?: ChartCanvasComponent;

  readonly view = signal<FigureView>('table');

  readonly views = computed((): FigureView[] => {
    const model = this.figure().model;
    if (!model) return ['table'];
    if (model.map) return ['map', 'table'];
    const kinds: FigureView[] = ['line', 'bar', 'stackedBar', 'area', 'table'];
    return model.chartType === 'donut' ? ['donut', ...kinds] : kinds;
  });

  readonly chart = computed((): ChartRenderModel | null => {
    const model = this.figure().model;
    const view = this.view();
    return model && view !== 'table' ? { ...model, chartType: view } : null;
  });

  readonly source = computed(() => (this.lang() === 'nl' ? 'Bron: CBS' : 'Source: CBS'));

  constructor() {
    effect(() => {
      const model = this.figure().model;
      // Hundreds of bars are unreadable; start those as a table
      const tooMany = !!model && !model.map && model.chartType !== 'line' && model.categories.length > 80;
      this.view.set(model && !tooMany ? model.chartType : 'table');
    });
  }

  label(view: FigureView): string {
    return VIEW_LABELS[view];
  }

  format(cell: string | number | null): string {
    if (typeof cell !== 'number') return cell ?? '';
    return new Intl.NumberFormat(this.lang() === 'nl' ? 'nl-NL' : 'en-GB', { maximumFractionDigits: 6 }).format(cell);
  }

  export(action: ExportAction): void {
    const fig = this.figure();
    if (action === 'png') {
      const url = this.canvas?.exportPngDataUrl();
      if (url) this.exporter.downloadDataUrl(url, `${this.exporter.sanitizeFilename(fig.title)}.png`);
    } else if (action === 'svg') {
      const svg = this.canvas?.exportSvgMarkup();
      if (svg) this.exporter.downloadSvgString(svg, fig.title);
    } else if (action === 'csv') {
      this.exporter.exportSheetCsv(fig.title, fig, `${this.source()} — ${fig.title}`, this.lang());
    } else {
      this.exporter.exportSheetsExcel(
        fig.title,
        [{ name: fig.title, headers: fig.headers, rows: fig.rows }],
        [
          [this.lang() === 'nl' ? 'Titel' : 'Title', fig.title],
          [this.lang() === 'nl' ? 'Bron' : 'Source', 'Centraal Bureau voor de Statistiek (CBS)']
        ],
        this.lang()
      );
    }
  }
}
