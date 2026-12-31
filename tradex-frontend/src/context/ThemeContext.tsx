import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeId = 'indigo' | 'emerald' | 'sunset' | 'midnight' | 'obsidian';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  subtitle: string;
  mode: 'light' | 'dark';
  swatches: [string, string, string];
  chartPrimary: string;
  chartSecondary: string;
  chartGrid: string;
  chartText: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'indigo',
    name: 'Royal Indigo',
    subtitle: 'Classic Fintech',
    mode: 'light',
    swatches: ['#eef2ff', '#4f46e5', '#7c3aed'],
    chartPrimary: '#4f46e5',
    chartSecondary: '#94a3b8',
    chartGrid: '#e2e8f0',
    chartText: '#475569',
    tooltipBg: '#ffffff',
    tooltipBorder: '#e2e8f0',
    tooltipText: '#0f172a',
  },
  {
    id: 'emerald',
    name: 'Emerald Bull',
    subtitle: 'Wealth & Growth',
    mode: 'light',
    swatches: ['#ecfdf5', '#059669', '#0d9488'],
    chartPrimary: '#059669',
    chartSecondary: '#94a3b8',
    chartGrid: '#d1fae5',
    chartText: '#334155',
    tooltipBg: '#ffffff',
    tooltipBorder: '#a7f3d0',
    tooltipText: '#0f172a',
  },
  {
    id: 'sunset',
    name: 'Sunset Copper',
    subtitle: 'Warm Editorial',
    mode: 'light',
    swatches: ['#fff7ed', '#ea580c', '#d97706'],
    chartPrimary: '#ea580c',
    chartSecondary: '#a8a29e',
    chartGrid: '#fed7aa',
    chartText: '#57534e',
    tooltipBg: '#ffffff',
    tooltipBorder: '#fed7aa',
    tooltipText: '#1c1917',
  },
  {
    id: 'midnight',
    name: 'Midnight Pro',
    subtitle: 'Dark Terminal',
    mode: 'dark',
    swatches: ['#060b18', '#6366f1', '#38bdf8'],
    chartPrimary: '#818cf8',
    chartSecondary: '#475569',
    chartGrid: '#1e293b',
    chartText: '#94a3b8',
    tooltipBg: '#0f172a',
    tooltipBorder: '#334155',
    tooltipText: '#f8fafc',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold',
    subtitle: 'Private Wealth',
    mode: 'dark',
    swatches: ['#09090b', '#f59e0b', '#fbbf24'],
    chartPrimary: '#fbbf24',
    chartSecondary: '#52525b',
    chartGrid: '#27272a',
    chartText: '#a1a1aa',
    tooltipBg: '#141418',
    tooltipBorder: '#3f3f46',
    tooltipText: '#fafafa',
  },
];

const STORAGE_KEY = 'tradex_theme';

function getInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (saved && THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'indigo';
}

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeConfig;
  themes: ThemeConfig[];
  isDark: boolean;
  setTheme: (id: ThemeId) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>(getInitialTheme);

  const theme = useMemo(
    () => THEMES.find((t) => t.id === themeId) ?? THEMES[0],
    [themeId]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.id);
    root.classList.toggle('dark', theme.mode === 'dark');
    root.style.colorScheme = theme.mode;
    try {
      localStorage.setItem(STORAGE_KEY, theme.id);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const setTheme = (id: ThemeId) => {
    if (THEMES.some((t) => t.id === id)) {
      setThemeId(id);
    }
  };

  const cycleTheme = () => {
    const idx = THEMES.findIndex((t) => t.id === themeId);
    const next = THEMES[(idx + 1) % THEMES.length];
    setThemeId(next.id);
  };

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme,
        themes: THEMES,
        isDark: theme.mode === 'dark',
        setTheme,
        cycleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
