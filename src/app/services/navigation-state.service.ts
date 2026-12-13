import { Injectable, signal } from '@angular/core';

export type JourneyStep = 1 | 2 | 3 | 4;

@Injectable({ providedIn: 'root' })
export class NavigationStateService {
  readonly currentStep = signal<JourneyStep>(1);
  readonly activeThemeId = signal<number | null>(null);
  readonly activeThemeTitle = signal<string>('');
  readonly activeReturnQueryParams = signal<Record<string, string> | null>(null);
  readonly activeDatasetId = signal<string>('');
  readonly activeDatasetTitle = signal<string>('');

  setHome(): void {
    this.currentStep.set(1);
    this.activeThemeId.set(null);
    this.activeThemeTitle.set('');
    this.activeReturnQueryParams.set(null);
    this.activeDatasetId.set('');
    this.activeDatasetTitle.set('');
  }

  setThemeContext(
    themeId: number | null,
    themeTitle: string,
    returnQueryParams: Record<string, string> | null = null
  ): void {
    this.currentStep.set(2);
    this.activeThemeId.set(themeId);
    this.activeThemeTitle.set(themeTitle);
    this.activeReturnQueryParams.set(returnQueryParams);
    this.activeDatasetId.set('');
    this.activeDatasetTitle.set('');
  }

  setDatasetContext(tableId: string, title: string, hasData: boolean): void {
    this.activeDatasetId.set(tableId);
    this.activeDatasetTitle.set(title);
    this.currentStep.set(hasData ? 4 : 3);
  }
}
