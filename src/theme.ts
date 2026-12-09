export const colors = {
  bg: '#FBF6EC',
  paper: '#FFFFFF',
  cork: '#E9D9BC',
  ink: '#1E1B16',
  inkDim: '#5E574C',
  inkFaint: '#968D7E',
  line: '#E8DECB',
  pin: '#E2483D',
  mustard: '#F5B83D',
  blue: '#2F5DDE',
  green: '#2E9A5B',
  shadow: 'rgba(30,27,22,0.12)',
};

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };

export const type = {
  hero: { fontSize: 40, fontWeight: '900' as const, color: colors.ink, letterSpacing: -0.5 },
  h1: { fontSize: 28, fontWeight: '900' as const, color: colors.ink, letterSpacing: -0.3 },
  h2: { fontSize: 19, fontWeight: '800' as const, color: colors.ink },
  body: { fontSize: 16, lineHeight: 23, color: colors.ink },
  dim: { fontSize: 15, lineHeight: 21, color: colors.inkDim },
  label: { fontSize: 12, fontWeight: '800' as const, letterSpacing: 1.1, color: colors.inkFaint, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.12,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 6,
};
