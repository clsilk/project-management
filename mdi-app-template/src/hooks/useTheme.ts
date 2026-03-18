import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { type Theme, teamsHighContrastTheme } from '@fluentui/react-components';
import { mdiLightTheme, mdiDarkTheme } from '../theme/mdiBrandTheme';

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
  /** True when Teams controls the theme (hide the manual toggle) */
  teamsControlled: boolean;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: mdiLightTheme,
  isDark: false,
  toggleTheme: () => {},
  teamsControlled: false,
});

/**
 * Theme provider hook.
 *
 * @param teamsTheme - When running in Teams, the host theme string
 *   ('default' | 'dark' | 'contrast'). Null when not in Teams.
 */
export function useThemeProvider(teamsTheme?: string | null): ThemeContextValue {
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('mdi-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const teamsControlled = teamsTheme != null;

  // Sync theme when Teams sends a theme change
  useEffect(() => {
    if (teamsTheme == null) return;
    setIsDark(teamsTheme === 'dark' || teamsTheme === 'contrast');
  }, [teamsTheme]);

  const toggleTheme = useCallback(() => {
    if (teamsControlled) return; // Teams controls the theme
    setIsDark(prev => {
      const next = !prev;
      try {
        localStorage.setItem('mdi-theme', next ? 'dark' : 'light');
      } catch { /* ignore */ }
      return next;
    });
  }, [teamsControlled]);

  // Map to Fluent UI theme
  let theme: Theme;
  if (teamsTheme === 'contrast') {
    theme = teamsHighContrastTheme;
  } else if (isDark) {
    theme = mdiDarkTheme;
  } else {
    theme = mdiLightTheme;
  }

  return { theme, isDark, toggleTheme, teamsControlled };
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
