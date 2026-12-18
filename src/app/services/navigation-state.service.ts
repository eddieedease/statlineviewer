import { Injectable, signal } from '@angular/core';
import { SearchKind } from '../models/cbs.models';

export type JourneyStep = 1 | 2 | 3 | 4;

@Injectable({ providedIn: 'root' })
export class NavigationStateService {
  /** The 4-step rail in the header only applies to the 'data' section. */
  readonly section = signal<SearchKind>('data');
  readonly currentStep = signal<JourneyStep>(1);
  readonly activeThemeId = signal<number | null>(null);
  readonly activeThemeTitle = signal<string>('');
  readonly activeReturnQueryParams = signal<Record<string, string> | null>(null);
  readonly activeDatasetId = signal<string>('');
  readonly activeDatasetTitle = signal<string>('');

  setSection(section: SearchKind): void {
    this.setHome();
    this.section.set(section);
  }

  setHome(): void {
    this.section.set('data');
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
    this.section.set('data');
    this.currentStep.set(2);
    this.activeThemeId.set(themeId);
    this.activeThemeTitle.set(themeTitle);
    this.activeReturnQueryParams.set(returnQueryParams);
    this.activeDatasetId.set('');
    this.activeDatasetTitle.set('');
  }

  setDatasetContext(tableId: string, title: string, hasData: boolean): void {
    this.section.set('data');
    this.activeDatasetId.set(tableId);
    this.activeDatasetTitle.set(title);
    this.currentStep.set(hasData ? 4 : 3);
  }
}
