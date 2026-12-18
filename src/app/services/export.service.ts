import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { AppLanguage, CbsTableInfo } from '../models/cbs.models';

export interface ExportTablePayload {
  filenameBase: string;
  headers: string[];
  rows: (string | number | null)[][];
  tableInfo: CbsTableInfo;
  locale: AppLanguage;
}

export interface ExportSheet {
  name: string;
  headers: string[];
  rows: (string | number | null)[][];
}

@Injectable({ providedIn: 'root' })
export class ExportService {
  exportCsv(payload: ExportTablePayload): void {
    const sourceLabel = payload.locale === 'nl' ? 'Bron' : 'Source';
    this.exportSheetCsv(
      payload.filenameBase,
      payload,
      `${sourceLabel}: CBS Open Data (${payload.tableInfo.Identifier}) — ${payload.tableInfo.Title}`,
      payload.locale
    );
  }

  exportSheetCsv(
    filenameBase: string,
    sheet: Pick<ExportSheet, 'headers' | 'rows'>,
    sourceLine: string,
    locale: AppLanguage
  ): void {
    // Use semicolon for NL Excel compatibility, comma for EN
    const delimiter = locale === 'nl' ? ';' : ',';

    const escapeCell = (val: string | number | null | undefined): string => {
      if (val === null || val === undefined) return '';
      let str =
        typeof val === 'number' && locale === 'nl'
          ? String(val).replace('.', ',')
          : String(val);
      if (str.includes('"') || str.includes(delimiter) || str.includes('\n') || str.includes('\r')) {
        str = `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      sheet.headers.map(escapeCell).join(delimiter),
      ...sheet.rows.map((r) => r.map(escapeCell).join(delimiter)),
      '',
      escapeCell(sourceLine)
    ];

    // UTF-8 BOM so Excel opens Dutch diacritics cleanly
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(blob, `${this.sanitizeFilename(filenameBase)}.csv`);
  }

  /** Workbook with one sheet per table, plus a sheet naming the source. */
  exportSheetsExcel(filenameBase: string, sheets: ExportSheet[], info: [string, string][], locale: AppLanguage): void {
    const wb = XLSX.utils.book_new();
    sheets.forEach((sheet, i) => {
      const ws = this.buildSheet(sheet.headers, sheet.rows);
      // Excel limits sheet names to 31 characters, without : \\ / ? * [ ], and they must be unique
      const name = sheet.name.replace(/[:\\/?*[\]]/g, ' ').trim();
      const prefix = sheets.length > 1 ? `${i + 1} ` : '';
      XLSX.utils.book_append_sheet(wb, ws, `${prefix}${name}`.slice(0, 31).trim() || `Data ${i + 1}`);
    });
    const meta = XLSX.utils.aoa_to_sheet(info);
    meta['!cols'] = [{ wch: 22 }, { wch: 72 }];
    XLSX.utils.book_append_sheet(wb, meta, locale === 'nl' ? 'Broninfo' : 'Metadata');
    XLSX.writeFile(wb, `${this.sanitizeFilename(filenameBase)}.xlsx`);
  }

  private buildSheet(headers: string[], rows: (string | number | null)[][]): XLSX.WorkSheet {
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Set comfortable column widths
    sheet['!cols'] = headers.map((h, colIdx) => {
      let maxLen = h.length;
      for (const row of rows.slice(0, 60)) {
        maxLen = Math.max(maxLen, String(row[colIdx] ?? '').length);
      }
      return { wch: Math.min(Math.max(maxLen + 3, 12), 46) };
    });
    return sheet;
  }

  exportExcel(payload: ExportTablePayload): void {
    const wb = XLSX.utils.book_new();

    const dataSheet = this.buildSheet(payload.headers, payload.rows);
    XLSX.utils.book_append_sheet(wb, dataSheet, 'Data');

    const isNl = payload.locale === 'nl';
    const metaRows = [
      [isNl ? 'Veld' : 'Field', isNl ? 'Waarde' : 'Value'],
      [isNl ? 'Titel' : 'Title', payload.tableInfo.Title],
      ['CBS Identifier', payload.tableInfo.Identifier],
      [isNl ? 'Periode' : 'Period', payload.tableInfo.Period || '—'],
      [isNl ? 'Frequentie' : 'Frequency', payload.tableInfo.Frequency || '—'],
      [isNl ? 'Laatst gewijzigd' : 'Last modified', payload.tableInfo.Modified || '—'],
      [isNl ? 'Bron' : 'Source', 'Centraal Bureau voor de Statistiek (CBS Open Data)'],
      ['StatLine URL', `https://opendata.cbs.nl/#/CBS/${payload.tableInfo.Language || 'nl'}/dataset/${payload.tableInfo.Identifier}/table`],
      [isNl ? 'Geëxporteerd met' : 'Exported with', 'StatLineViewer']
    ];
    const metaSheet = XLSX.utils.aoa_to_sheet(metaRows);
    metaSheet['!cols'] = [{ wch: 22 }, { wch: 72 }];
    XLSX.utils.book_append_sheet(wb, metaSheet, isNl ? 'Broninfo' : 'Metadata');

    XLSX.writeFile(wb, `${this.sanitizeFilename(payload.filenameBase)}.xlsx`);
  }

  downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  downloadSvgString(svgMarkup: string, filenameBase: string): void {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    this.triggerDownload(blob, `${this.sanitizeFilename(filenameBase)}.svg`);
  }

  sanitizeFilename(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^a-z0-9\-_]+/gi, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 64) || 'statline-export'
    );
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
