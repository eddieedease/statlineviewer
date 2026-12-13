import { Component, input } from '@angular/core';

export type IconName =
  | 'briefcase'
  | 'factory'
  | 'users'
  | 'home'
  | 'compass'
  | 'bolt'
  | 'trending'
  | 'heart'
  | 'wallet'
  | 'globe'
  | 'sprout'
  | 'leaf'
  | 'graduation'
  | 'landmark'
  | 'tag'
  | 'scale'
  | 'train'
  | 'palette'
  | 'cpu'
  | 'map'
  | 'chart'
  | 'calendar'
  | 'clock'
  | 'repeat'
  | 'sparkles'
  | 'search'
  | 'sliders'
  | 'chevronDown'
  | 'arrowRight'
  | 'download'
  | 'image'
  | 'table'
  | 'share'
  | 'check'
  | 'info'
  | 'external';

export function resolveTopicIcon(text: string): IconName {
  const t = (text || '').toLowerCase();
  if (t.includes('arbeid') || t.includes('werk') || t.includes('baan') || t.includes('banen') || t.includes('labour') || t.includes('employ')) return 'briefcase';
  if (t.includes('bedrijv') || t.includes('industrie') || t.includes('handel') || t.includes('omzet') || t.includes('enterprise') || t.includes('trade')) return 'factory';
  if (t.includes('bevolking') || t.includes('inwoner') || t.includes('geboort') || t.includes('migrat') || t.includes('huishoud') || t.includes('population')) return 'users';
  if (t.includes('bouwen') || t.includes('wonen') || t.includes('woning') || t.includes('huis') || t.includes('huizen') || t.includes('huur') || t.includes('construction') || t.includes('housing') || t.includes('home')) return 'home';
  if (t.includes('caribisch') || t.includes('caribbean') || t.includes('bonaire')) return 'compass';
  if (t.includes('energie') || t.includes('stroom') || t.includes('elektric') || t.includes('gas') || t.includes('zonne') || t.includes('energy')) return 'bolt';
  if (t.includes('financi') || t.includes('macro') || t.includes('economie') || t.includes('bbp') || t.includes('beurs') || t.includes('gdp')) return 'trending';
  if (t.includes('gezondheid') || t.includes('zorg') || t.includes('zieken') || t.includes('welzijn') || t.includes('health')) return 'heart';
  if (t.includes('inkomen') || t.includes('besteding') || t.includes('vermogen') || t.includes('loon') || t.includes('income')) return 'wallet';
  if (t.includes('internation') || t.includes('europ') || t.includes('export') || t.includes('import')) return 'globe';
  if (t.includes('landbouw') || t.includes('veeteelt') || t.includes('oogst') || t.includes('agriculture')) return 'sprout';
  if (t.includes('natuur') || t.includes('milieu') || t.includes('klimaat') || t.includes('uitstoot') || t.includes('co2') || t.includes('nature') || t.includes('environment')) return 'leaf';
  if (t.includes('onderwijs') || t.includes('school') || t.includes('student') || t.includes('diploma') || t.includes('education')) return 'graduation';
  if (t.includes('overheid') || t.includes('politiek') || t.includes('gemeent') || t.includes('belasting') || t.includes('government')) return 'landmark';
  if (t.includes('prijz') || t.includes('inflatie') || t.includes('cpi') || t.includes('price')) return 'tag';
  if (t.includes('veiligheid') || t.includes('recht') || t.includes('criminal') || t.includes('politie') || t.includes('security') || t.includes('justice')) return 'scale';
  if (t.includes('verkeer') || t.includes('vervoer') || t.includes('auto') || t.includes('spoor') || t.includes('luchtvaart') || t.includes('traffic') || t.includes('transport')) return 'train';
  if (t.includes('vrije tijd') || t.includes('cultuur') || t.includes('sport') || t.includes('toerism') || t.includes('leisure') || t.includes('culture')) return 'palette';
  if (t.includes('digital') || t.includes('ict') || t.includes('internet') || t.includes('innovat') || t.includes('onderzoek')) return 'cpu';
  if (t.includes('regio') || t.includes('wijk') || t.includes('buurt') || t.includes('provincie') || t.includes('region')) return 'map';
  return 'chart';
}

