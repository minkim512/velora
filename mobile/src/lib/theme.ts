/** Design tokens — mirror the Semantic variables in the Figma file (Velora · 01 Foundations). */
export const color = {
  canvas: '#F5F7F8',
  surface: '#FFFFFF',
  subtle: '#EDF0F2',
  brand: '#0E7C7B',
  brandHover: '#0C6463',
  brandSubtle: '#EEF8F7',
  accent: '#FF7A59',
  accentText: '#F05A37',
  accentSubtle: '#FFF2EE',
  inverse: '#12161B',
  text: '#12161B',
  textSecondary: '#4C5663',
  textTertiary: '#98A2AE',
  onBrand: '#FFFFFF',
  textBrand: '#0C6463',
  border: '#DFE3E7',
  borderStrong: '#C6CCD3',
  success: '#1E8E4E',
  successBg: '#EAF7EF',
  warning: '#B26B00',
  warningBg: '#FFF6E5',
  danger: '#D13B3B',
  dangerBg: '#FDECEC',
  icon: '#353D47',
  iconMuted: '#98A2AE',
  star: '#F5A524',
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40 };
export const radius = { sm: 6, md: 10, lg: 14, xl: 20, full: 999 };

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const type = {
  display: { fontFamily: font.extrabold, fontSize: 40, lineHeight: 48, letterSpacing: -0.8 },
  h1: { fontFamily: font.bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.4 },
  h2: { fontFamily: font.bold, fontSize: 22, lineHeight: 30, letterSpacing: -0.2 },
  h3: { fontFamily: font.semibold, fontSize: 18, lineHeight: 26 },
  title: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  bodyL: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: font.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9 },
  numberL: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  numberM: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  button: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
} as const;

export const shadow = {
  sm: { shadowColor: '#12161B', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  md: { shadowColor: '#12161B', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
};
