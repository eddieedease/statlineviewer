import {
  Component,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CbsApiService } from '../../services/cbs-api.service';
import { I18nService } from '../../services/i18n.service';
import { ExportService } from '../../services/export.service';
import { NavigationStateService } from '../../services/navigation-state.service';
import { ChartCanvasComponent } from '../chart-canvas/chart-canvas.component';
import { IconComponent } from '../shared/icon.component';
import {
  CbsDataProperty,
  CbsDimensionItem,
  CbsDimensionMeta,
  ChartKind,
  ChartRenderModel,
  ChartSeriesData,
  DatasetMetadata,
  MapPointData,
  MapRegionLevel,
  MapRenderModel,
  QuerySelection
} from '../../models/cbs.models';
import {
  AvailableRegionLevel,
  cleanRegionTitle,
  detectAvailableRegionLevels,
  findMappableGeoDimension,
  inferSelectedRegionLevel,
  isNationalTotalCode,
  resolveNlRegionCoords
} from '../../utils/nl-geo.utils';

interface KpiCard {
  label: string;
  value: string;
  sublabel: string;
  trend?: 'up' | 'down' | 'flat';
}

interface TableColumn {
  key: string;
  label: string;
  unit?: string;
  isNumeric: boolean;
  decimals?: number;
}

interface MapSparklinePoint {
  periodKey: string;
  periodLabel: string;
  value: number;
  x: number;
  y: number;
}

interface MapRegionDetail {
  point: MapPointData;
  cleanName: string;
  sparkline: MapSparklinePoint[];
  sparklinePath: string;
  changePct: number | null;
  changeAbs: number | null;
  isCompared: boolean;
}

