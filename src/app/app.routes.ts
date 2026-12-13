import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/theme-browser/theme-browser.component').then(
        (m) => m.ThemeBrowserComponent
      )
  },
  {
    path: 'theme/:themeId',
    loadComponent: () =>
      import('./components/dataset-list/dataset-list.component').then(
        (m) => m.DatasetListComponent
      )
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./components/dataset-list/dataset-list.component').then(
        (m) => m.DatasetListComponent
      )
  },
  {
    path: 'dataset/:tableId',
    loadComponent: () =>
      import('./components/query-studio/query-studio.component').then(
        (m) => m.QueryStudioComponent
      )
  },
  {
    path: '**',
    redirectTo: ''
  }
];
