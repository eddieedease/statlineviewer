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
    path: 'nieuws',
    loadComponent: () =>
      import('./components/news-page/news-page.component').then(
        (m) => m.NewsPageComponent
      )
  },
  {
    path: 'nieuws/:id',
    loadComponent: () =>
      import('./components/article-page/article-page.component').then(
        (m) => m.ArticlePageComponent
      )
  },
  {
    path: 'begrippen',
    loadComponent: () =>
      import('./components/definitions-page/definitions-page.component').then(
        (m) => m.DefinitionsPageComponent
      )
  },
  {
    path: 'kalender',
    loadComponent: () =>
      import('./components/calendar-page/calendar-page.component').then(
        (m) => m.CalendarPageComponent
      )
  },
  {
    path: '**',
    redirectTo: ''
  }
];
