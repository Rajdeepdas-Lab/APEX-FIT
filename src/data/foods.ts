import rawFoods from './westBengalFoods.json';
import { FoodItem, FoodNameDisplayMode } from '../types';

export const WEST_BENGAL_FOODS: FoodItem[] = rawFoods as FoodItem[];

export const FOOD_FILTER_CHIPS = [
  'All',
  'Staples',
  'Dal',
  'Fish',
  'Meat and eggs',
  'Vegetables',
  'Snacks',
  'Sweets',
  'Drinks',
] as const;

export type FoodFilterChip = (typeof FOOD_FILTER_CHIPS)[number];

export function matchesFoodChip(food: FoodItem, chip: FoodFilterChip): boolean {
  if (chip === 'All') return true;
  const cat = food.category.toLowerCase();
  switch (chip) {
    case 'Staples':
      return cat === 'staples' || cat === 'breakfast';
    case 'Dal':
      return cat === 'dal & legumes';
    case 'Fish':
      return cat === 'fish & seafood';
    case 'Meat and eggs':
      return cat === 'meat & eggs';
    case 'Vegetables':
      return cat === 'vegetables';
    case 'Snacks':
      return cat === 'snacks & street food';
    case 'Sweets':
      return cat === 'sweets & desserts' || cat === 'breakfast & sweets';
    case 'Drinks':
      return cat === 'drinks';
    default:
      return true;
  }
}

const FOOD_CACHE_KEY = 'apexfit_wb_foods_v2';

export function cacheFoodDatabaseOffline(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FOOD_CACHE_KEY, JSON.stringify(WEST_BENGAL_FOODS));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getOfflineCachedFoods(): FoodItem[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const cached = window.localStorage.getItem(FOOD_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as FoodItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
  } catch {
    // Fallback to bundled dataset
  }
  return WEST_BENGAL_FOODS;
}

export function getFoodDisplayLines(
  bengaliName: string | undefined,
  englishName: string,
  mode: FoodNameDisplayMode = 'both'
): { primary: string; secondary: string | null } {
  const bn = (bengaliName || '').trim();
  const en = (englishName || '').trim();
  if (mode === 'bn') {
    return { primary: bn || en, secondary: null };
  }
  if (mode === 'en') {
    return { primary: en || bn, secondary: null };
  }
  // 'both' (default): Bengali on line 1, English below
  if (bn && en && bn !== en) {
    return { primary: bn, secondary: en };
  }
  return { primary: bn || en, secondary: null };
}

function normalizeText(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/[()\-_,./]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ALIAS_MAP: Record<string, string> = {
  'steamed rice': 'wb-001',
  'white rice': 'wb-001',
  'plain rice': 'wb-001',
  rice: 'wb-001',
  bhat: 'wb-001',
  roti: 'wb-005',
  chapati: 'wb-005',
  phulka: 'wb-005',
  paratha: 'wb-007',
  'puffed rice': 'wb-008',
  'flattened rice': 'wb-009',
  poha: 'wb-009',
  'masoor dal': 'wb-011',
  'red lentil': 'wb-011',
  dal: 'wb-011',
  'rohu fish curry': 'wb-019',
  'rui fish': 'wb-019',
  'katla fish curry': 'wb-020',
  hilsa: 'wb-021',
  ilish: 'wb-021',
  'boiled egg': 'wb-028',
  egg: 'wb-028',
  'chicken curry': 'wb-030',
  'mutton curry': 'wb-032',
  'eggplant fry': 'wb-046',
  'potato fry': 'wb-047',
  samosa: 'wb-060',
  kachori: 'wb-061',
  biryani: 'wb-064',
  rasgulla: 'wb-078',
  'gulab jamun': 'wb-083',
  tea: 'wb-092',
  chai: 'wb-092',
  'milk tea': 'wb-092',
  'coconut water': 'wb-095',
  'egg toast': 'wb-099',
  'french toast': 'wb-099',
};

export function matchesFoodSearch(food: FoodItem, queryText: string): boolean {
  const q = normalizeText(queryText);
  if (!q) return true;
  const hayEn = normalizeText(food.englishName);
  const hayBn = normalizeText(food.bengaliName);
  const hayCat = normalizeText(food.category);
  const hayNote = normalizeText(food.servingNote);
  if (hayEn.includes(q) || hayBn.includes(q) || hayCat.includes(q) || hayNote.includes(q)) {
    return true;
  }
  const aliasId = ALIAS_MAP[q];
  if (aliasId && food.id === aliasId) {
    return true;
  }
  return false;
}

export function findWestBengalFoodMatch(query: string): FoodItem | null {
  const norm = normalizeText(query);
  if (!norm) return null;

  if (ALIAS_MAP[norm]) {
    const exactAlias = WEST_BENGAL_FOODS.find((f) => f.id === ALIAS_MAP[norm]);
    if (exactAlias) return exactAlias;
  }

  for (const food of WEST_BENGAL_FOODS) {
    const en = normalizeText(food.englishName);
    const bn = normalizeText(food.bengaliName);
    if (en === norm || bn === norm) return food;
  }

  for (const food of WEST_BENGAL_FOODS) {
    const en = normalizeText(food.englishName);
    const bn = normalizeText(food.bengaliName);
    if (en.includes(norm) || norm.includes(en) || (bn && (bn.includes(norm) || norm.includes(bn)))) {
      return food;
    }
  }

  const tokens = norm.split(' ').filter((t) => t.length >= 3);
  if (tokens.length > 0) {
    let best: { item: FoodItem; score: number } | null = null;
    for (const food of WEST_BENGAL_FOODS) {
      const enTokens = normalizeText(food.englishName).split(' ');
      const overlap = tokens.filter((t) => enTokens.some((et) => et === t || et.startsWith(t))).length;
      const score = overlap / Math.max(tokens.length, enTokens.length);
      if (score >= 0.5 && (!best || score > best.score)) {
        best = { item: food, score };
      }
    }
    if (best) return best.item;
  }

  return null;
}
