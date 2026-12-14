export interface CategoryTheme {
  bg: string;
  bgStrong: string;
  pageBg: string;
  border: string;
  borderActive: string;
  text: string;
  icon: string;
  ring: string;
  dot: string;
}

const DEFAULT_THEME: CategoryTheme = {
  bg: '#F4F8FB',
  bgStrong: '#E0F2FE',
  pageBg: '#FAF8F5',
  border: '#DCE7F0',
  borderActive: '#38BDF8',
  text: '#0C4A6E',
  icon: '#0284C7',
  ring: '#E0F2FE',
  dot: '#7DD3FC',
};

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  sweets: {
    bg: '#FFF5EE',
    bgStrong: '#FFE6D4',
    pageBg: '#FFFAF6',
    border: '#FAD4BA',
    borderActive: '#E59560',
    text: '#7C3411',
    icon: '#B85423',
    ring: '#FFE6D4',
    dot: '#F3AC7E',
  },
  vegetables: {
    bg: '#EFFBF4',
    bgStrong: '#DCF7E7',
    pageBg: '#F6FCF8',
    border: '#BEE9D0',
    borderActive: '#57B385',
    text: '#195436',
    icon: '#2B8054',
    ring: '#DCF7E7',
    dot: '#7BD0A3',
  },
  fashion: {
    bg: '#F6F3FF',
    bgStrong: '#EDE6FE',
    pageBg: '#FAF8FF',
    border: '#DDD2FC',
    borderActive: '#9B7EE8',
    text: '#472B7D',
    icon: '#6A47B0',
    ring: '#EDE6FE',
    dot: '#B59CEB',
  },
  clothes: {
    bg: '#F6F3FF',
    bgStrong: '#EDE6FE',
    pageBg: '#FAF8FF',
    border: '#DDD2FC',
    borderActive: '#9B7EE8',
    text: '#472B7D',
    icon: '#6A47B0',
    ring: '#EDE6FE',
    dot: '#B59CEB',
  },
  groceries: {
    bg: '#FEFCE8',
    bgStrong: '#FDF4C4',
    pageBg: '#FFFEFA',
    border: '#F9E596',
    borderActive: '#D4A42B',
    text: '#6B4807',
    icon: '#9D6E0B',
    ring: '#FDF4C4',
    dot: '#EDC75C',
  },
  electronics: {
    bg: '#F0F9FF',
    bgStrong: '#E0F2FE',
    pageBg: '#F7FBFE',
    border: '#BAE6FD',
    borderActive: '#4FAEE8',
    text: '#0C4A6E',
    icon: '#0284C7',
    ring: '#E0F2FE',
    dot: '#7DD3FC',
  },
  'home-kitchen': {
    bg: '#FFF2F6',
    bgStrong: '#FFE3EC',
    pageBg: '#FFF9FB',
    border: '#FBCBD9',
    borderActive: '#E37C9C',
    text: '#7F1D3F',
    icon: '#B53B64',
    ring: '#FFE3EC',
    dot: '#F19BB5',
  },
  'personal-care': {
    bg: '#F3F6FF',
    bgStrong: '#E5ECFF',
    pageBg: '#F9FAFF',
    border: '#CBD7FD',
    borderActive: '#7593E6',
    text: '#263B73',
    icon: '#4564B3',
    ring: '#E5ECFF',
    dot: '#9BB2F0',
  },
  'home-services': {
    bg: '#F0FDFA',
    bgStrong: '#D3F8F1',
    pageBg: '#F6FEFC',
    border: '#B5EDE3',
    borderActive: '#4DB5A6',
    text: '#134E4A',
    icon: '#1E7A70',
    ring: '#D3F8F1',
    dot: '#7AD3C6',
  },
};

const FALLBACK_PALETTE: CategoryTheme[] = [
  CATEGORY_THEMES.electronics,
  CATEGORY_THEMES.vegetables,
  CATEGORY_THEMES.fashion,
  CATEGORY_THEMES.sweets,
  CATEGORY_THEMES['home-kitchen'],
  CATEGORY_THEMES.groceries,
  CATEGORY_THEMES['personal-care'],
  CATEGORY_THEMES['home-services'],
];

export function getCategoryTheme(slug?: string | null): CategoryTheme {
  if (!slug || slug === 'all') return DEFAULT_THEME;
  const normalized = slug.trim().toLowerCase();
  if (CATEGORY_THEMES[normalized]) {
    return CATEGORY_THEMES[normalized];
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
}
