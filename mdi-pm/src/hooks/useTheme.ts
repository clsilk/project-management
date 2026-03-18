import { createContext, useContext, useState, useCallback } from 'react';
import { type Theme } from '@fluentui/react-components';
import { mdiLightTheme, mdiDarkTheme } from '../theme/mdiBrandTheme';

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: mdiLightTheme,
  isDark: false,
  toggleTheme: () => {},
});

export function useThemeProvider(): ThemeContextValue {
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('mdi-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const toggleTheme = useCallback(() => {
    setIsDark(prev => {
      const next = !prev;
      try {
        localStorage.setItem('mdi-theme', next ? 'dark' : 'light');
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  return {
    theme: isDark ? mdiDarkTheme : mdiLightTheme,
    isDark,
    toggleTheme,
  };
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
