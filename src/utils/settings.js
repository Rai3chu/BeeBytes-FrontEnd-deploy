const STORAGE_KEY = 'bb_settings';

export const THEMES = [
  { value: 'dark', label: 'Tema escuro' },
  { value: 'light', label: 'Tema claro' },
];

export const FONT_SIZES = [
  { value: 'small', label: 'Pequena', percent: 87.5 },
  { value: 'medium', label: 'Normal', percent: 100 },
  { value: 'large', label: 'Grande', percent: 112.5 },
  { value: 'xlarge', label: 'Extra grande', percent: 125 },
];

export const DEFAULT_SETTINGS = { theme: 'dark', fontSize: 'medium' };

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    const theme = THEMES.some((t) => t.value === saved.theme)
      ? saved.theme
      : DEFAULT_SETTINGS.theme;
    const fontSize = FONT_SIZES.some((f) => f.value === saved.fontSize)
      ? saved.fontSize
      : DEFAULT_SETTINGS.fontSize;
    return { theme, fontSize };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage indisponível: a configuração vale só até recarregar
  }
}

export function applySettings(settings) {
  const root = document.documentElement;
  root.setAttribute('data-theme', settings.theme);

  const size = FONT_SIZES.find((f) => f.value === settings.fontSize) || FONT_SIZES[1];
  root.style.fontSize = `${size.percent}%`;
}