export function resolveTopicTone(icon: IconName): 'cobalt' | 'polder' | 'ochre' {
  switch (icon) {
    case 'leaf':
    case 'sprout':
    case 'heart':
    case 'train':
    case 'compass':
    case 'map':
      return 'polder';
    case 'bolt':
    case 'tag':
    case 'home':
    case 'palette':
    case 'wallet':
      return 'ochre';
    default:
      return 'cobalt';
  }
}

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      [attr.class]="svgClass()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('briefcase') {
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 12h18" />
        }
        @case ('factory') {
          <path d="M3 20h18V9l-5 4V9l-5 4V4H3v16Z" />
          <path d="M7 16h.01M11 16h.01M15 16h.01" />
        }
        @case ('users') {
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        }
        @case ('home') {
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M10 20v-6h4v6" />
        }
        @case ('compass') {
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        }
        @case ('bolt') {
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        }
        @case ('trending') {
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        }
        @case ('heart') {
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        }
        @case ('wallet') {
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        }
        @case ('globe') {
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8" />
          <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" />
        }
        @case ('sprout') {
          <path d="M7 20h10" />
          <path d="M12 20v-9" />
          <path d="M12 11c0-4 3-7 7-7 0 4-3 7-7 7Z" />
          <path d="M12 13c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6Z" />
        }
        @case ('leaf') {
          <path d="M11 20A7 7 0 0 1 4 13C4 7 11 3 20 3c0 9-4 17-9 17Z" />
          <path d="M4 20c2-3 5-6 9-9" />
        }
        @case ('graduation') {
          <path d="m22 10-10-5L2 10l10 5 10-5Z" />
          <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
        }
        @case ('landmark') {
          <line x1="3" y1="21" x2="21" y2="21" />
          <line x1="5" y1="18" x2="5" y2="10" />
          <line x1="9" y1="18" x2="9" y2="10" />
          <line x1="15" y1="18" x2="15" y2="10" />
          <line x1="19" y1="18" x2="19" y2="10" />
          <polygon points="12 3 21 8 3 8 12 3" />
        }
        @case ('tag') {
          <path d="M12 2H2v10l9.3 9.3a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8L12 2Z" />
          <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
        }
        @case ('scale') {
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="m5 7-3 7h6l-3-7Z" />
          <path d="m19 7-3 7h6l-3-7Z" />
          <path d="M8 21h8" />
        }
        @case ('train') {
          <rect x="5" y="3" width="14" height="14" rx="3" />
          <path d="M5 11h14" />
          <path d="m8 21 2-4M16 21l-2-4" />
          <circle cx="9" cy="14" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="14" r="1" fill="currentColor" stroke="none" />
        }
        @case ('palette') {
          <circle cx="13.5" cy="6.5" r=".8" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".8" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".8" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".8" fill="currentColor" />
          <path d="M12 2a10 10 0 1 0 0 20 2 2 0 0 0 2-2v-.5a1.5 1.5 0 0 1 1.5-1.5H17a5 5 0 0 0 5-5 10 10 0 0 0-10-11Z" />
        }
        @case ('cpu') {
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9.5" y="9.5" width="5" height="5" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        }
        @case ('map') {
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
          <line x1="9" y1="3" x2="9" y2="18" />
          <line x1="15" y1="6" x2="15" y2="21" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <line x1="16" y1="3" x2="16" y2="7" />
          <line x1="8" y1="3" x2="8" y2="7" />
          <line x1="3" y1="10" x2="21" y2="10" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        }
        @case ('repeat') {
          <polyline points="17 2 21 6 17 10" />
          <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
          <polyline points="7 22 3 18 7 14" />
          <path d="M21 13v1a4 4 0 0 1-4 4H3" />
        }
        @case ('sparkles') {
          <path d="m12 3-1.8 5.2L5 10l5.2 1.8L12 17l1.8-5.2L19 10l-5.2-1.8L12 3Z" />
          <path d="M5 18l.8 2.2L8 21l-2.2.8L5 24" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        }
        @case ('sliders') {
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
          <circle cx="9" cy="6" r="2" fill="white" />
          <circle cx="15" cy="12" r="2" fill="white" />
          <circle cx="11" cy="18" r="2" fill="white" />
        }
        @case ('chevronDown') {
          <polyline points="6 9 12 15 18 9" />
        }
        @case ('arrowRight') {
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="13 6 19 12 13 18" />
        }
        @case ('download') {
          <path d="M12 3v12" />
          <polyline points="7 10 12 15 17 10" />
          <path d="M4 20h16" />
        }
        @case ('image') {
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <polyline points="21 16 16 11 5 20" />
        }
        @case ('table') {
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <line x1="9" y1="4" x2="9" y2="20" />
        }
        @case ('share') {
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.6" y1="13.5" x2="15.4" y2="17.5" />
          <line x1="15.4" y1="6.5" x2="8.6" y2="10.5" />
        }
        @case ('check') {
          <polyline points="20 6 9 17 4 12" />
        }
        @case ('info') {
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        }
        @case ('external') {
          <path d="M14 4h6v6" />
          <path d="M10 14 20 4" />
          <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
        }
        @default {
          <line x1="4" y1="20" x2="20" y2="20" />
          <rect x="6" y="12" width="3" height="8" rx="1" />
          <rect x="10.5" y="7" width="3" height="13" rx="1" />
          <rect x="15" y="4" width="3" height="16" rx="1" />
        }
      }
    </svg>
  `
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly svgClass = input<string>('w-5 h-5');
}
