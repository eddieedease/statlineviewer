import {
  CbsDimensionItem,
  CbsDimensionMeta,
  DatasetMetadata,
  MapRegionLevel
} from '../models/cbs.models';
import {
  NL_REGION_COORDS_BY_CODE,
  NL_REGION_COORDS_BY_NAME
} from '../data/nl-region-coords.data';

export interface AvailableRegionLevel {
  level: Exclude<MapRegionLevel, 'custom'>;
  prefix: 'PV' | 'CR' | 'GM' | 'LD';
  items: CbsDimensionItem[];
}

export function cleanRegionTitle(title: string): string {
  return (title || '')
    .replace(/\s*\((PV|LD|CR|GM|gemeente|provincie|landsdeel|COROP-gebied)\)\s*$/i, '')
    .trim();
}

export function getRegionLevelFromCode(rawKey: string): Exclude<MapRegionLevel, 'custom'> | null {
  const code = rawKey.trim().toUpperCase();
  if (/^PV\d{2}$/.test(code)) return 'provinces';
  if (/^CR\d{2}$/.test(code)) return 'corop';
  if (/^GM\d{4}$/.test(code)) return 'municipalities';
  if (/^LD\d{2}$/.test(code)) return 'landsdelen';
  return null;
}

export function resolveNlRegionCoords(
  rawKey: string,
  title?: string
): [number, number] | null {
  const code = (rawKey || '').trim().toUpperCase();
  if (code && NL_REGION_COORDS_BY_CODE[code]) {
    return NL_REGION_COORDS_BY_CODE[code];
  }

  if (title) {
    const cleaned = cleanRegionTitle(title).toLowerCase();
    if (NL_REGION_COORDS_BY_NAME[cleaned]) {
      return NL_REGION_COORDS_BY_NAME[cleaned];
    }
    const rawLower = title.trim().toLowerCase();
    if (NL_REGION_COORDS_BY_NAME[rawLower]) {
      return NL_REGION_COORDS_BY_NAME[rawLower];
    }
  }

  return null;
}

export function isNationalTotalCode(rawKey: string, title?: string): boolean {
  const code = (rawKey || '').trim().toUpperCase();
  const t = (title || '').trim().toLowerCase();
  return code === 'NL01' || code === 'NL00' || t === 'nederland' || t === 'the netherlands';
}

/**
 * Returns all Dutch regional breakdowns available inside a CBS dimension,
 * ordered by best visual clarity for a dot map (provinces -> COROP -> municipalities -> landsdelen).
 */
export function detectAvailableRegionLevels(dim: CbsDimensionMeta): AvailableRegionLevel[] {
  const buckets: Record<Exclude<MapRegionLevel, 'custom'>, CbsDimensionItem[]> = {
    provinces: [],
    corop: [],
    municipalities: [],
    landsdelen: []
  };

  for (const item of dim.items) {
    const level = getRegionLevelFromCode(item.Key);
    if (!level) continue;
    // Only include items we can actually plot on the Netherlands map
    if (resolveNlRegionCoords(item.Key, item.Title)) {
      buckets[level].push(item);
    }
  }

  const ordered: AvailableRegionLevel[] = [];
  if (buckets.provinces.length >= 2) {
    ordered.push({ level: 'provinces', prefix: 'PV', items: buckets.provinces });
  }
  if (buckets.corop.length >= 2) {
    ordered.push({ level: 'corop', prefix: 'CR', items: buckets.corop });
  }
  if (buckets.municipalities.length >= 2) {
    ordered.push({ level: 'municipalities', prefix: 'GM', items: buckets.municipalities });
  }
  if (buckets.landsdelen.length >= 2) {
    ordered.push({ level: 'landsdelen', prefix: 'LD', items: buckets.landsdelen });
  }

  return ordered;
}

/**
 * Finds the best CBS dimension in a dataset that maps to Dutch sub-national regions.
 * Returns null for national-only tables or international country-level tables.
 */
export function findMappableGeoDimension(meta: DatasetMetadata): CbsDimensionMeta | null {
  // Prefer dimensions explicitly marked isGeo by CBS
  const sortedDims = [...meta.dimensions].sort((a, b) => Number(b.isGeo) - Number(a.isGeo));

  for (const dim of sortedDims) {
    if (dim.isTime) continue;

    // 1. Standard CBS region codes (PV, CR, GM, LD)
    const levels = detectAvailableRegionLevels(dim);
    if (levels.length > 0) {
      return dim;
    }

    // 2. Fallback: dimension marked isGeo whose titles match at least 2 Dutch provinces/regions by name
    if (dim.isGeo) {
      let matchedSubNational = 0;
      for (const item of dim.items) {
        if (isNationalTotalCode(item.Key, item.Title)) continue;
        if (resolveNlRegionCoords(item.Key, item.Title)) {
          matchedSubNational++;
          if (matchedSubNational >= 2) return dim;
        }
      }
    }
  }

  return null;
}

/**
 * Infers which regional level a set of selected keys represents.
 */
export function inferSelectedRegionLevel(
  selectedKeys: string[],
  availableLevels: AvailableRegionLevel[]
): MapRegionLevel {
  if (selectedKeys.length === 0) return 'custom';
  const nonNational = selectedKeys.filter((k) => !isNationalTotalCode(k));
  if (nonNational.length === 0) return 'custom';

  const counts = new Map<Exclude<MapRegionLevel, 'custom'>, number>();
  for (const key of nonNational) {
    const lvl = getRegionLevelFromCode(key);
    if (lvl) {
      counts.set(lvl, (counts.get(lvl) ?? 0) + 1);
    }
  }

  if (counts.size === 1) {
    const [lvl, count] = Array.from(counts.entries())[0];
    const match = availableLevels.find((a) => a.level === lvl);
    if (match && count >= Math.min(2, match.items.length)) {
      return lvl;
    }
  }

  return 'custom';
}
