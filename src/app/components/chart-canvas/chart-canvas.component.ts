import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  input
} from '@angular/core';
import * as echarts from 'echarts';
import { ChartRenderModel } from '../../models/cbs.models';

const EDITORIAL_PALETTE = [
  '#0052A5', // CBS Cobalt
  '#D95D24', // Dutch Ochre
  '#0D7A6F', // Polder Teal
  '#B8860B', // Archival Gold
  '#6B4C9A', // Heather Plum
  '#C0392B', // Brick Red
  '#2E7D32', // Meadow Green
  '#3B6E8C', // North Sea Slate
  '#8C4A27', // Terracotta
  '#4A5568'  // Charcoal
];

@Component({
  selector: 'app-chart-canvas',
  standalone: true,
  template: `
    <div class="w-full relative">
      <div #chartHost class="w-full h-[380px] sm:h-[460px]"></div>
    </div>
  `
})
export class ChartCanvasComponent implements AfterViewInit, OnChanges, OnDestroy {
  readonly model = input.required<ChartRenderModel>();

  @ViewChild('chartHost', { static: true }) chartHost!: ElementRef<HTMLDivElement>;

  private chartInstance: echarts.ECharts | null = null;
  private resizeObserver: ResizeObserver | null = null;

  ngAfterViewInit(): void {
    this.chartInstance = echarts.init(this.chartHost.nativeElement, undefined, {
      renderer: 'canvas'
    });
    this.renderChart();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.chartInstance?.resize();
      });
      this.resizeObserver.observe(this.chartHost.nativeElement);
    }
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.chartInstance) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.chartInstance?.dispose();
    this.chartInstance = null;
  }

  /**
   * Generates a publication-grade 2x PNG with title, subtitle, and CBS source attribution.
   */
  exportPngDataUrl(): string | null {
    const data = this.model();
    const width = Math.max(this.chartHost.nativeElement.clientWidth || 1000, 960);
    const height = 580;

    const tempDiv = document.createElement('div');
    tempDiv.style.width = `${width}px`;
    tempDiv.style.height = `${height}px`;
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '-99999px';
    tempDiv.style.top = '-99999px';
    document.body.appendChild(tempDiv);

    try {
      const tempChart = echarts.init(tempDiv, undefined, { renderer: 'canvas' });
      tempChart.setOption(this.buildOption(data, true));
      const dataUrl = tempChart.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#FFFFFF'
      });
      tempChart.dispose();
      return dataUrl;
    } finally {
      document.body.removeChild(tempDiv);
    }
  }

  /**
   * Generates a crisp vector SVG string with title and CBS attribution.
   */
  exportSvgMarkup(): string | null {
    const data = this.model();
    const width = Math.max(this.chartHost.nativeElement.clientWidth || 1000, 960);
    const height = 580;

    const tempDiv = document.createElement('div');
    tempDiv.style.width = `${width}px`;
    tempDiv.style.height = `${height}px`;
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '-99999px';
    tempDiv.style.top = '-99999px';
    document.body.appendChild(tempDiv);

    try {
      const tempChart = echarts.init(tempDiv, undefined, { renderer: 'svg' });
      tempChart.setOption(this.buildOption(data, true));
      const svgEl = tempDiv.querySelector('svg');
      const markup = svgEl ? new XMLSerializer().serializeToString(svgEl) : null;
      tempChart.dispose();
      return markup;
    } finally {
      document.body.removeChild(tempDiv);
    }
  }

  private renderChart(): void {
    if (!this.chartInstance) return;
    const option = this.buildOption(this.model(), false);
    this.chartInstance.setOption(option, true);
  }

  private buildOption(data: ChartRenderModel, forExport: boolean): echarts.EChartsOption {
    const localeCode = data.locale === 'nl' ? 'nl-NL' : 'en-US';
    const formatVal = (val: unknown, decimals = data.decimals): string => {
      if (val === null || val === undefined || val === '' || Number.isNaN(Number(val))) {
        return '—';
      }
      return new Intl.NumberFormat(localeCode, {
        minimumFractionDigits: decimals >= 0 ? Math.min(decimals, 2) : 0,
        maximumFractionDigits: decimals >= 0 ? Math.min(decimals, 2) : 2
      }).format(Number(val));
    };

    const formatCompact = (val: number): string => {
      const abs = Math.abs(val);
      if (abs >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
      if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
      if (abs >= 10_000) return `${Math.round(val / 1_000)}k`;
      return new Intl.NumberFormat(localeCode, { maximumFractionDigits: 1 }).format(val);
    };

    const exportTitleBlock: echarts.TitleComponentOption | undefined = forExport
      ? {
          text: data.title,
          subtext: data.subtitle,
          left: 24,
          top: 16,
          textStyle: {
            fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
            fontSize: 18,
            fontWeight: 600,
            color: '#141923'
          },
          subtextStyle: {
            fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
            fontSize: 12,
            color: '#596375'
          }
        }
      : undefined;

    const exportFooterGraphic: echarts.GraphicComponentOption[] | undefined = forExport
      ? [
          {
            type: 'text',
            left: 24,
            bottom: 12,
            style: {
              text: `${data.sourceLabel}  •  StatLineViewer`,
              fill: '#7D8798',
              font: '500 11px "Source Sans 3", "Segoe UI", sans-serif'
            }
          }
        ]
      : undefined;

    // Donut Mode
    if (data.chartType === 'donut') {
      let donutData: { name: string; value: number }[] = [];

      if (data.series.length > 1) {
        // Compare multiple series at the latest available category index
        const lastIdx = Math.max(0, data.categories.length - 1);
        donutData = data.series
          .map((s) => ({ name: s.name, value: Number(s.values[lastIdx] ?? 0) }))
          .filter((d) => d.value > 0);
      } else if (data.series.length === 1) {
        const s = data.series[0];
        donutData = data.categories
          .map((cat, idx) => ({ name: cat, value: Number(s.values[idx] ?? 0) }))
          .filter((d) => d.value > 0);
      }

      return {
        animation: !forExport,
        backgroundColor: forExport ? '#FFFFFF' : 'transparent',
        color: EDITORIAL_PALETTE,
        title: exportTitleBlock,
        graphic: exportFooterGraphic,
        tooltip: {
          trigger: 'item',
          backgroundColor: '#141923',
          borderColor: '#141923',
          textStyle: { color: '#FCFBF8', fontFamily: '"Source Sans 3", "Segoe UI", sans-serif', fontSize: 12 },
          formatter: (params: unknown) => {
            const p = params as { name: string; value: number; percent: number; marker: string };
            const unitSuffix = data.primaryUnit ? ` ${data.primaryUnit}` : '';
            return `<div style="font-weight:600;margin-bottom:4px">${p.name}</div>
              <div>${p.marker} ${formatVal(p.value)}${unitSuffix} <span style="opacity:0.75">(${p.percent}%)</span></div>`;
          }
        },
        legend: {
          type: 'scroll',
          bottom: forExport ? 36 : 4,
          textStyle: { color: '#4E5968', fontFamily: '"Source Sans 3", "Segoe UI", sans-serif', fontSize: 12 }
        },
        series: [
          {
            type: 'pie',
            radius: ['46%', '72%'],
            center: ['50%', forExport ? '52%' : '46%'],
            avoidLabelOverlap: true,
            itemStyle: {
              borderRadius: 6,
              borderColor: '#FFFFFF',
              borderWidth: 2
            },
            label: {
              show: true,
              color: '#2E3746',
              fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
              fontSize: 11,
              formatter: '{b}: {d}%'
            },
            data: donutData
          }
        ]
      };
    }

    // Cartesian Modes (Line, Area, Bar, Stacked Bar)
    const isStacked = data.chartType === 'stackedBar';
    const isBar = data.chartType === 'bar' || isStacked;
    const isArea = data.chartType === 'area';
    const needsZoom = !forExport && data.categories.length > 18;
    const rotateLabels = data.categories.length > 9 || data.categories.some((c) => c.length > 14);

    const seriesConfig: echarts.SeriesOption[] = data.series.map((s, idx) => {
      const color = EDITORIAL_PALETTE[idx % EDITORIAL_PALETTE.length];
      if (isBar) {
        return {
          name: s.name,
          type: 'bar',
          stack: isStacked ? 'total' : undefined,
          barMaxWidth: 42,
          itemStyle: {
            color,
            borderRadius: isStacked ? [0, 0, 0, 0] : [5, 5, 0, 0]
          },
          emphasis: { focus: 'series' },
          data: s.values
        };
      }
      return {
        name: s.name,
        type: 'line',
        smooth: 0.22,
        showSymbol: data.categories.length <= 24,
        symbolSize: 6,
        connectNulls: true,
        lineStyle: { width: 2.6, color },
        itemStyle: { color },
        areaStyle: isArea
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: `${color}42` },
                { offset: 1, color: `${color}05` }
              ])
            }
          : undefined,
        emphasis: { focus: 'series' },
        data: s.values
      };
    });

    const showLegend = data.series.length > 1;

    return {
      animation: !forExport,
      animationDuration: 420,
      backgroundColor: forExport ? '#FFFFFF' : 'transparent',
      color: EDITORIAL_PALETTE,
      title: exportTitleBlock,
      graphic: exportFooterGraphic,
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#141923',
        borderColor: '#141923',
        padding: [10, 14],
        textStyle: {
          color: '#FCFBF8',
          fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
          fontSize: 12
        },
        axisPointer: {
          type: isBar ? 'shadow' : 'line',
          lineStyle: { color: '#7D8798', type: 'dashed' },
          shadowStyle: { color: 'rgba(0, 82, 165, 0.06)' }
        },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          if (list.length === 0) return '';
          const header = (list[0] as { axisValueLabel?: string }).axisValueLabel || '';
          const rows = list
            .map((item: unknown) => {
              const p = item as { seriesName: string; seriesIndex: number; value: number | null; marker: string };
              const meta = data.series[p.seriesIndex];
              const unit = meta?.unit || data.primaryUnit || '';
              const formatted = formatVal(p.value, meta?.decimals ?? data.decimals);
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px">
                <span style="display:flex;align-items:center;gap:6px;opacity:0.9">${p.marker}<span>${p.seriesName}</span></span>
                <span style="font-family:'Source Sans 3','Segoe UI',sans-serif;font-variant-numeric:tabular-nums;font-weight:600">${formatted}${unit ? '<span style="font-weight:400;opacity:0.8"> ' + unit + '</span>' : ''}</span>
              </div>`;
            })
            .join('');
          return `<div style="font-weight:600;border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:4px;margin-bottom:4px">${header}</div>${rows}`;
        }
      },
      legend: showLegend
        ? {
            type: 'scroll',
            top: forExport ? 68 : 0,
            left: forExport ? 24 : 0,
            textStyle: {
              color: '#2E3746',
              fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
              fontSize: 12
            },
            itemWidth: 14,
            itemHeight: 8
          }
        : undefined,
      grid: {
        top: forExport ? (showLegend ? 112 : 84) : showLegend ? 44 : 24,
        left: forExport ? 32 : 12,
        right: forExport ? 32 : 18,
        bottom: forExport ? 56 : needsZoom ? 66 : 18,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.categories,
        boundaryGap: isBar,
        axisLine: { lineStyle: { color: '#DDD7C7' } },
        axisTick: { show: false },
        axisLabel: {
          color: '#596375',
          fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
          fontSize: 11,
          rotate: rotateLabels ? 30 : 0,
          formatter: (val: string) => (val.length > 22 ? `${val.slice(0, 20)}…` : val)
        }
      },
      yAxis: {
        type: 'value',
        name: data.primaryUnit || '',
        nameTextStyle: {
          color: '#7D8798',
          fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
          fontSize: 11,
          padding: [0, 0, 4, 0]
        },
        axisLabel: {
          color: '#596375',
          fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
          fontSize: 11,
          formatter: (val: number) => formatCompact(val)
        },
        splitLine: {
          lineStyle: { color: '#ECE8DD', type: 'dashed' }
        }
      },
      dataZoom: needsZoom
        ? [
            {
              type: 'slider',
              height: 22,
              bottom: 10,
              borderColor: '#DDD7C7',
              fillerColor: 'rgba(0, 82, 165, 0.12)',
              handleStyle: { color: '#0052A5' },
              textStyle: { color: '#596375', fontSize: 10 }
            }
          ]
        : undefined,
      series: seriesConfig
    };
  }
}
