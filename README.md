# StatLineViewer

A clear, guided web application for exploring **CBS (Centraal Bureau voor de Statistiek)** public Open Data from [StatLine](https://opendata.cbs.nl/#/CBS/nl/) without needing statistical jargon or raw OData queries.

## Features
- **Search by kind**: choose above the search bar between data and themes, news, definitions and the release calendar.
- **News inside the viewer**: CBS articles with redrawn charts, and a timeline (news from 2020, background articles from 1998) showing when a subject was in the news.
- **Guided 4-step workflow**: Browse CBS *thema's* (and nested sub-themes) → pick a dataset → configure indicators & dimensions with plain-language controls → explore interactive charts and tables.
- **Bilingual (NL / EN)**: Defaults to Dutch (`nl`) with instant switching to English (`en`), loading the matching CBS catalog.
- **Smart defaults & auto-charting**: Every dataset automatically selects sensible indicators, recent yearly periods, and total breakdowns so a meaningful chart appears immediately.
- **Interactive visualizations (Apache ECharts)**: Switch seamlessly between Line, Bar, Area, Stacked Bar, and Donut views, with zoom sliders on long time series, KPI highlights, and a searchable/sortable data table.
- **One-click exports & shareable links**:
  - **PNG** (2x high-resolution with title & CBS source attribution)
  - **SVG** (vector graphic)
  - **CSV** (UTF-8 BOM, locale-aware delimiter for Dutch & English Excel)
  - **Excel (`.xlsx`)** (formatted workbook with Data + Metadata/Source sheets)
  - **Shareable URL** capturing the exact dataset, filters, axes, and chart type
- **100% client-side**: Queries the public `opendata.cbs.nl` OData API directly from the browser (no backend required).

## Getting Started

Requires **Node.js 22 LTS** (see `.nvmrc`):

```bash
nvm use
npm install
npm start
```

Then open [http://localhost:4200](http://localhost:4200).