@Component({
  selector: 'app-query-studio',
  standalone: true,
  imports: [FormsModule, RouterLink, ChartCanvasComponent, IconComponent],
  template: `
    <main class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-rise">
      <!-- Top Back Navigation -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="goBack()"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt-600 hover:text-cobalt-700 group"
          >
            <span class="transform group-hover:-translate-x-0.5 transition-transform">←</span>
            <span>{{ nav.activeThemeTitle() || i18n.t('app.backHome') }}</span>
          </button>
          @if (metadata()) {
            <span class="text-paper-300">|</span>
            <span class="font-mono text-xs text-ink-500 bg-white border border-paper-300 px-2.5 py-0.5 rounded-md">
              {{ metadata()!.tableInfo.Identifier }}
            </span>
          }
        </div>

        @if (metadata()) {
          <button
            type="button"
            (click)="configPanelOpen.set(!configPanelOpen())"
            class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-paper-300 hover:border-cobalt-500 text-xs font-semibold text-ink-700 shadow-sm transition-colors"
          >
            <app-icon name="sliders" svgClass="w-3.5 h-3.5 text-cobalt-600" />
            <span>{{ configPanelOpen() ? i18n.t('studio.hideConfig') : i18n.t('studio.showConfig') }}</span>
          </button>
        }
      </div>

      <!-- Initial Metadata Loading -->
      @if (loadingMeta()) {
        <div class="bg-white border border-paper-300 rounded-3xl p-12 text-center shadow-sheet max-w-2xl mx-auto my-12">
          <div class="w-10 h-10 border-[3px] border-cobalt-600 border-t-transparent rounded-full animate-spin mx-auto mb-5"></div>
          <h2 class="font-serif text-xl font-semibold text-ink-900 mb-2">
            {{ tableId() }}
          </h2>
          <p class="text-sm text-ink-500">{{ i18n.t('studio.loadingMeta') }}</p>
        </div>
      } @else if (metaError()) {
        <div class="bg-white border border-ochre-500/40 rounded-3xl p-10 text-center shadow-sheet max-w-xl mx-auto my-12">
          <div class="text-3xl mb-3">⚠️</div>
          <h2 class="font-serif text-xl font-semibold text-ink-900 mb-2">{{ i18n.t('studio.errorFetch') }}</h2>
          <p class="text-xs font-mono text-ink-500 mb-6">{{ metaError() }}</p>
          <a
            routerLink="/"
            class="inline-flex px-5 py-2.5 rounded-xl bg-ink-900 hover:bg-cobalt-600 text-white text-sm font-semibold transition-colors"
          >
            {{ i18n.t('app.backHome') }}
          </a>
        </div>
      } @else {
        @if (metadata(); as meta) {
        <!-- Main Split Studio -->
        <div
          class="grid gap-6 items-start"
          [class]="configPanelOpen() ? 'grid-cols-1 xl:grid-cols-[390px_minmax(0,1fr)]' : 'grid-cols-1'"
        >
          <!-- STEP 3: GUIDED QUERY PANEL -->
          @if (configPanelOpen()) {
            <aside class="bg-white border border-paper-300 rounded-3xl shadow-sheet overflow-hidden xl:sticky xl:top-20">
              <div class="px-5 py-4 bg-paper-50 border-b border-paper-200 flex items-center justify-between gap-3">
                <div>
                  <div class="text-[10px] font-mono uppercase tracking-widest text-ochre-600 font-semibold">
                    {{ i18n.lang() === 'nl' ? 'STAP 3 — SAMENSTELLEN' : 'STEP 3 — CONFIGURE' }}
                  </div>
                  <h2 class="font-serif text-lg font-semibold text-ink-900 leading-tight">
                    {{ i18n.t('studio.configTitle') }}
                  </h2>
                </div>
                <span class="text-[11px] font-medium text-polder-700 bg-polder-50 border border-polder-100 px-2.5 py-1 rounded-full shrink-0">
                  {{ i18n.t('studio.autoApplied') }}
                </span>
              </div>

              <div class="p-5 space-y-6 xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto custom-scroll">
                <!-- SECTION A: TOPICS (WHAT TO MEASURE) -->
                <section>
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <h3 class="text-sm font-bold text-ink-900">{{ i18n.t('studio.stepA') }}</h3>
                    <span class="text-[11px] font-mono text-cobalt-700 bg-cobalt-50 px-2 py-0.5 rounded-full">
                      {{ selection().selectedTopicKeys.length }}/5 {{ i18n.t('studio.selectedCount') }}
                    </span>
                  </div>
                  <p class="text-xs text-ink-500 mb-3">{{ i18n.t('studio.stepA.hint') }}</p>

                  @if (meta.numericTopics.length > 6) {
                    <input
                      type="text"
                      [ngModel]="topicSearch()"
                      (ngModelChange)="topicSearch.set($event)"
                      [placeholder]="i18n.t('studio.searchTopics')"
                      class="w-full px-3 py-2 mb-2.5 rounded-xl bg-paper-50 border border-paper-300 text-xs text-ink-900 placeholder:text-ink-400 focus:outline-none focus:bg-white focus:border-cobalt-600"
                    />
                  }

                  <div class="max-h-60 overflow-y-auto custom-scroll pr-1 space-y-3 border border-paper-200 rounded-xl p-2.5 bg-paper-50/50">
                    @for (group of filteredTopicGroups(); track group.id ?? 'root') {
                      <div>
                        @if (group.title) {
                          <div class="text-[10px] font-semibold uppercase tracking-wider text-ink-400 px-1.5 mb-1">
                            {{ group.title }}
                          </div>
                        }
                        <div class="space-y-1">
                          @for (topic of group.topics; track topic.Key) {
                            <div class="rounded-lg transition-colors"
                                 [class]="isTopicSelected(topic.Key) ? 'bg-cobalt-50/90 border border-cobalt-200' : 'hover:bg-white border border-transparent'">
                              <div class="flex items-start gap-2 px-2 py-1.5">
                                <input
                                  type="checkbox"
                                  [id]="'topic_' + topic.Key"
                                  [checked]="isTopicSelected(topic.Key)"
                                  [disabled]="!isTopicSelected(topic.Key) && selection().selectedTopicKeys.length >= 5"
                                  (change)="toggleTopic(topic.Key)"
                                  class="mt-0.5 w-3.5 h-3.5 rounded border-paper-300 text-cobalt-600 focus:ring-cobalt-500 cursor-pointer"
                                />
                                <label
                                  [for]="'topic_' + topic.Key"
                                  class="flex-1 text-xs leading-snug cursor-pointer select-none"
                                  [class]="isTopicSelected(topic.Key) ? 'font-semibold text-cobalt-700' : 'text-ink-700'"
                                >
                                  <span>{{ topic.Title }}</span>
                                  @if (topic.Unit) {
                                    <span class="ml-1.5 inline-block font-mono text-[10px] text-ink-500 bg-white/90 border border-paper-200 px-1.5 py-0.2 rounded">
                                      {{ topic.Unit }}
                                    </span>
                                  }
                                </label>
                                @if (topic.Description) {
                                  <button
                                    type="button"
                                    (click)="toggleTopicInfo(topic.Key)"
                                    [title]="i18n.t('studio.whatMeans')"
                                    class="text-[11px] w-5 h-5 rounded-full text-ink-400 hover:text-cobalt-600 hover:bg-white flex items-center justify-center shrink-0"
                                  >
                                    ⓘ
                                  </button>
                                }
                              </div>
                              @if (expandedTopicInfo() === topic.Key && topic.Description) {
                                <div class="px-3 pb-2.5 pt-1 text-[11px] text-ink-600 leading-relaxed border-t border-cobalt-100/70">
                                  {{ cleanText(topic.Description, 280) }}
                                </div>
                              }
                            </div>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </section>

                <!-- SECTION B: DIMENSIONS / FILTERS -->
                <section class="pt-4 border-t border-paper-200">
                  <h3 class="text-sm font-bold text-ink-900 mb-0.5">{{ i18n.t('studio.stepB') }}</h3>
                  <p class="text-xs text-ink-500 mb-3">{{ i18n.t('studio.stepB.hint') }}</p>

                  <div class="space-y-2.5">
                    @for (dim of meta.dimensions; track dim.property.Key) {
                      <div class="border border-paper-300/90 rounded-2xl overflow-hidden bg-paper-50/40">
                        <!-- Dimension Accordion Header -->
                        <button
                          type="button"
                          (click)="toggleDimensionPanel(dim.property.Key)"
                          class="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left bg-white hover:bg-paper-50 transition-colors"
                        >
                          <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                              <app-icon
                                [name]="dim.isTime ? 'calendar' : dim.isGeo ? 'map' : 'tag'"
                                svgClass="w-3.5 h-3.5 text-cobalt-600 shrink-0"
                              />
                              <span class="text-xs font-semibold text-ink-900 truncate">
                                {{ dim.property.Title }}
                              </span>
                            </div>
                            <div class="text-[11px] text-ink-500 truncate mt-0.5">
                              {{ summarizeDimensionSelection(dim) }}
                            </div>
                          </div>

                          <div class="flex items-center gap-1.5 shrink-0">
                            <span class="font-mono text-[10px] px-2 py-0.5 rounded-full bg-cobalt-50 text-cobalt-700 font-semibold">
                              {{ (selection().dimensionFilters[dim.property.Key] || []).length }}
                            </span>
                            <span class="text-ink-400 text-xs">
                              {{ openDimensionKey() === dim.property.Key ? '▲' : '▼' }}
                            </span>
                          </div>
                        </button>

                        <!-- Dimension Expanded Body -->
                        @if (openDimensionKey() === dim.property.Key) {
                          <div class="px-3.5 pb-3.5 pt-2 border-t border-paper-200 bg-paper-50/60 space-y-2.5">
                            <!-- Time Presets -->
                            @if (dim.isTime) {
                              <div class="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  (click)="applyTimePreset(dim, 5)"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.preset5y') }}
                                </button>
                                <button
                                  type="button"
                                  (click)="applyTimePreset(dim, 10)"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.preset10y') }}
                                </button>
                                <button
                                  type="button"
                                  (click)="applyTimePreset(dim, 25)"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.preset25y') }}
                                </button>
                                <button
                                  type="button"
                                  (click)="applyTimePreset(dim, 'allYears')"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.presetAllYears') }}
                                </button>
                                <button
                                  type="button"
                                  (click)="applyTimePreset(dim, 'latest12')"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.presetLatest12') }}
                                </button>
                              </div>
                            } @else {
                              <!-- Category / Geo Quick Shortcuts -->
                              <div class="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  (click)="selectDimensionTotal(dim)"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.onlyTotal') }}
                                </button>
                                <button
                                  type="button"
                                  (click)="selectDimensionTopN(dim, 5)"
                                  class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-medium text-ink-700 hover:text-cobalt-700"
                                >
                                  {{ i18n.t('studio.selectTop5') }}
                                </button>
                              </div>
                            }

                            <!-- Search within dimension -->
                            @if (dim.items.length > 8 || dim.truncated) {
                              <input
                                type="text"
                                [ngModel]="dimensionSearch()[dim.property.Key] || ''"
                                (ngModelChange)="onDimensionSearchChange(dim, $event)"
                                [placeholder]="i18n.t('studio.searchOptions', { count: dim.totalCount })"
                                class="w-full px-3 py-1.5 rounded-lg bg-white border border-paper-300 text-xs text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-cobalt-600"
                              />
                            }

                            <!-- Option Checkboxes (capped at 120 rendered at once for smoothness) -->
                            <div class="max-h-48 overflow-y-auto custom-scroll space-y-0.5 pr-1">
                              @for (item of getVisibleDimensionItems(dim); track item.Key) {
                                <label
                                  class="flex items-center gap-2 px-2 py-1 rounded-lg cursor-pointer text-xs transition-colors"
                                  [class]="isDimensionItemSelected(dim.property.Key, item.Key)
                                    ? 'bg-cobalt-50 text-cobalt-700 font-semibold'
                                    : 'hover:bg-white text-ink-700'"
                                >
                                  <input
                                    type="checkbox"
                                    [checked]="isDimensionItemSelected(dim.property.Key, item.Key)"
                                    (change)="toggleDimensionItem(dim.property.Key, item.Key)"
                                    class="w-3.5 h-3.5 rounded border-paper-300 text-cobalt-600 focus:ring-cobalt-500"
                                  />
                                  <span class="truncate">{{ item.Title }}</span>
                                </label>
                              }
                            </div>

                            @if (dim.items.length > 120 || dim.truncated) {
                              <div class="text-[10px] text-ink-400">
                                {{ i18n.t('studio.largeDimNote', { shown: getVisibleDimensionItems(dim).length, total: dim.truncated ? '1000+' : dim.items.length }) }}
                              </div>
                            }
                          </div>
                        }
                      </div>
                    }
                  </div>
                </section>

                <!-- SECTION C: AXIS & SERIES LAYOUT (Collapsible to reduce clutter) -->
                @if (meta.dimensions.length > 0) {
                  <section class="pt-4 border-t border-paper-200">
                    <button
                      type="button"
                      (click)="layoutSectionOpen.set(!layoutSectionOpen())"
                      class="w-full flex items-center justify-between gap-2 text-left py-1 group"
                    >
                      <div>
                        <h3 class="text-sm font-semibold text-ink-900 group-hover:text-cobalt-600 transition-colors">
                          {{ i18n.t('studio.stepC') }}
                        </h3>
                        <p class="text-xs text-ink-500">{{ i18n.t('studio.stepC.hint') }}</p>
                      </div>
                      <app-icon
                        name="chevronDown"
                        [svgClass]="'w-4 h-4 text-ink-400 transition-transform shrink-0 ' + (layoutSectionOpen() ? 'rotate-180' : '')"
                      />
                    </button>

                    @if (layoutSectionOpen()) {
                      <div class="mt-3 space-y-3 animate-rise">
                        <div>
                          <label class="block text-[11px] font-semibold text-ink-600 mb-1">
                            {{ i18n.t('studio.xAxis') }}
                          </label>
                          <select
                            [ngModel]="selection().xAxisDimensionKey"
                            (ngModelChange)="updateXAxis($event)"
                            class="w-full px-3 py-2 rounded-xl bg-paper-50 border border-paper-300 text-xs font-medium text-ink-900 focus:outline-none focus:bg-white focus:border-cobalt-600"
                          >
                            @for (dim of meta.dimensions; track dim.property.Key) {
                              <option [value]="dim.property.Key">{{ dim.property.Title }}</option>
                            }
                          </select>
                        </div>

                        <div>
                          <label class="block text-[11px] font-semibold text-ink-600 mb-1">
                            {{ i18n.t('studio.seriesBy') }}
                          </label>
                          <select
                            [ngModel]="selection().seriesMode"
                            (ngModelChange)="updateSeriesMode($event)"
                            class="w-full px-3 py-2 rounded-xl bg-paper-50 border border-paper-300 text-xs font-medium text-ink-900 focus:outline-none focus:bg-white focus:border-cobalt-600"
                          >
                            <option value="topics">{{ i18n.t('studio.seriesTopics') }}</option>
                            @for (dim of secondaryDimensions(); track dim.property.Key) {
                              <option [value]="dim.property.Key">{{ dim.property.Title }}</option>
                            }
                          </select>
                        </div>
                      </div>
                    }
                  </section>
                }

                <!-- CELL BUDGET METER -->
                <section class="pt-4 border-t border-paper-200">
                  <div class="flex items-center justify-between text-[11px] mb-1.5">
                    <span class="font-medium text-ink-500">{{ i18n.t('studio.cellBudget') }}</span>
                    <span
                      class="font-mono font-semibold tabular-nums"
                      [class]="estimatedCells() > 10000 ? 'text-red-600' : estimatedCells() > 5000 ? 'text-ochre-600' : 'text-polder-700'"
                    >
                      {{ i18n.formatNumber(estimatedCells(), 0) }} / 10.000 {{ i18n.t('studio.cells') }}
                    </span>
                  </div>
                  <div class="h-1.5 w-full rounded-full bg-paper-200 overflow-hidden">
                    <div
                      class="h-full rounded-full transition-all"
                      [style.width.%]="Math.min(100, (estimatedCells() / 10000) * 100)"
                      [class]="estimatedCells() > 10000 ? 'bg-red-500' : estimatedCells() > 5000 ? 'bg-ochre-500' : 'bg-polder-600'"
                    ></div>
                  </div>
                  @if (estimatedCells() > 10000) {
                    <p class="mt-2 text-[11px] text-red-600 leading-snug">
                      {{ i18n.t('studio.cellWarning') }}
                    </p>
                  }
                </section>
              </div>
            </aside>
          }

          <!-- STEP 4: VISUALIZATION, DATA TABLE & EXPORTS -->
          <div class="space-y-5 min-w-0">
            <!-- Editorial Dataset Title & Export Bar -->
            <section class="bg-white border border-paper-300 rounded-3xl p-5 sm:p-7 shadow-sheet">
              <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2 mb-2">
                    <span class="text-[10px] font-mono uppercase tracking-widest text-cobalt-600 font-semibold">
                      {{ i18n.lang() === 'nl' ? 'STAP 4 — RESULTAAT' : 'STEP 4 — VISUALIZE' }}
                    </span>
                    @if (meta.tableInfo.Period) {
                      <span class="text-[11px] bg-paper-100 text-ink-600 px-2.5 py-0.5 rounded-full font-medium">
                        {{ meta.tableInfo.Period }}
                      </span>
                    }
                    @if (meta.tableInfo.Modified) {
                      <span class="text-[11px] text-ink-400">
                        {{ i18n.t('datasets.updated') }}: {{ i18n.formatDate(meta.tableInfo.Modified) }}
                      </span>
                    }
                  </div>

                  <h1 class="font-serif text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight leading-snug">
                    {{ meta.tableInfo.Title }}
                  </h1>

                  @if (activeFilterSubtitle()) {
                    <p class="text-xs sm:text-sm text-ink-500 mt-1.5">
                      {{ activeFilterSubtitle() }}
                    </p>
                  }
                </div>

                <!-- 1-Click Export & Share Toolbar -->
                <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    (click)="exportPng()"
                    [disabled]="!hasRenderableData()"
                    class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-paper-100 hover:bg-ink-900 hover:text-white text-ink-700 text-xs font-semibold transition-colors disabled:opacity-40"
                    title="Download PNG"
                  >
                    <app-icon name="image" svgClass="w-3.5 h-3.5" />
                    <span>{{ i18n.t('studio.exportPng') }}</span>
                  </button>

                  <button
                    type="button"
                    (click)="exportSvg()"
                    [disabled]="!hasRenderableData()"
                    class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-paper-100 hover:bg-ink-900 hover:text-white text-ink-700 text-xs font-semibold transition-colors disabled:opacity-40"
                    title="Download SVG"
                  >
                    <app-icon name="download" svgClass="w-3.5 h-3.5" />
                    <span>{{ i18n.t('studio.exportSvg') }}</span>
                  </button>

                  <button
                    type="button"
                    (click)="exportCsv()"
                    [disabled]="rows().length === 0"
                    class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-paper-100 hover:bg-polder-600 hover:text-white text-ink-700 text-xs font-semibold transition-colors disabled:opacity-40"
                    title="Download CSV"
                  >
                    <app-icon name="table" svgClass="w-3.5 h-3.5" />
                    <span>{{ i18n.t('studio.exportCsv') }}</span>
                  </button>

                  <button
                    type="button"
                    (click)="exportExcel()"
                    [disabled]="rows().length === 0"
                    class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-paper-100 hover:bg-polder-600 hover:text-white text-ink-700 text-xs font-semibold transition-colors disabled:opacity-40"
                    title="Download Excel"
                  >
                    <app-icon name="download" svgClass="w-3.5 h-3.5" />
                    <span>{{ i18n.t('studio.exportExcel') }}</span>
                  </button>

                  <button
                    type="button"
                    (click)="copyShareLink()"
                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all"
                    [class]="linkCopied()
                      ? 'bg-polder-600 text-white'
                      : 'bg-cobalt-600 hover:bg-cobalt-700 text-white shadow-sm'"
                  >
                    <app-icon [name]="linkCopied() ? 'check' : 'share'" svgClass="w-3.5 h-3.5" />
                    <span>{{ linkCopied() ? i18n.t('studio.linkCopied') : i18n.t('studio.shareLink') }}</span>
                  </button>
                </div>
              </div>

              <!-- KPI Highlight Strip -->
              @if (kpiCards().length > 0 && !loadingData()) {
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-paper-200">
                  @for (kpi of kpiCards(); track kpi.label) {
                    <div class="rounded-2xl bg-paper-50 border border-paper-200/90 px-4 py-3">
                      <div class="text-[11px] font-medium text-ink-500 mb-1 truncate">{{ kpi.label }}</div>
                      <div class="text-lg sm:text-xl font-semibold text-ink-900 tabular-nums flex items-baseline gap-1.5">
                        <span
                          [class]="kpi.trend === 'up' ? 'text-polder-700' : kpi.trend === 'down' ? 'text-ochre-600' : 'text-ink-900'"
                        >
                          {{ kpi.value }}
                        </span>
                      </div>
                      <div class="text-[11px] text-ink-400 truncate mt-0.5">{{ kpi.sublabel }}</div>
                    </div>
                  }
                </div>
              }
            </section>

            <!-- Main Chart / Table / Info Card -->
            <section class="bg-white border border-paper-300 rounded-3xl shadow-sheet overflow-hidden">
              <!-- Toolbar: View Tabs + Chart Type Switcher -->
              <div class="px-5 py-3.5 border-b border-paper-200 bg-paper-50/70 flex flex-wrap items-center justify-between gap-3">
                <!-- View Tabs -->
                <div class="inline-flex items-center rounded-xl bg-paper-200/80 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    (click)="activeTab.set('chart')"
                    class="px-3.5 py-1.5 rounded-lg transition-all"
                    [class]="activeTab() === 'chart' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                  >
                    {{ i18n.t('studio.tabChart') }}
                  </button>
                  <button
                    type="button"
                    (click)="activeTab.set('table')"
                    class="px-3.5 py-1.5 rounded-lg transition-all"
                    [class]="activeTab() === 'table' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                  >
                    {{ i18n.t('studio.tabTable') }}
                    @if (rows().length > 0) {
                      <span class="ml-1 font-mono text-[10px] opacity-70">({{ rows().length }})</span>
                    }
                  </button>
                  <button
                    type="button"
                    (click)="activeTab.set('info')"
                    class="px-3.5 py-1.5 rounded-lg transition-all"
                    [class]="activeTab() === 'info' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                  >
                    {{ i18n.t('studio.tabInfo') }}
                  </button>
                </div>

                <!-- Chart Type Switcher -->
                @if (activeTab() === 'chart') {
                  <div class="inline-flex flex-wrap items-center gap-1">
                    @for (ct of chartTypes; track ct.kind) {
                      @let isMapDisabled = ct.kind === 'map' && !mappableGeoDimension();
                      <button
                        type="button"
                        (click)="setChartType(ct.kind)"
                        [disabled]="isMapDisabled"
                        [title]="isMapDisabled ? i18n.t('studio.mapUnavailableTooltip') : ''"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                        [class]="isMapDisabled
                          ? 'bg-paper-100/70 text-ink-400 border-paper-200 cursor-not-allowed opacity-65'
                          : selection().chartType === ct.kind
                            ? 'bg-ink-900 text-white border-ink-900 shadow-sm'
                            : 'bg-white text-ink-600 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
                      >
                        @if (ct.kind === 'map') {
                          <app-icon name="map" svgClass="w-3.5 h-3.5" />
                        }
                        <span>{{ i18n.t(ct.labelKey) }}</span>
                      </button>
                    }
                  </div>
                }
              </div>

              <!-- Content Area -->
              <div class="p-5 sm:p-6">
                @if (loadingData()) {
                  <div class="h-[380px] flex flex-col items-center justify-center text-center">
                    <div class="w-8 h-8 border-[3px] border-cobalt-600 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p class="text-sm font-medium text-ink-600">{{ i18n.t('studio.loadingData') }}</p>
                  </div>
                } @else if (dataError()) {
                  <div class="py-16 text-center max-w-md mx-auto">
                    <div class="text-2xl mb-2">⚠️</div>
                    <p class="text-sm font-semibold text-ink-900 mb-1">{{ i18n.t('studio.errorFetch') }}</p>
                    <p class="text-xs font-mono text-ink-500 mb-4">{{ dataError() }}</p>
                    <button
                      type="button"
                      (click)="executeQuery()"
                      class="px-4 py-2 rounded-xl bg-ink-900 text-white text-xs font-semibold"
                    >
                      {{ i18n.t('home.retry') }}
                    </button>
                  </div>
                } @else if (activeTab() === 'chart') {
                  @if (selection().chartType === 'map') {
                    <!-- Map Controls Bar -->
                    <div class="mb-4 flex flex-wrap items-center justify-between gap-3 bg-paper-50 border border-paper-200 rounded-2xl px-3.5 py-2.5">
                      <!-- Regional Level Switcher -->
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-[11px] font-semibold text-ink-500 mr-1">
                          {{ i18n.t('studio.mapLevelLabel') }}:
                        </span>
                        @for (lvl of availableRegionLevels(); track lvl.level) {
                          <button
                            type="button"
                            (click)="applyMapRegionLevel(lvl)"
                            class="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all"
                            [class]="activeMapRegionLevel() === lvl.level
                              ? 'bg-cobalt-600 text-white border-cobalt-600 shadow-sm'
                              : 'bg-white text-ink-700 border-paper-300 hover:border-cobalt-500 hover:text-cobalt-700'"
                          >
                            {{ getRegionLevelLabel(lvl.level) }}
                            <span class="ml-1 font-mono text-[10px] opacity-75">({{ lvl.items.length }})</span>
                          </button>
                        }
                      </div>

                      <!-- Topic Switcher (when multiple topics selected) + Reset Zoom -->
                      <div class="flex flex-wrap items-center gap-2">
                        @if (selectedTopicObjects().length > 1) {
                          <select
                            [ngModel]="effectiveMapTopicKey()"
                            (ngModelChange)="activeMapTopicKey.set($event)"
                            class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 text-xs font-medium text-ink-800 focus:outline-none focus:border-cobalt-600 max-w-[220px]"
                          >
                            @for (t of selectedTopicObjects(); track t.Key) {
                              <option [value]="t.Key">{{ t.Title }}</option>
                            }
                          </select>
                        }
                        <button
                          type="button"
                          (click)="resetMapZoom()"
                          class="px-2.5 py-1 rounded-lg bg-white border border-paper-300 hover:border-cobalt-500 text-[11px] font-semibold text-ink-600 hover:text-cobalt-700 transition-colors"
                        >
                          {{ i18n.t('studio.mapResetZoom') }}
                        </button>
                      </div>
                    </div>

                    <!-- Period Scrubber (when multiple periods are loaded) -->
                    @if (mapPeriodOptions().length > 1) {
                      <div class="mb-4 flex items-center gap-3 bg-white border border-paper-200 rounded-2xl px-3.5 py-2">
                        <span class="text-[11px] font-semibold text-ink-500 shrink-0">
                          {{ i18n.t('datasets.period') }}
                        </span>
                        <button
                          type="button"
                          (click)="stepMapPeriod(-1)"
                          [disabled]="activeMapPeriodIndex() <= 0"
                          class="w-7 h-7 rounded-lg bg-paper-100 hover:bg-cobalt-50 text-ink-700 hover:text-cobalt-700 text-xs font-bold disabled:opacity-35 transition-colors shrink-0"
                          aria-label="Previous period"
                        >
                          ‹
                        </button>
                        <input
                          type="range"
                          [min]="0"
                          [max]="mapPeriodOptions().length - 1"
                          [ngModel]="activeMapPeriodIndex()"
                          (ngModelChange)="setMapPeriodByIndex($event)"
                          class="flex-1 accent-cobalt-600 cursor-pointer"
                        />
                        <button
                          type="button"
                          (click)="stepMapPeriod(1)"
                          [disabled]="activeMapPeriodIndex() >= mapPeriodOptions().length - 1"
                          class="w-7 h-7 rounded-lg bg-paper-100 hover:bg-cobalt-50 text-ink-700 hover:text-cobalt-700 text-xs font-bold disabled:opacity-35 transition-colors shrink-0"
                          aria-label="Next period"
                        >
                          ›
                        </button>
                        <span class="font-mono text-xs font-semibold text-cobalt-700 bg-cobalt-50 border border-cobalt-100 px-2.5 py-1 rounded-lg shrink-0 min-w-[72px] text-center">
                          {{ mapPeriodOptions()[activeMapPeriodIndex()].label }}
                        </span>
                      </div>
                    }
                  }

                  @if (!hasRenderableData()) {
                    <div class="py-16 text-center max-w-md mx-auto">
                      <div class="text-3xl mb-3">📉</div>
                      <h3 class="font-serif text-lg font-semibold text-ink-900 mb-1">
                        {{ i18n.t('studio.noDataTitle') }}
                      </h3>
                      <p class="text-xs sm:text-sm text-ink-500">
                        {{ i18n.t('studio.noDataDesc') }}
                      </p>
                    </div>
                  } @else if (selection().chartType === 'map' && mapModel()) {
                    @let mapData = mapModel()!;
                    <!-- Split Map Canvas + Interactive Dot Detail Card -->
                    <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-5 items-start">
                      <div class="rounded-2xl border border-paper-200 bg-paper-50/40 overflow-hidden relative">
                        <app-chart-canvas
                          #chartCanvas
                          [model]="chartModel()!"
                          (mapPointClick)="onMapPointClick($event)"
                        />
                        <div class="px-3.5 py-2 border-t border-paper-200/80 bg-white/80 flex items-center justify-between text-[11px] text-ink-400">
                          <span>{{ i18n.t('studio.mapZoomHint') }}</span>
                          <span class="font-mono">{{ mapData.points.length }} {{ i18n.t('studio.mapDotsShown') }}</span>
                        </div>
                      </div>

                      <!-- Right Detail & Compare Panel -->
                      <aside class="rounded-2xl border border-paper-200 bg-paper-50/60 p-4 space-y-4">
                        @if (selectedMapRegionDetail(); as detail) {
                          <div class="space-y-3.5 animate-rise">
                            <div class="flex items-start justify-between gap-2">
                              <div class="min-w-0">
                                <div class="flex items-center gap-1.5 mb-1">
                                  <span class="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cobalt-50 text-cobalt-700 border border-cobalt-100">
                                    #{{ detail.point.rank }} / {{ detail.point.totalRanked }}
                                  </span>
                                  <span class="font-mono text-[10px] text-ink-400">
                                    {{ detail.point.code }}
                                  </span>
                                </div>
                                <h3 class="font-serif text-lg font-semibold text-ink-900 leading-snug">
                                  {{ detail.cleanName }}
                                </h3>
                              </div>
                              <button
                                type="button"
                                (click)="selectedMapRegionKey.set(null)"
                                class="text-xs text-ink-400 hover:text-ink-800 px-1.5 py-0.5 rounded-md hover:bg-white"
                                [title]="i18n.t('studio.mapClearSelection')"
                              >
                                ✕
                              </button>
                            </div>

                            <!-- Primary Metric Box -->
                            <div class="rounded-xl bg-white border border-paper-200 p-3.5">
                              <div class="text-[11px] text-ink-500 mb-0.5 truncate">
                                {{ mapData.topicTitle }}
                                @if (mapData.periodLabel) {
                                  <span> • {{ mapData.periodLabel }}</span>
                                }
                              </div>
                              <div class="text-2xl font-bold text-ink-900 tabular-nums">
                                {{ i18n.formatNumber(detail.point.value, detail.point.decimals) }}
                                @if (detail.point.unit) {
                                  <span class="text-xs font-medium text-ink-500 ml-0.5">{{ detail.point.unit }}</span>
                                }
                              </div>
                              @if (detail.point.percentVsAvg !== null) {
                                <div class="mt-1.5 text-xs font-medium"
                                     [class]="detail.point.percentVsAvg > 0 ? 'text-polder-700' : detail.point.percentVsAvg < 0 ? 'text-ochre-600' : 'text-ink-500'">
                                  {{ detail.point.percentVsAvg > 0 ? '+' : '' }}{{ i18n.formatNumber(detail.point.percentVsAvg, 1) }}%
                                  {{ i18n.t('studio.mapVsAverage') }}
                                </div>
                              }
                            </div>

                            <!-- Mini Trend Sparkline (when multiple periods exist) -->
                            @if (detail.sparkline.length >= 2) {
                              <div class="rounded-xl bg-white border border-paper-200 p-3.5">
                                <div class="flex items-center justify-between text-[11px] mb-2">
                                  <span class="font-semibold text-ink-700">{{ i18n.t('studio.mapTrendOverTime') }}</span>
                                  @if (detail.changePct !== null) {
                                    <span
                                      class="font-mono font-semibold"
                                      [class]="detail.changePct > 0 ? 'text-polder-700' : detail.changePct < 0 ? 'text-ochre-600' : 'text-ink-500'"
                                    >
                                      {{ detail.changePct > 0 ? '+' : '' }}{{ i18n.formatNumber(detail.changePct, 1) }}%
                                    </span>
                                  }
                                </div>
                                <svg viewBox="0 0 240 62" class="w-full h-16 overflow-visible">
                                  <path
                                    [attr.d]="detail.sparklinePath"
                                    fill="none"
                                    stroke="#0052A5"
                                    stroke-width="2.2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                  />
                                  @for (sp of detail.sparkline; track sp.periodKey) {
                                    <circle
                                      [attr.cx]="sp.x"
                                      [attr.cy]="sp.y"
                                      [attr.r]="sp.periodKey === effectiveMapPeriodKey() ? 4.2 : 2.2"
                                      [attr.fill]="sp.periodKey === effectiveMapPeriodKey() ? '#D95D24' : '#0052A5'"
                                      stroke="#FFFFFF"
                                      stroke-width="1.2"
                                    />
                                  }
                                </svg>
                                <div class="flex items-center justify-between text-[10px] font-mono text-ink-400 mt-1">
                                  <span>{{ detail.sparkline[0].periodLabel }}</span>
                                  <span>{{ detail.sparkline[detail.sparkline.length - 1].periodLabel }}</span>
                                </div>
                              </div>
                            }

                            <!-- Action Buttons -->
                            <div class="space-y-2 pt-1">
                              <button
                                type="button"
                                (click)="viewRegionTrend(detail.point.key)"
                                class="w-full px-3.5 py-2 rounded-xl bg-cobalt-600 hover:bg-cobalt-700 text-white text-xs font-semibold shadow-sm transition-colors"
                              >
                                {{ i18n.t('studio.mapViewTrend') }}
                              </button>
                              <button
                                type="button"
                                (click)="toggleCompareRegion(detail.point.key)"
                                class="w-full px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors"
                                [class]="detail.isCompared
                                  ? 'bg-polder-600 text-white border-polder-600 hover:bg-polder-700'
                                  : 'bg-white text-ink-700 border-paper-300 hover:border-polder-600 hover:text-polder-700'"
                              >
                                {{ detail.isCompared ? i18n.t('studio.mapInCompare') : i18n.t('studio.mapAddCompare') }}
                              </button>
                            </div>
                          </div>
                        } @else {
                          <!-- Empty Selection Prompt + Top Regions Quick Ranking -->
                          <div class="space-y-3">
                            <div class="rounded-xl bg-white border border-paper-200 p-3.5">
                              <div class="flex items-center gap-2 mb-1.5">
                                <app-icon name="map" svgClass="w-4 h-4 text-cobalt-600 shrink-0" />
                                <h3 class="text-xs font-bold text-ink-900">
                                  {{ i18n.t('studio.mapClickPromptTitle') }}
                                </h3>
                              </div>
                              <p class="text-[11px] text-ink-500 leading-relaxed">
                                {{ i18n.t('studio.mapClickPromptDesc') }}
                              </p>
                            </div>

                            <div>
                              <div class="text-[10px] font-mono uppercase tracking-wider text-ink-400 font-semibold mb-2">
                                {{ i18n.t('studio.mapTopRegions') }}
                              </div>
                              <div class="space-y-1">
                                @for (pt of mapData.points.slice(0, 6); track pt.key) {
                                  <button
                                    type="button"
                                    (click)="onMapPointClick(pt)"
                                    class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white hover:bg-cobalt-50 border border-paper-200/80 hover:border-cobalt-200 text-left transition-colors"
                                  >
                                    <span class="text-xs text-ink-800 font-medium truncate">
                                      <span class="font-mono text-[10px] text-ink-400 mr-1.5">#{{ pt.rank }}</span>
                                      {{ cleanRegionName(pt.name) }}
                                    </span>
                                    <span class="font-mono text-xs font-semibold text-ink-900 tabular-nums shrink-0">
                                      {{ i18n.formatNumber(pt.value, pt.decimals) }}
                                    </span>
                                  </button>
                                }
                              </div>
                            </div>
                          </div>
                        }

                        <!-- Compare Tray (visible whenever 1+ regions added to compare) -->
                        @if (comparedMapRegionKeys().length > 0) {
                          <div class="pt-3 border-t border-paper-200 space-y-2.5">
                            <div class="flex items-center justify-between">
                              <span class="text-[11px] font-bold text-polder-700">
                                {{ i18n.t('studio.mapCompareTray') }} ({{ comparedMapRegionKeys().length }})
                              </span>
                              <button
                                type="button"
                                (click)="comparedMapRegionKeys.set([])"
                                class="text-[10px] font-semibold text-ink-400 hover:text-ink-700"
                              >
                                {{ i18n.t('studio.clearToFirst') }}
                              </button>
                            </div>
                            <div class="flex flex-wrap gap-1.5">
                              @for (cKey of comparedMapRegionKeys(); track cKey) {
                                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-polder-50 border border-polder-200 text-[11px] font-medium text-polder-800">
                                  <button
                                    type="button"
                                    (click)="selectedMapRegionKey.set(cKey)"
                                    class="hover:underline"
                                  >
                                    {{ cleanRegionName(formatDimensionValue(mapData.geoDimensionKey, cKey)) }}
                                  </button>
                                  <button
                                    type="button"
                                    (click)="toggleCompareRegion(cKey)"
                                    class="text-polder-500 hover:text-polder-900 ml-0.5"
                                    aria-label="Remove"
                                  >
                                    ×
                                  </button>
                                </span>
                              }
                            </div>
                            <button
                              type="button"
                              (click)="compareRegionsInChart()"
                              class="w-full px-3 py-2 rounded-xl bg-polder-600 hover:bg-polder-700 text-white text-xs font-semibold shadow-sm transition-colors"
                            >
                              {{ i18n.t('studio.mapCompareInChart', { count: comparedMapRegionKeys().length }) }}
                            </button>
                          </div>
                        }
                      </aside>
                    </div>

                    <div class="mt-4 pt-3 border-t border-paper-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-400">
                      <span>{{ i18n.t('app.sourceCredit') }} — {{ meta.tableInfo.Identifier }}</span>
                      <a
                        [href]="statlineExternalUrl()"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-cobalt-600 hover:underline font-medium"
                      >
                        {{ i18n.t('studio.openInStatline') }} ↗
                      </a>
                    </div>
                  } @else {
                    @if (selection().chartType === 'donut') {
                      <div class="mb-3 text-xs text-ink-500 bg-paper-50 border border-paper-200 px-3 py-2 rounded-xl">
                        {{ i18n.t('studio.donutNote') }}
                      </div>
                    }
                    <app-chart-canvas #chartCanvas [model]="chartModel()!" />
                    <div class="mt-4 pt-3 border-t border-paper-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-400">
                      <span>{{ i18n.t('app.sourceCredit') }} — {{ meta.tableInfo.Identifier }}</span>
                      <a
                        [href]="statlineExternalUrl()"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-cobalt-600 hover:underline font-medium"
                      >
                        {{ i18n.t('studio.openInStatline') }} ↗
                      </a>
                    </div>
                  }
                } @else if (activeTab() === 'table') {
                  <!-- Clean Searchable & Sortable Data Table -->
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <input
                      type="text"
                      [ngModel]="tableSearch()"
                      (ngModelChange)="tableSearch.set($event)"
                      [placeholder]="i18n.t('studio.tableSearch')"
                      class="w-full sm:max-w-xs px-3.5 py-2 rounded-xl bg-paper-50 border border-paper-300 text-xs text-ink-900 focus:outline-none focus:bg-white focus:border-cobalt-600"
                    />
                    <div class="flex items-center gap-4 text-xs text-ink-500">
                      <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          [ngModel]="showRawCodes()"
                          (ngModelChange)="showRawCodes.set($event)"
                          class="w-3.5 h-3.5 rounded border-paper-300 text-cobalt-600"
                        />
                        <span>{{ i18n.t('studio.showCodes') }}</span>
                      </label>
                      <span class="font-mono text-[11px]">
                        {{ sortedTableRows().length }} {{ i18n.t('studio.rowsCount') }}
                      </span>
                    </div>
                  </div>

                  <div class="overflow-x-auto border border-paper-200 rounded-2xl custom-scroll max-h-[520px]">
                    <table class="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead class="bg-paper-100 sticky top-0 z-10 border-b border-paper-300">
                        <tr>
                          @for (col of tableColumns(); track col.key) {
                            <th
                              (click)="toggleSort(col.key)"
                              class="px-4 py-3 font-semibold text-ink-700 cursor-pointer hover:bg-paper-200/70 select-none whitespace-nowrap"
                              [class.text-right]="col.isNumeric"
                            >
                              <div class="inline-flex items-center gap-1.5">
                                <span>{{ col.label }}</span>
                                @if (col.unit) {
                                  <span class="font-mono text-[10px] font-normal text-ink-400">({{ col.unit }})</span>
                                }
                                @if (sortColumn() === col.key) {
                                  <span class="text-cobalt-600">{{ sortDirection() === 'asc' ? '↑' : '↓' }}</span>
                                }
                              </div>
                            </th>
                          }
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-paper-200/80">
                        @for (row of sortedTableRows().slice(0, 300); track $index) {
                          <tr class="hover:bg-cobalt-50/40 transition-colors">
                            @for (col of tableColumns(); track col.key) {
                              <td
                                class="px-4 py-2.5 whitespace-nowrap"
                                [class]="col.isNumeric ? 'text-right tabular-nums text-ink-900 font-medium' : 'text-ink-700'"
                              >
                                @if (col.isNumeric) {
                                  {{ i18n.formatNumber(asNumber(row[col.key]), col.decimals) }}
                                } @else {
                                  <span>{{ formatDimensionValue(col.key, row[col.key]) }}</span>
                                  @if (showRawCodes()) {
                                    <span class="ml-1.5 font-mono text-[10px] text-ink-400">
                                      [{{ String(row[col.key] ?? '').trim() }}]
                                    </span>
                                  }
                                }
                              </td>
                            }
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                } @else if (activeTab() === 'info') {
                  <!-- About & CBS Source Attribution -->
                  <div class="space-y-6 max-w-3xl">
                    <div>
                      <h3 class="font-serif text-lg font-semibold text-ink-900 mb-2">
                        {{ meta.tableInfo.Title }}
                      </h3>
                      <p class="text-sm text-ink-600 leading-relaxed whitespace-pre-line">
                        {{ (meta.tableInfo.ShortDescription || meta.tableInfo.Summary || '').trim() }}
                      </p>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-200">
                        <div class="text-ink-400 mb-0.5">CBS Identifier</div>
                        <div class="font-mono font-semibold text-ink-900">{{ meta.tableInfo.Identifier }}</div>
                      </div>
                      <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-200">
                        <div class="text-ink-400 mb-0.5">{{ i18n.t('datasets.period') }}</div>
                        <div class="font-semibold text-ink-900">{{ meta.tableInfo.Period || '—' }}</div>
                      </div>
                      <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-200">
                        <div class="text-ink-400 mb-0.5">{{ i18n.t('datasets.frequency') }}</div>
                        <div class="font-semibold text-ink-900">{{ meta.tableInfo.Frequency || '—' }}</div>
                      </div>
                      <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-200">
                        <div class="text-ink-400 mb-0.5">{{ i18n.t('datasets.updated') }}</div>
                        <div class="font-semibold text-ink-900">{{ i18n.formatDate(meta.tableInfo.Modified) }}</div>
                      </div>
                    </div>

                    @if (selectedTopicObjects().length > 0) {
                      <div>
                        <h4 class="text-xs font-bold uppercase tracking-wider text-ink-500 mb-2.5">
                          {{ i18n.t('studio.seriesTopics') }}
                        </h4>
                        <div class="space-y-2.5">
                          @for (topic of selectedTopicObjects(); track topic.Key) {
                            <div class="p-4 rounded-2xl bg-paper-50 border border-paper-200">
                              <div class="font-semibold text-sm text-ink-900 flex items-center gap-2">
                                <span>{{ topic.Title }}</span>
                                @if (topic.Unit) {
                                  <span class="font-mono text-[11px] bg-white border border-paper-300 px-2 py-0.5 rounded text-ink-600">
                                    {{ topic.Unit }}
                                  </span>
                                }
                              </div>
                              @if (topic.Description) {
                                <p class="text-xs text-ink-600 mt-1.5 leading-relaxed whitespace-pre-line">
                                  {{ cleanText(topic.Description, 600) }}
                                </p>
                              }
                            </div>
                          }
                        </div>
                      </div>
                    }

                    <div class="pt-3 border-t border-paper-200">
                      <a
                        [href]="statlineExternalUrl()"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cobalt-50 hover:bg-cobalt-100 text-cobalt-700 text-xs font-semibold transition-colors"
                      >
                        <span>{{ i18n.t('studio.openInStatline') }}</span>
                        <span>↗</span>
                      </a>
                    </div>
                  </div>
                }
              </div>
            </section>
          </div>
        </div>
        }
      }
    </main>
  `
})
export class QueryStudioComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly nav = inject(NavigationStateService);
  private readonly cbsApi = inject(CbsApiService);
  private readonly exportService = inject(ExportService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChild('chartCanvas') chartCanvas?: ChartCanvasComponent;

  protected readonly Math = Math;
  protected readonly String = String;

  readonly chartTypes: { kind: ChartKind; labelKey: string }[] = [
    { kind: 'line', labelKey: 'studio.chartLine' },
    { kind: 'bar', labelKey: 'studio.chartBar' },
    { kind: 'area', labelKey: 'studio.chartArea' },
    { kind: 'stackedBar', labelKey: 'studio.chartStacked' },
    { kind: 'donut', labelKey: 'studio.chartDonut' },
    { kind: 'map', labelKey: 'studio.chartMap' }
  ];

  readonly tableId = signal<string>('');
  readonly metadata = signal<DatasetMetadata | null>(null);
  readonly loadingMeta = signal<boolean>(true);
  readonly metaError = signal<string | null>(null);

  readonly selection = signal<QuerySelection>({
    selectedTopicKeys: [],
    dimensionFilters: {},
    xAxisDimensionKey: '',
    seriesMode: 'topics',
    chartType: 'line'
  });

  readonly rows = signal<Record<string, unknown>[]>([]);
  readonly loadingData = signal<boolean>(false);
  readonly dataError = signal<string | null>(null);

  readonly configPanelOpen = signal<boolean>(true);
  readonly layoutSectionOpen = signal<boolean>(false);
  readonly activeTab = signal<'chart' | 'table' | 'info'>('chart');
  readonly openDimensionKey = signal<string | null>(null);
  readonly expandedTopicInfo = signal<string | null>(null);
  readonly topicSearch = signal<string>('');
  readonly dimensionSearch = signal<Record<string, string>>({});
  readonly remoteDimResults = signal<Record<string, CbsDimensionItem[]>>({});

  readonly tableSearch = signal<string>('');
  readonly showRawCodes = signal<boolean>(false);
  readonly sortColumn = signal<string>('');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly linkCopied = signal<boolean>(false);

  // Interactive Netherlands Map State
  readonly selectedMapRegionKey = signal<string | null>(null);
  readonly comparedMapRegionKeys = signal<string[]>([]);
  readonly activeMapPeriodKey = signal<string | null>(null);
  readonly activeMapTopicKey = signal<string | null>(null);

  private queryDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteSearchTimers = new Map<string, ReturnType<typeof setTimeout>>();

  // Fast key -> title lookup per dimension
  readonly dimensionLookup = computed(() => {
    const meta = this.metadata();
    const map = new Map<string, Map<string, CbsDimensionItem>>();
    if (!meta) return map;

    for (const dim of meta.dimensions) {
      const inner = new Map<string, CbsDimensionItem>();
      for (const item of dim.items) {
        inner.set(item.Key, item);
        inner.set(item.Key.trim(), item);
      }
      const remote = this.remoteDimResults()[dim.property.Key] || [];
      for (const item of remote) {
        inner.set(item.Key, item);
        inner.set(item.Key.trim(), item);
      }
      map.set(dim.property.Key, inner);
    }
    return map;
  });

  readonly filteredTopicGroups = computed(() => {
    const meta = this.metadata();
    if (!meta) return [];
    const q = this.topicSearch().trim().toLowerCase();
    if (!q) return meta.topicGroups;

    return meta.topicGroups
      .map((g) => ({
        ...g,
        topics: g.topics.filter(
          (t) =>
            t.Title.toLowerCase().includes(q) ||
            (t.Unit || '').toLowerCase().includes(q) ||
            g.title.toLowerCase().includes(q)
        )
      }))
      .filter((g) => g.topics.length > 0);
  });

  readonly selectedTopicObjects = computed<CbsDataProperty[]>(() => {
    const meta = this.metadata();
    if (!meta) return [];
    const keys = new Set(this.selection().selectedTopicKeys);
    return meta.topics.filter((t) => keys.has(t.Key));
  });

  readonly secondaryDimensions = computed(() => {
    const meta = this.metadata();
    const xKey = this.selection().xAxisDimensionKey;
    if (!meta) return [];
    return meta.dimensions.filter((d) => d.property.Key !== xKey);
  });

  readonly mappableGeoDimension = computed<CbsDimensionMeta | null>(() => {
    const meta = this.metadata();
    return meta ? findMappableGeoDimension(meta) : null;
  });

  readonly availableRegionLevels = computed<AvailableRegionLevel[]>(() => {
    const geoDim = this.mappableGeoDimension();
    return geoDim ? detectAvailableRegionLevels(geoDim) : [];
  });

  readonly activeMapRegionLevel = computed<MapRegionLevel>(() => {
    const geoDim = this.mappableGeoDimension();
    if (!geoDim) return 'custom';
    const selectedKeys = this.selection().dimensionFilters[geoDim.property.Key] || [];
    return inferSelectedRegionLevel(selectedKeys, this.availableRegionLevels());
  });

  readonly mapPeriodOptions = computed<{ key: string; label: string }[]>(() => {
    const meta = this.metadata();
    const rawRows = this.rows();
    if (!meta || rawRows.length === 0) return [];
    const timeDim = meta.dimensions.find((d) => d.isTime);
    if (!timeDim) return [];

    const orderMap = new Map<string, number>();
    timeDim.items.forEach((item, idx) => {
      orderMap.set(item.Key, idx);
      orderMap.set(item.Key.trim(), idx);
    });

    const foundKeys = new Set<string>();
    for (const r of rawRows) {
      const val = r[timeDim.property.Key];
      if (val !== undefined && val !== null) {
        foundKeys.add(String(val));
      }
    }

    return Array.from(foundKeys)
      .sort((a, b) => {
        const ia = orderMap.get(a) ?? orderMap.get(a.trim()) ?? 999999;
        const ib = orderMap.get(b) ?? orderMap.get(b.trim()) ?? 999999;
        return ia !== ib ? ia - ib : a.localeCompare(b);
      })
      .map((k) => ({
        key: k,
        label: this.formatDimensionValue(timeDim.property.Key, k)
      }));
  });

  readonly effectiveMapPeriodKey = computed<string | null>(() => {
    const options = this.mapPeriodOptions();
    if (options.length === 0) return null;
    const requested = this.activeMapPeriodKey();
    if (requested && options.some((o) => o.key === requested)) {
      return requested;
    }
    return options[options.length - 1].key;
  });

  readonly activeMapPeriodIndex = computed<number>(() => {
    const options = this.mapPeriodOptions();
    const active = this.effectiveMapPeriodKey();
    const idx = options.findIndex((o) => o.key === active);
    return idx >= 0 ? idx : Math.max(0, options.length - 1);
  });

  readonly effectiveMapTopicKey = computed<string>(() => {
    const selTopics = this.selection().selectedTopicKeys;
    const requested = this.activeMapTopicKey();
    if (requested && selTopics.includes(requested)) {
      return requested;
    }
    return selTopics[0] || '';
  });

  readonly mapModel = computed<MapRenderModel | null>(() => {
    const meta = this.metadata();
    const geoDim = this.mappableGeoDimension();
    const rawRows = this.rows();
    const topicKey = this.effectiveMapTopicKey();
    if (!meta || !geoDim || rawRows.length === 0 || !topicKey) return null;

    const timeDim = meta.dimensions.find((d) => d.isTime);
    const activePeriodKey = this.effectiveMapPeriodKey();
    const topic = meta.topics.find((t) => t.Key === topicKey);
    const geoKey = geoDim.property.Key;

    const relevantRows = timeDim && activePeriodKey
      ? rawRows.filter((r) => String(r[timeDim.property.Key] ?? '') === activePeriodKey)
      : rawRows;

    const valueByRegion = new Map<string, number>();
    for (const r of relevantRows) {
      const regionVal = r[geoKey];
      if (regionVal === undefined || regionVal === null) continue;
      const rKey = String(regionVal);
      const num = this.asNumber(r[topicKey]);
      if (num === null) continue;
      if (!valueByRegion.has(rKey)) {
        valueByRegion.set(rKey, num);
      }
    }

    const rawPoints: {
      key: string;
      code: string;
      name: string;
      coords: [number, number];
      value: number;
      isNational: boolean;
    }[] = [];

    for (const [rKey, value] of valueByRegion.entries()) {
      const name = this.formatDimensionValue(geoKey, rKey);
      const coords = resolveNlRegionCoords(rKey, name);
      if (!coords) continue;
      rawPoints.push({
        key: rKey,
        code: rKey.trim().toUpperCase(),
        name,
        coords,
        value,
        isNational: isNationalTotalCode(rKey, name)
      });
    }

    // Hide national total dot when sub-national dots exist so it doesn't sit on top of Utrecht
    const subNational = rawPoints.filter((p) => !p.isNational);
    const usable = subNational.length > 0 ? subNational : rawPoints;
    if (usable.length === 0) return null;

    usable.sort((a, b) => b.value - a.value);

    const values = usable.map((p) => p.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const averageValue = values.reduce((acc, v) => acc + v, 0) / values.length;
    const comparedSet = new Set(this.comparedMapRegionKeys());

    const points: MapPointData[] = usable.map((p, idx) => ({
      key: p.key,
      code: p.code,
      name: p.name,
      coords: p.coords,
      value: p.value,
      unit: topic?.Unit || '',
      decimals: topic?.Decimals,
      rank: idx + 1,
      totalRanked: usable.length,
      percentVsAvg:
        averageValue !== 0 ? ((p.value - averageValue) / Math.abs(averageValue)) * 100 : null,
      isCompared: comparedSet.has(p.key)
    }));

    const periodLabel = timeDim && activePeriodKey
      ? this.formatDimensionValue(timeDim.property.Key, activePeriodKey)
      : meta.tableInfo.Period || '';

    const selectedKey = this.selectedMapRegionKey();
    const validSelected = selectedKey && points.some((p) => p.key === selectedKey) ? selectedKey : null;

    return {
      geoDimensionKey: geoKey,
      geoDimensionTitle: geoDim.property.Title,
      topicKey,
      topicTitle: topic?.Title || topicKey,
      periodLabel,
      points,
      selectedKey: validSelected,
      comparedKeys: this.comparedMapRegionKeys(),
      level: this.activeMapRegionLevel(),
      averageValue,
      minValue,
      maxValue
    };
  });

  readonly selectedMapRegionDetail = computed<MapRegionDetail | null>(() => {
    const mapData = this.mapModel();
    const meta = this.metadata();
    if (!mapData || !meta || !mapData.selectedKey) return null;

    const point = mapData.points.find((p) => p.key === mapData.selectedKey);
    if (!point) return null;

    const timeDim = meta.dimensions.find((d) => d.isTime);
    const periodOpts = this.mapPeriodOptions();
    const geoKey = mapData.geoDimensionKey;
    const topicKey = mapData.topicKey;

    const sparkRaw: { periodKey: string; periodLabel: string; value: number }[] = [];
    if (timeDim && periodOpts.length >= 2) {
      const byPeriod = new Map<string, number>();
      for (const r of this.rows()) {
        if (String(r[geoKey] ?? '') !== point.key) continue;
        const pKey = String(r[timeDim.property.Key] ?? '');
        const num = this.asNumber(r[topicKey]);
        if (num !== null && !byPeriod.has(pKey)) {
          byPeriod.set(pKey, num);
        }
      }
      for (const opt of periodOpts) {
        const val = byPeriod.get(opt.key);
        if (val !== undefined) {
          sparkRaw.push({ periodKey: opt.key, periodLabel: opt.label, value: val });
        }
      }
    }

    let sparkline: MapSparklinePoint[] = [];
    let sparklinePath = '';
    let changePct: number | null = null;
    let changeAbs: number | null = null;

    if (sparkRaw.length >= 2) {
      const vals = sparkRaw.map((s) => s.value);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const span = maxV - minV;
      const w = 240;
      const h = 62;
      const padX = 8;
      const padY = 8;

      sparkline = sparkRaw.map((s, idx) => {
        const x = padX + (idx / (sparkRaw.length - 1)) * (w - padX * 2);
        const norm = span > 0 ? (s.value - minV) / span : 0.5;
        const y = h - padY - norm * (h - padY * 2);
        return { ...s, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
      });

      sparklinePath = sparkline
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`)
        .join(' ');

      const firstVal = sparkRaw[0].value;
      const lastVal = sparkRaw[sparkRaw.length - 1].value;
      changeAbs = lastVal - firstVal;
      changePct = firstVal !== 0 ? (changeAbs / Math.abs(firstVal)) * 100 : null;
    }

    return {
      point,
      cleanName: cleanRegionTitle(point.name),
      sparkline,
      sparklinePath,
      changePct,
      changeAbs,
      isCompared: this.comparedMapRegionKeys().includes(point.key)
    };
  });

  readonly estimatedCells = computed(() => {
    const meta = this.metadata();
    if (!meta) return 0;
    return this.cbsApi.estimateCellCount(this.selection(), meta);
  });

  readonly activeFilterSubtitle = computed(() => {
    const meta = this.metadata();
    if (!meta) return '';
    const sel = this.selection();
    const parts: string[] = [];

    for (const dim of meta.dimensions) {
      if (dim.property.Key === sel.xAxisDimensionKey) continue;
      if (dim.property.Key === sel.seriesMode) continue;
      const keys = sel.dimensionFilters[dim.property.Key] || [];
      if (keys.length === 1) {
        const label = this.formatDimensionValue(dim.property.Key, keys[0]);
        parts.push(`${dim.property.Title}: ${label}`);
      } else if (keys.length > 1) {
        parts.push(`${dim.property.Title}: ${keys.length} ${this.i18n.t('studio.selectedCount')}`);
      }
    }
    return parts.join('  •  ');
  });

  readonly chartModel = computed<ChartRenderModel | null>(() => {
    const meta = this.metadata();
    const rawRows = this.rows();
    const sel = this.selection();
    if (!meta || rawRows.length === 0 || sel.selectedTopicKeys.length === 0) return null;

    const xKey = sel.xAxisDimensionKey;
    const xDim = meta.dimensions.find((d) => d.property.Key === xKey);
    const topicMap = new Map(meta.topics.map((t) => [t.Key, t]));

    // Build ordered unique X keys (respecting CBS dimension order!)
    const selectedXOrder = new Map<string, number>();
    if (xDim) {
      xDim.items.forEach((item, idx) => {
        selectedXOrder.set(item.Key, idx);
        selectedXOrder.set(item.Key.trim(), idx);
      });
    }

    const xKeysSet = new Set<string>();
    for (const r of rawRows) {
      if (xKey && r[xKey] !== undefined && r[xKey] !== null) {
        xKeysSet.add(String(r[xKey]));
      }
    }

    const orderedXKeys = Array.from(xKeysSet).sort((a, b) => {
      const ia = selectedXOrder.get(a) ?? selectedXOrder.get(a.trim()) ?? 999999;
      const ib = selectedXOrder.get(b) ?? selectedXOrder.get(b.trim()) ?? 999999;
      return ia !== ib ? ia - ib : a.localeCompare(b);
    });

    const categories = xKey
      ? orderedXKeys.map((k) => this.formatDimensionValue(xKey, k))
      : [meta.tableInfo.ShortTitle || meta.tableInfo.Title];

    const series: ChartSeriesData[] = [];

    if (sel.seriesMode === 'topics' || !sel.seriesMode) {
      // One series per chosen topic
      for (const topicKey of sel.selectedTopicKeys) {
        const topic = topicMap.get(topicKey);
        const byX = new Map<string, number | null>();

        for (const r of rawRows) {
          const xVal = xKey ? String(r[xKey] ?? '') : 'all';
          const num = this.asNumber(r[topicKey]);
          if (num !== null) {
            if (!byX.has(xVal)) {
              byX.set(xVal, num);
            }
          }
        }

        const values = xKey
          ? orderedXKeys.map((k) => byX.get(k) ?? null)
          : [byX.get('all') ?? null];

        series.push({
          name: topic?.Title || topicKey,
          unit: topic?.Unit || '',
          decimals: topic?.Decimals,
          values
        });
      }
    } else {
      // Split into series by a secondary dimension (for the primary selected topic)
      const splitDimKey = sel.seriesMode;
      const primaryTopicKey = sel.selectedTopicKeys[0];
      const primaryTopic = topicMap.get(primaryTopicKey);

      const splitKeysSet = new Set<string>();
      for (const r of rawRows) {
        if (r[splitDimKey] !== undefined && r[splitDimKey] !== null) {
          splitKeysSet.add(String(r[splitDimKey]));
        }
      }

      const splitKeys = Array.from(splitKeysSet).slice(0, 12);
      for (const sKey of splitKeys) {
        const byX = new Map<string, number | null>();
        for (const r of rawRows) {
          if (String(r[splitDimKey] ?? '') !== sKey) continue;
          const xVal = xKey ? String(r[xKey] ?? '') : 'all';
          const num = this.asNumber(r[primaryTopicKey]);
          if (num !== null && !byX.has(xVal)) {
            byX.set(xVal, num);
          }
        }
        const values = xKey
          ? orderedXKeys.map((k) => byX.get(k) ?? null)
          : [byX.get('all') ?? null];

        series.push({
          name: this.formatDimensionValue(splitDimKey, sKey),
          unit: primaryTopic?.Unit || '',
          decimals: primaryTopic?.Decimals,
          values
        });
      }
    }

    const mapData = sel.chartType === 'map' ? this.mapModel() ?? undefined : undefined;
    const activeTopicKey = sel.chartType === 'map' && mapData ? mapData.topicKey : sel.selectedTopicKeys[0];
    const firstTopic = topicMap.get(activeTopicKey);
    const subtitle =
      sel.chartType === 'map' && mapData
        ? [mapData.topicTitle, mapData.periodLabel].filter(Boolean).join('  •  ')
        : this.activeFilterSubtitle() || meta.tableInfo.Period || '';

    return {
      title: meta.tableInfo.Title,
      subtitle,
      sourceLabel: `${this.i18n.t('app.sourceCredit')} (${meta.tableInfo.Identifier})`,
      categories,
      series,
      chartType: sel.chartType,
      primaryUnit: firstTopic?.Unit || '',
      decimals: firstTopic?.Decimals ?? 1,
      locale: this.i18n.lang(),
      map: mapData
    };
  });

  readonly hasRenderableData = computed(() => {
    const model = this.chartModel();
    if (!model) return false;
    if (model.chartType === 'map') {
      return (model.map?.points.length ?? 0) > 0;
    }
    return model.series.some((s) => s.values.some((v) => v !== null));
  });

  readonly kpiCards = computed<KpiCard[]>(() => {
    const model = this.chartModel();
    if (!model) return [];

    // Regional Map KPIs when viewing the Netherlands Map
    if (model.chartType === 'map' && model.map && model.map.points.length > 0) {
      const m = model.map;
      const top = m.points[0];
      const bottom = m.points[m.points.length - 1];
      const unit = top.unit ? ` ${top.unit}` : '';
      const dec = top.decimals ?? model.decimals;

      const cards: KpiCard[] = [
        {
          label: this.i18n.t('studio.kpiHighest'),
          value: `${this.i18n.formatNumber(top.value, dec)}${unit}`,
          sublabel: `${cleanRegionTitle(top.name)}${m.periodLabel ? ' • ' + m.periodLabel : ''}`,
          trend: 'up'
        },
        {
          label: this.i18n.t('studio.kpiLowest'),
          value: `${this.i18n.formatNumber(bottom.value, dec)}${unit}`,
          sublabel: cleanRegionTitle(bottom.name),
          trend: 'down'
        }
      ];

      if (m.averageValue !== null) {
        cards.push({
          label: this.i18n.t('studio.kpiAverage'),
          value: `${this.i18n.formatNumber(m.averageValue, dec)}${unit}`,
          sublabel: `${m.points.length} ${this.i18n.t('studio.mapDotsShown')}`
        });
      }

      const selected = m.selectedKey ? m.points.find((p) => p.key === m.selectedKey) : null;
      if (selected) {
        cards.push({
          label: cleanRegionTitle(selected.name),
          value: `${this.i18n.formatNumber(selected.value, dec)}${unit}`,
          sublabel: `#${selected.rank} / ${selected.totalRanked}`
        });
      } else {
        const spread = top.value - bottom.value;
        cards.push({
          label: this.i18n.t('studio.kpiSpread'),
          value: `${this.i18n.formatNumber(spread, dec)}${unit}`,
          sublabel: `${cleanRegionTitle(bottom.name)} → ${cleanRegionTitle(top.name)}`
        });
      }

      return cards;
    }

    if (model.series.length === 0) return [];

    const primary = model.series[0];
    const points = primary.values
      .map((v, idx) => ({ v, label: model.categories[idx] || '' }))
      .filter((p): p is { v: number; label: string } => p.v !== null && !Number.isNaN(p.v));

    if (points.length === 0) return [];

    const unit = primary.unit ? ` ${primary.unit}` : '';
    const dec = primary.decimals ?? model.decimals;
    const latest = points[points.length - 1];
    const first = points[0];

    let maxPt = points[0];
    let sum = 0;
    for (const p of points) {
      if (p.v > maxPt.v) maxPt = p;
      sum += p.v;
    }
    const avg = sum / points.length;

    const cards: KpiCard[] = [
      {
        label: this.i18n.t('studio.kpiLatest'),
        value: `${this.i18n.formatNumber(latest.v, dec)}${unit}`,
        sublabel: `${latest.label} • ${primary.name}`
      }
    ];

    if (points.length >= 2) {
      const diff = latest.v - first.v;
      const pct = first.v !== 0 ? (diff / Math.abs(first.v)) * 100 : null;
      const sign = diff > 0 ? '+' : '';
      const pctText = pct !== null ? ` (${sign}${this.i18n.formatNumber(pct, 1)}%)` : '';
      cards.push({
        label: this.i18n.t('studio.kpiChange'),
        value: `${sign}${this.i18n.formatNumber(diff, dec)}${pctText}`,
        sublabel: `${first.label} → ${latest.label}`,
        trend: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
      });
    }

    cards.push(
      {
        label: this.i18n.t('studio.kpiHighest'),
        value: `${this.i18n.formatNumber(maxPt.v, dec)}${unit}`,
        sublabel: maxPt.label
      },
      {
        label: this.i18n.t('studio.kpiAverage'),
        value: `${this.i18n.formatNumber(avg, dec)}${unit}`,
        sublabel: `${points.length} ${this.i18n.lang() === 'nl' ? 'datapunten' : 'data points'}`
      }
    );

    return cards;
  });

  readonly tableColumns = computed<TableColumn[]>(() => {
    const meta = this.metadata();
    if (!meta) return [];
    const cols: TableColumn[] = meta.dimensions.map((d) => ({
      key: d.property.Key,
      label: d.property.Title,
      isNumeric: false
    }));

    for (const t of this.selectedTopicObjects()) {
      cols.push({
        key: t.Key,
        label: t.Title,
        unit: t.Unit,
        isNumeric: true,
        decimals: t.Decimals
      });
    }
    return cols;
  });

  readonly sortedTableRows = computed(() => {
    const list = this.rows();
    const q = this.tableSearch().trim().toLowerCase();
    const cols = this.tableColumns();

    let filtered = list;
    if (q) {
      filtered = list.filter((row) =>
        cols.some((col) => {
          const val = col.isNumeric
            ? String(row[col.key] ?? '')
            : this.formatDimensionValue(col.key, row[col.key]);
          return val.toLowerCase().includes(q);
        })
      );
    }

    const sCol = this.sortColumn();
    if (!sCol) return filtered;

    const colDef = cols.find((c) => c.key === sCol);
    const dir = this.sortDirection() === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (colDef?.isNumeric) {
        const na = this.asNumber(a[sCol]) ?? -Infinity;
        const nb = this.asNumber(b[sCol]) ?? -Infinity;
        return (na - nb) * dir;
      }
      const sa = this.formatDimensionValue(sCol, a[sCol]);
      const sb = this.formatDimensionValue(sCol, b[sCol]);
      return sa.localeCompare(sb) * dir;
    });
  });

  readonly statlineExternalUrl = computed(() => {
    const meta = this.metadata();
    const id = meta?.tableInfo.Identifier || this.tableId();
    const lang = meta?.tableInfo.Language || this.i18n.lang();
    return `https://opendata.cbs.nl/#/CBS/${lang}/dataset/${id}/table`;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('tableId');
      if (id && id !== this.tableId()) {
        this.tableId.set(id);
        void this.loadDataset(id);
      }
    });
  }

  async loadDataset(id: string): Promise<void> {
    this.loadingMeta.set(true);
    this.metaError.set(null);
    this.rows.set([]);
    this.topicSearch.set('');
    this.dimensionSearch.set({});
    this.remoteDimResults.set({});
    this.selectedMapRegionKey.set(null);
    this.comparedMapRegionKeys.set([]);
    this.activeMapPeriodKey.set(null);
    this.activeMapTopicKey.set(null);

    try {
      const meta = await this.cbsApi.getDatasetMetadata(id);
      this.metadata.set(meta);
      this.nav.setDatasetContext(id, meta.tableInfo.Title, false);

      const defaultSel = this.cbsApi.buildSmartDefaultSelection(meta);
      const hydrated = this.applyUrlParamsToSelection(defaultSel, meta);
      this.selection.set(hydrated);

      // Keep dimension accordions collapsed by default so the sidebar stays calm and scannable
      this.openDimensionKey.set(null);
      this.layoutSectionOpen.set(false);

      // If opened directly in map mode without regional filter params, auto-select the requested or default regional level
      if (hydrated.chartType === 'map') {
        const geoDim = this.mappableGeoDimension();
        const levels = this.availableRegionLevels();
        const requestedLevel = this.route.snapshot.queryParamMap.get('mapLevel');
        const matchedLevel = levels.find((l) => l.level === requestedLevel);
        const selGeo = geoDim ? hydrated.dimensionFilters[geoDim.property.Key] || [] : [];
        const nonNationalCount = selGeo.filter((k) => !isNationalTotalCode(k)).length;
        if (matchedLevel && nonNationalCount < 2) {
          this.applyMapRegionLevel(matchedLevel, true);
          return;
        } else if (levels.length > 0 && nonNationalCount < 2) {
          this.applyMapRegionLevel(levels[0], true);
          return;
        }
      }

      await this.executeQuery();
    } catch (err) {
      this.metaError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.loadingMeta.set(false);
    }
  }

  async executeQuery(): Promise<void> {
    const meta = this.metadata();
    const sel = this.selection();
    if (!meta || sel.selectedTopicKeys.length === 0) {
      this.rows.set([]);
      return;
    }

    if (this.estimatedCells() > 10000) {
      return;
    }

    this.loadingData.set(true);
    this.dataError.set(null);
    try {
      const result = await this.cbsApi.queryTypedDataSet(meta.tableInfo.Identifier, sel, meta);
      this.rows.set(result);
      this.nav.setDatasetContext(meta.tableInfo.Identifier, meta.tableInfo.Title, result.length > 0);
    } catch (err) {
      this.dataError.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.loadingData.set(false);
    }
  }

  private scheduleQuery(): void {
    this.syncSelectionToUrl();
    if (this.queryDebounceTimer) {
      clearTimeout(this.queryDebounceTimer);
    }
    this.queryDebounceTimer = setTimeout(() => {
      void this.executeQuery();
    }, 260);
  }

  isTopicSelected(key: string): boolean {
    return this.selection().selectedTopicKeys.includes(key);
  }

  toggleTopic(key: string): void {
    const current = this.selection();
    const exists = current.selectedTopicKeys.includes(key);
    let next: string[];
    if (exists) {
      if (current.selectedTopicKeys.length <= 1) return; // Always keep at least 1 metric
      next = current.selectedTopicKeys.filter((k) => k !== key);
    } else {
      if (current.selectedTopicKeys.length >= 5) return;
      next = [...current.selectedTopicKeys, key];
    }
    this.selection.set({ ...current, selectedTopicKeys: next });
    this.scheduleQuery();
  }

  toggleTopicInfo(key: string): void {
    this.expandedTopicInfo.set(this.expandedTopicInfo() === key ? null : key);
  }

  toggleDimensionPanel(key: string): void {
    this.openDimensionKey.set(this.openDimensionKey() === key ? null : key);
  }

  isDimensionItemSelected(dimKey: string, itemKey: string): boolean {
    const list = this.selection().dimensionFilters[dimKey] || [];
    return list.includes(itemKey);
  }

  toggleDimensionItem(dimKey: string, itemKey: string): void {
    const current = this.selection();
    const existing = current.dimensionFilters[dimKey] || [];
    const has = existing.includes(itemKey);
    let nextList: string[];

    if (has) {
      if (existing.length <= 1) return; // Always keep at least 1 selected item
      nextList = existing.filter((k) => k !== itemKey);
    } else {
      nextList = [...existing, itemKey];
    }

    // If user picks multiple items in a non-X dimension, automatically offer splitting series by it if only 1 topic is selected!
    let nextSeriesMode = current.seriesMode;
    if (
      dimKey !== current.xAxisDimensionKey &&
      nextList.length > 1 &&
      current.selectedTopicKeys.length === 1 &&
      current.seriesMode === 'topics'
    ) {
      nextSeriesMode = dimKey;
    }

    this.selection.set({
      ...current,
      seriesMode: nextSeriesMode,
      dimensionFilters: {
        ...current.dimensionFilters,
        [dimKey]: nextList
      }
    });
    this.scheduleQuery();
  }

  applyTimePreset(dim: CbsDimensionMeta, preset: number | 'allYears' | 'latest12'): void {
    const yearly = dim.items.filter((i) => i.Key.trim().endsWith('JJ00'));
    let chosen: CbsDimensionItem[];

    if (preset === 'latest12') {
      chosen = dim.items.slice(-12);
    } else if (preset === 'allYears') {
      chosen = yearly.length >= 2 ? yearly : dim.items.slice(-40);
    } else {
      const pool = yearly.length >= 2 ? yearly : dim.items;
      chosen = pool.slice(-preset);
    }

    this.setDimensionSelection(dim.property.Key, chosen.map((c) => c.Key));
  }

  selectDimensionTotal(dim: CbsDimensionMeta): void {
    const total = dim.items.find((i) => this.cbsApi.isTotalLikeItem(i)) || dim.items[0];
    if (!total) return;
    this.setDimensionSelection(dim.property.Key, [total.Key]);
  }

  selectDimensionTopN(dim: CbsDimensionMeta, n: number): void {
    const nonTotal = dim.items.filter((i) => !this.cbsApi.isTotalLikeItem(i));
    const pool = nonTotal.length >= 2 ? nonTotal : dim.items;
    const keys = pool.slice(0, n).map((i) => i.Key);

    const current = this.selection();
    let nextSeriesMode = current.seriesMode;
    if (
      dim.property.Key !== current.xAxisDimensionKey &&
      keys.length > 1 &&
      current.selectedTopicKeys.length === 1
    ) {
      nextSeriesMode = dim.property.Key;
    }

    this.selection.set({
      ...current,
      seriesMode: nextSeriesMode,
      dimensionFilters: {
        ...current.dimensionFilters,
        [dim.property.Key]: keys
      }
    });
    this.scheduleQuery();
  }

  private setDimensionSelection(dimKey: string, keys: string[]): void {
    const current = this.selection();
    this.selection.set({
      ...current,
      dimensionFilters: {
        ...current.dimensionFilters,
        [dimKey]: keys
      }
    });
    this.scheduleQuery();
  }

  onDimensionSearchChange(dim: CbsDimensionMeta, value: string): void {
    const key = dim.property.Key;
    this.dimensionSearch.set({ ...this.dimensionSearch(), [key]: value });

    // For very large truncated dimensions (e.g., 16,000 neighborhoods), query CBS server live!
    if (dim.truncated && value.trim().length >= 2) {
      const existingTimer = this.remoteSearchTimers.get(key);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(async () => {
        try {
          const found = await this.cbsApi.searchDimensionItems(this.tableId(), key, value);
          this.remoteDimResults.set({ ...this.remoteDimResults(), [key]: found });
        } catch {
          // Ignore remote search hiccups
        }
      }, 320);
      this.remoteSearchTimers.set(key, timer);
    }
  }

  getVisibleDimensionItems(dim: CbsDimensionMeta): CbsDimensionItem[] {
    const q = (this.dimensionSearch()[dim.property.Key] || '').trim().toLowerCase();
    const remote = this.remoteDimResults()[dim.property.Key] || [];
    const selectedSet = new Set(this.selection().dimensionFilters[dim.property.Key] || []);

    // Merge local + remote items without duplicates
    const combinedMap = new Map<string, CbsDimensionItem>();
    for (const item of dim.items) combinedMap.set(item.Key, item);
    for (const item of remote) combinedMap.set(item.Key, item);
    const all = Array.from(combinedMap.values());

    if (!q) {
      // Keep selected items easily visible at top for huge lists, preserving natural order for time dimensions
      if (dim.isTime) {
        return [...all].reverse().slice(0, 120);
      }
      const selectedItems = all.filter((i) => selectedSet.has(i.Key));
      const unselectedItems = all.filter((i) => !selectedSet.has(i.Key));
      return [...selectedItems, ...unselectedItems].slice(0, 120);
    }

    const matches = all.filter(
      (i) => i.Title.toLowerCase().includes(q) || i.Key.trim().toLowerCase().includes(q)
    );

    if (dim.isTime) {
      // Surface exact & yearly (JJ00) matches first, then newest matching periods
      const exactOrYearly: CbsDimensionItem[] = [];
      const others: CbsDimensionItem[] = [];
      for (const item of [...matches].reverse()) {
        const titleLower = item.Title.trim().toLowerCase();
        if (titleLower === q || item.Key.trim().endsWith('JJ00')) {
          exactOrYearly.push(item);
        } else {
          others.push(item);
        }
      }
      return [...exactOrYearly, ...others].slice(0, 120);
    }

    return matches.slice(0, 120);
  }

  summarizeDimensionSelection(dim: CbsDimensionMeta): string {
    const keys = this.selection().dimensionFilters[dim.property.Key] || [];
    if (keys.length === 0) return '—';
    const labels = keys.slice(0, 2).map((k) => this.formatDimensionValue(dim.property.Key, k));
    if (keys.length <= 2) return labels.join(', ');
    return `${labels[0]}, ${labels[1]} +${keys.length - 2}`;
  }

  updateXAxis(dimKey: string): void {
    const current = this.selection();
    const nextSeriesMode = current.seriesMode === dimKey ? 'topics' : current.seriesMode;
    this.selection.set({
      ...current,
      xAxisDimensionKey: dimKey,
      seriesMode: nextSeriesMode
    });
    this.syncSelectionToUrl();
  }

  updateSeriesMode(mode: string): void {
    this.selection.set({ ...this.selection(), seriesMode: mode });
    this.syncSelectionToUrl();
  }

  setChartType(kind: ChartKind): void {
    if (kind === 'map') {
      const geoDim = this.mappableGeoDimension();
      if (!geoDim) return;

      const current = this.selection();
      const selectedGeoKeys = current.dimensionFilters[geoDim.property.Key] || [];
      const nonNationalMappable = selectedGeoKeys.filter(
        (k) => !isNationalTotalCode(k) && Boolean(resolveNlRegionCoords(k, this.formatDimensionValue(geoDim.property.Key, k)))
      );

      // If only Nederland or a single region is currently selected, automatically load the best regional breakdown!
      if (nonNationalMappable.length < 2) {
        const levels = this.availableRegionLevels();
        if (levels.length > 0) {
          this.applyMapRegionLevel(levels[0], true);
          return;
        }
        // Fallback for non-standard Dutch geo dimensions matched by name
        const fallbackKeys = geoDim.items
          .filter((item) => !isNationalTotalCode(item.Key, item.Title) && Boolean(resolveNlRegionCoords(item.Key, item.Title)))
          .slice(0, 40)
          .map((i) => i.Key);
        if (fallbackKeys.length >= 2) {
          this.selection.set({
            ...current,
            chartType: 'map',
            dimensionFilters: {
              ...current.dimensionFilters,
              [geoDim.property.Key]: fallbackKeys
            }
          });
          this.scheduleQuery();
          return;
        }
      }
    }

    this.selection.set({ ...this.selection(), chartType: kind });
    this.syncSelectionToUrl();
  }

  applyMapRegionLevel(lvl: AvailableRegionLevel, forceMapChart = false): void {
    const meta = this.metadata();
    const geoDim = this.mappableGeoDimension();
    if (!meta || !geoDim) return;

    const current = this.selection();
    const nextFilters: Record<string, string[]> = {
      ...current.dimensionFilters,
      [geoDim.property.Key]: lvl.items.map((i) => i.Key)
    };

    // Keep estimated cells safely under CBS's 10,000-cell limit when switching to dense levels (e.g. 342+ municipalities)
    const timeDim = meta.dimensions.find((d) => d.isTime);
    if (timeDim) {
      const topicCount = Math.max(1, current.selectedTopicKeys.length);
      let otherCombos = 1;
      for (const dim of meta.dimensions) {
        if (dim.property.Key === geoDim.property.Key || dim.property.Key === timeDim.property.Key) {
          continue;
        }
        otherCombos *= Math.max(1, (nextFilters[dim.property.Key] || []).length);
      }
      const maxPeriods = Math.max(1, Math.floor(8500 / (lvl.items.length * otherCombos * topicCount)));
      const currentPeriods = nextFilters[timeDim.property.Key] || [];
      if (currentPeriods.length > maxPeriods) {
        // Keep latest N periods (preferring up to 5 years for dense municipality maps)
        const targetCount = Math.min(maxPeriods, lvl.level === 'municipalities' ? 5 : maxPeriods);
        nextFilters[timeDim.property.Key] = currentPeriods.slice(-targetCount);
      }
    }

    this.selectedMapRegionKey.set(null);
    this.selection.set({
      ...current,
      chartType: forceMapChart ? 'map' : current.chartType,
      dimensionFilters: nextFilters
    });
    this.scheduleQuery();
  }

  onMapPointClick(point: MapPointData): void {
    this.selectedMapRegionKey.set(point.key);
  }

  stepMapPeriod(delta: number): void {
    const options = this.mapPeriodOptions();
    if (options.length === 0) return;
    const nextIdx = Math.max(0, Math.min(options.length - 1, this.activeMapPeriodIndex() + delta));
    this.activeMapPeriodKey.set(options[nextIdx].key);
  }

  setMapPeriodByIndex(index: number | string): void {
    const options = this.mapPeriodOptions();
    const idx = Number(index);
    if (Number.isNaN(idx) || idx < 0 || idx >= options.length) return;
    this.activeMapPeriodKey.set(options[idx].key);
  }

  toggleCompareRegion(regionKey: string): void {
    const current = this.comparedMapRegionKeys();
    if (current.includes(regionKey)) {
      this.comparedMapRegionKeys.set(current.filter((k) => k !== regionKey));
    } else if (current.length < 8) {
      this.comparedMapRegionKeys.set([...current, regionKey]);
    }
  }

  viewRegionTrend(regionKey: string): void {
    const meta = this.metadata();
    const geoDim = this.mappableGeoDimension();
    if (!meta || !geoDim) return;

    const current = this.selection();
    const timeDim = meta.dimensions.find((d) => d.isTime);
    const nextFilters: Record<string, string[]> = {
      ...current.dimensionFilters,
      [geoDim.property.Key]: [regionKey]
    };

    // If time was narrowed for dense municipalities, expand back to a crisp 10-year trend
    if (timeDim && (nextFilters[timeDim.property.Key]?.length ?? 0) < 5) {
      const yearly = timeDim.items.filter((i) => i.Key.trim().endsWith('JJ00'));
      const pool = yearly.length >= 2 ? yearly : timeDim.items;
      nextFilters[timeDim.property.Key] = pool.slice(-12).map((i) => i.Key);
    }

    const nextXAxis = timeDim ? timeDim.property.Key : current.xAxisDimensionKey;
    const nextChart: ChartKind = timeDim ? 'line' : 'bar';

    this.selection.set({
      ...current,
      dimensionFilters: nextFilters,
      xAxisDimensionKey: nextXAxis,
      seriesMode: 'topics',
      chartType: nextChart
    });
    this.scheduleQuery();
  }

  compareRegionsInChart(): void {
    const meta = this.metadata();
    const geoDim = this.mappableGeoDimension();
    const keys = this.comparedMapRegionKeys();
    if (!meta || !geoDim || keys.length === 0) return;

    const current = this.selection();
    const timeDim = meta.dimensions.find((d) => d.isTime);
    const nextFilters: Record<string, string[]> = {
      ...current.dimensionFilters,
      [geoDim.property.Key]: [...keys]
    };

    if (timeDim && (nextFilters[timeDim.property.Key]?.length ?? 0) < 5) {
      const yearly = timeDim.items.filter((i) => i.Key.trim().endsWith('JJ00'));
      const pool = yearly.length >= 2 ? yearly : timeDim.items;
      nextFilters[timeDim.property.Key] = pool.slice(-10).map((i) => i.Key);
    }

    const hasTime = Boolean(timeDim && (nextFilters[timeDim.property.Key]?.length ?? 0) >= 2);
    this.selection.set({
      ...current,
      dimensionFilters: nextFilters,
      xAxisDimensionKey: hasTime && timeDim ? timeDim.property.Key : geoDim.property.Key,
      seriesMode: hasTime ? geoDim.property.Key : 'topics',
      chartType: hasTime ? 'line' : 'bar'
    });
    this.scheduleQuery();
  }

  resetMapZoom(): void {
    this.chartCanvas?.resetMapZoom();
  }

  cleanRegionName(title: string): string {
    return cleanRegionTitle(title);
  }

  getRegionLevelLabel(level: Exclude<MapRegionLevel, 'custom'>): string {
    switch (level) {
      case 'provinces':
        return this.i18n.t('studio.mapLevelProvinces');
      case 'corop':
        return this.i18n.t('studio.mapLevelCorop');
      case 'municipalities':
        return this.i18n.t('studio.mapLevelMunicipalities');
      case 'landsdelen':
        return this.i18n.t('studio.mapLevelLandsdelen');
    }
  }

  toggleSort(colKey: string): void {
    if (this.sortColumn() === colKey) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(colKey);
      this.sortDirection.set('asc');
    }
  }

  formatDimensionValue(dimKey: string, rawValue: unknown): string {
    if (rawValue === null || rawValue === undefined) return '—';
    const str = String(rawValue);
    const lookup = this.dimensionLookup().get(dimKey);
    const match = lookup?.get(str) || lookup?.get(str.trim());
    return match ? match.Title.trim() : str.trim();
  }

  asNumber(val: unknown): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  }

  cleanText(text: string, maxLen: number): string {
    const cleaned = text.replace(/\r\n/g, '\n').trim();
    return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trim()}…` : cleaned;
  }

  // ---- EXPORTS & SHAREABLE LINKS ----

  exportPng(): void {
    const meta = this.metadata();
    if (!meta || !this.chartCanvas) return;
    const dataUrl = this.chartCanvas.exportPngDataUrl();
    if (!dataUrl) return;
    const base = `${meta.tableInfo.Identifier}-${meta.tableInfo.ShortTitle || 'chart'}`;
    this.exportService.downloadDataUrl(
      dataUrl,
      `${this.exportService.sanitizeFilename(base)}.png`
    );
  }

  exportSvg(): void {
    const meta = this.metadata();
    if (!meta || !this.chartCanvas) return;
    const svg = this.chartCanvas.exportSvgMarkup();
    if (!svg) return;
    const base = `${meta.tableInfo.Identifier}-${meta.tableInfo.ShortTitle || 'chart'}`;
    this.exportService.downloadSvgString(svg, base);
  }

  exportCsv(): void {
    const payload = this.buildExportTablePayload();
    if (payload) this.exportService.exportCsv(payload);
  }

  exportExcel(): void {
    const payload = this.buildExportTablePayload();
    if (payload) this.exportService.exportExcel(payload);
  }

  async copyShareLink(): Promise<void> {
    this.syncSelectionToUrl();
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2400);
    } catch {
      // Fallback prompt if clipboard API unavailable
      window.prompt('Copy link:', url);
    }
  }

  goBack(): void {
    const themeId = this.nav.activeThemeId();
    const returnQp = this.nav.activeReturnQueryParams();
    if (themeId !== null) {
      this.router.navigate(['/theme', themeId]);
    } else if (returnQp) {
      this.router.navigate(['/search'], { queryParams: returnQp });
    } else {
      this.router.navigate(['/']);
    }
  }

  private buildExportTablePayload() {
    const meta = this.metadata();
    if (!meta) return null;
    const cols = this.tableColumns();
    const headers = cols.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label));
    const exportRows = this.sortedTableRows().map((r) =>
      cols.map((c) =>
        c.isNumeric ? this.asNumber(r[c.key]) : this.formatDimensionValue(c.key, r[c.key])
      )
    );

    return {
      filenameBase: `${meta.tableInfo.Identifier}-${meta.tableInfo.ShortTitle || 'data'}`,
      headers,
      rows: exportRows,
      tableInfo: meta.tableInfo,
      locale: this.i18n.lang()
    };
  }

  private syncSelectionToUrl(): void {
    const sel = this.selection();
    const queryParams: Record<string, string> = {
      lang: this.i18n.lang(),
      chart: sel.chartType
    };
    if (sel.chartType === 'map' && this.activeMapRegionLevel() !== 'custom') {
      queryParams['mapLevel'] = this.activeMapRegionLevel();
    }
    if (sel.selectedTopicKeys.length > 0) {
      queryParams['topics'] = sel.selectedTopicKeys.join(',');
    }
    if (sel.xAxisDimensionKey) {
      queryParams['x'] = sel.xAxisDimensionKey;
    }
    if (sel.seriesMode && sel.seriesMode !== 'topics') {
      queryParams['series'] = sel.seriesMode;
    }
    for (const [dimKey, keys] of Object.entries(sel.dimensionFilters)) {
      if (keys.length > 0 && keys.length <= 40) {
        queryParams[`f_${dimKey}`] = keys.map((k) => k.trim()).join(',');
      }
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true
    });
  }

  private applyUrlParamsToSelection(
    base: QuerySelection,
    meta: DatasetMetadata
  ): QuerySelection {
    const qp = this.route.snapshot.queryParamMap;
    const next: QuerySelection = {
      ...base,
      dimensionFilters: { ...base.dimensionFilters }
    };

    const langParam = qp.get('lang');
    if (langParam === 'nl' || langParam === 'en') {
      this.i18n.setLanguage(langParam);
    }

    const chartParam = qp.get('chart') as ChartKind | null;
    if (
      chartParam &&
      ['line', 'bar', 'area', 'stackedBar', 'donut', 'map'].includes(chartParam)
    ) {
      if (chartParam !== 'map' || findMappableGeoDimension(meta)) {
        next.chartType = chartParam;
      }
    }

    const topicsParam = qp.get('topics');
    if (topicsParam) {
      const validKeys = new Set(meta.topics.map((t) => t.Key));
      const requested = topicsParam.split(',').filter((k) => validKeys.has(k));
      if (requested.length > 0) {
        next.selectedTopicKeys = requested.slice(0, 5);
      }
    }

    const xParam = qp.get('x');
    if (xParam && meta.dimensions.some((d) => d.property.Key === xParam)) {
      next.xAxisDimensionKey = xParam;
    }

    const seriesParam = qp.get('series');
    if (
      seriesParam &&
      (seriesParam === 'topics' || meta.dimensions.some((d) => d.property.Key === seriesParam))
    ) {
      next.seriesMode = seriesParam;
    }

    for (const dim of meta.dimensions) {
      const raw = qp.get(`f_${dim.property.Key}`);
      if (!raw) continue;
      const trimmedLookup = new Map(dim.items.map((i) => [i.Key.trim(), i.Key]));
      const resolved = raw
        .split(',')
        .map((k) => trimmedLookup.get(k.trim()))
        .filter((k): k is string => Boolean(k));
      if (resolved.length > 0) {
        next.dimensionFilters[dim.property.Key] = resolved;
      }
    }

    return next;
  }
}
