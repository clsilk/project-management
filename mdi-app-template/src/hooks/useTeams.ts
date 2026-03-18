import { createContext, useContext, useState, useEffect } from 'react';
import { app } from '@microsoft/teams-js';

interface TeamsContextType {
  inTeams: boolean;
  teamsTheme: string | null;
  initialized: boolean;
}

export const TeamsContext = createContext<TeamsContextType>({
  inTeams: false,
  teamsTheme: null,
  initialized: false,
});

export function useTeams() {
  return useContext(TeamsContext);
}

/**
 * Detects whether the app is running inside Microsoft Teams.
 * Call once in main.tsx — provides context for theme sync and auth flow.
 *
 * Uses a 3-second timeout because the Teams SDK hangs (never resolves)
 * when called outside of a Teams iframe.
 */
export function useTeamsProvider(): TeamsContextType {
  const [state, setState] = useState<TeamsContextType>({
    inTeams: false,
    teamsTheme: null,
    initialized: false,
  });

  useEffect(() => {
    let mounted = true;

    async function detectTeams() {
      try {
        // Race against a timeout — Teams SDK hangs outside Teams
        await Promise.race([
          app.initialize(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 3000)
          ),
        ]);

        if (!mounted) return;

        // We're in Teams — read context
        const context = await app.getContext();
        const theme = context.app?.theme ?? null;

        setState({ inTeams: true, teamsTheme: theme, initialized: true });

        // Listen for theme changes from Teams host
        app.registerOnThemeChangeHandler((newTheme: string) => {
          if (mounted) {
            setState(prev => ({ ...prev, teamsTheme: newTheme }));
          }
        });

        // Tell Teams the tab loaded successfully
        app.notifySuccess();
      } catch {
        // Not in Teams — proceed as standalone browser app
        if (mounted) {
          setState({ inTeams: false, teamsTheme: null, initialized: true });
        }
      }
    }

    detectTeams();
    return () => { mounted = false; };
  }, []);

  return state;
}
