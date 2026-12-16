import type {
  AppLanguage,
  AppTheme,
  NoteColor,
  NoteFontFamily,
  NoteFontSize,
} from '../types/note';

export interface ColorTokens {
  id: NoteColor;
  label: Record<AppLanguage, string>;
  dot: string;
  light: {
    canvas: string;
    header: string;
    border: string;
    hover: string;
  };
  dark: {
    canvas: string;
    header: string;
    border: string;
    hover: string;
  };
}

export const NOTE_COLORS: Record<NoteColor, ColorTokens> = {
  paper: {
    id: 'paper',
    label: { en: 'Warm Paper', bn: 'সাদা কাগজ', ar: 'ورق دافئ' },
    dot: '#D6D0C4',
    light: {
      canvas: '#FCFBF8',
      header: '#F5F2EC',
      border: '#E7E2D8',
      hover: '#F1EDE4',
    },
    dark: {
      canvas: '#1F1E1C',
      header: '#272522',
      border: '#34312D',
      hover: '#2B2926',
    },
  },
  butter: {
    id: 'butter',
    label: { en: 'Butter', bn: 'হলুদ', ar: 'أصفر' },
    dot: '#EBC85B',
    light: {
      canvas: '#FDF7DE',
      header: '#F7EECA',
      border: '#EADCA9',
      hover: '#F4E9BF',
    },
    dark: {
      canvas: '#2A2517',
      header: '#332D1B',
      border: '#463E24',
      hover: '#36301D',
    },
  },
  sage: {
    id: 'sage',
    label: { en: 'Sage', bn: 'সবুজ', ar: 'أخضر' },
    dot: '#84B596',
    light: {
      canvas: '#EEF5EE',
      header: '#E3EEE4',
      border: '#CCE0CE',
      hover: '#DFECE0',
    },
    dark: {
      canvas: '#1A261E',
      header: '#213026',
      border: '#2D4134',
      hover: '#233228',
    },
  },
  mist: {
    id: 'mist',
    label: { en: 'Mist', bn: 'নীল', ar: 'أزرق' },
    dot: '#7FAFD9',
    light: {
      canvas: '#EDF3FA',
      header: '#E1ECF7',
      border: '#C8DCF0',
      hover: '#DCE9F6',
    },
    dark: {
      canvas: '#19222C',
      header: '#202B38',
      border: '#2B3B4D',
      hover: '#222E3C',
    },
  },
  blush: {
    id: 'blush',
    label: { en: 'Blush', bn: 'গোলাপি', ar: 'وردي' },
    dot: '#DC8E8E',
    light: {
      canvas: '#FAF0F0',
      header: '#F4E4E4',
      border: '#E9CCCC',
      hover: '#F1DFDF',
    },
    dark: {
      canvas: '#2A1D1F',
      header: '#332326',
      border: '#473034',
      hover: '#372528',
    },
  },
  clay: {
    id: 'clay',
    label: { en: 'Clay', bn: 'মাটি', ar: 'طيني' },
    dot: '#D49B6A',
    light: {
      canvas: '#F9F1E8',
      header: '#F2E5D7',
      border: '#E5CFB8',
      hover: '#EFE1D1',
    },
    dark: {
      canvas: '#282019',
      header: '#31271F',
      border: '#443529',
      hover: '#342920',
    },
  },
};

export const NOTE_COLOR_ORDER: NoteColor[] = [
  'paper',
  'butter',
  'sage',
  'mist',
  'blush',
  'clay',
];

export function getColorSurface(color: NoteColor, theme: AppTheme) {
  return NOTE_COLORS[color][theme];
}

export interface FontFamilyOption {
  id: NoteFontFamily;
  label: Record<AppLanguage, string>;
  sample: string;
  cssFamily: string;
}

export const FONT_FAMILIES: Record<NoteFontFamily, FontFamilyOption> = {
  sans: {
    id: 'sans',
    label: { en: 'Sans', bn: 'স্যান্স', ar: 'بسيط' },
    sample: 'Aa অ',
    cssFamily:
      '"Plus Jakarta Sans", "Hind Siliguri", "IBM Plex Sans Arabic", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  serif: {
    id: 'serif',
    label: { en: 'Serif', bn: 'সেরিফ', ar: 'نسخ' },
    sample: 'Aa অ',
    cssFamily: '"Newsreader", "Noto Serif Bengali", "Noto Naskh Arabic", Georgia, serif',
  },
  mono: {
    id: 'mono',
    label: { en: 'Mono', bn: 'মনো', ar: 'أحادي' },
    sample: 'Aa অ',
    cssFamily: '"JetBrains Mono", "Hind Siliguri", "IBM Plex Sans Arabic", ui-monospace, monospace',
  },
  hand: {
    id: 'hand',
    label: { en: 'Hand', bn: 'হাতের লেখা', ar: 'خط اليد' },
    sample: 'Aa অ',
    cssFamily: '"Kalam", "Hind Siliguri", "Noto Naskh Arabic", cursive',
  },
};

export const FONT_FAMILY_ORDER: NoteFontFamily[] = ['sans', 'serif', 'mono', 'hand'];

export interface FontSizeOption {
  id: NoteFontSize;
  badge: string;
  px: number;
  lineHeight: number;
}

export const FONT_SIZES: Record<NoteFontSize, FontSizeOption> = {
  sm: { id: 'sm', badge: 'S', px: 14, lineHeight: 1.72 },
  md: { id: 'md', badge: 'M', px: 16, lineHeight: 1.72 },
  lg: { id: 'lg', badge: 'L', px: 18, lineHeight: 1.72 },
  xl: { id: 'xl', badge: 'XL', px: 21, lineHeight: 1.68 },
};

export const FONT_SIZE_ORDER: NoteFontSize[] = ['sm', 'md', 'lg', 'xl'];
