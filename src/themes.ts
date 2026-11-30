import type { ThemeName } from './shared';

export type ThemeSpec = {
  id: ThemeName;
  label: string;
  swatch: string;
  vars: Record<string, string>;
};

export const THEMES: Record<ThemeName, ThemeSpec> = {
  coral: {
    id: 'coral',
    label: 'Obsidian Coral',
    swatch: '#ff5866',
    vars: {
      '--coral': '#ff5866',
      '--coral-bright': '#ff7c87',
      '--coral-soft': 'rgba(255, 88, 102, 0.14)',
      '--coral-hairline': 'rgba(255, 88, 102, 0.34)',
      '--glow': '#ff5866',
      '--ice': '#b6d8ea',
      '--acid': '#9ad8cc',
    },
  },
  violet: {
    id: 'violet',
    label: 'Twitch Violet',
    swatch: '#a970ff',
    vars: {
      '--coral': '#a970ff',
      '--coral-bright': '#c8a3ff',
      '--coral-soft': 'rgba(169, 112, 255, 0.16)',
      '--coral-hairline': 'rgba(169, 112, 255, 0.40)',
      '--glow': '#a970ff',
      '--ice': '#88e2ff',
      '--acid': '#9cf6d4',
    },
  },
  ice: {
    id: 'ice',
    label: 'Cryo Matrix',
    swatch: '#5cd6ff',
    vars: {
      '--coral': '#5cd6ff',
      '--coral-bright': '#98e6ff',
      '--coral-soft': 'rgba(92, 214, 255, 0.15)',
      '--coral-hairline': 'rgba(92, 214, 255, 0.38)',
      '--glow': '#5cd6ff',
      '--ice': '#eef8ff',
      '--acid': '#9ad8cc',
    },
  },
  amber: {
    id: 'amber',
    label: 'Terminal Amber',
    swatch: '#ffb03a',
    vars: {
      '--coral': '#ffb03a',
      '--coral-bright': '#ffd07b',
      '--coral-soft': 'rgba(255, 176, 58, 0.16)',
      '--coral-hairline': 'rgba(255, 176, 58, 0.38)',
      '--glow': '#ffb03a',
      '--ice': '#a8e8c8',
      '--acid': '#ffe28a',
    },
  },
};

export const THEME_LIST: ThemeSpec[] = [THEMES.coral, THEMES.violet, THEMES.ice, THEMES.amber];

export function applyThemeVars(target: Element | null | undefined, theme: ThemeName = 'coral') {
  const style = target && 'style' in target ? (target as HTMLElement).style : undefined;
  if (!style) return;
  const spec = THEMES[theme] || THEMES.coral;
  for (const [key, value] of Object.entries(spec.vars)) style.setProperty(key, value);
}
