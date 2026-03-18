import React, { type ReactNode, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { FluentProvider, Spinner } from '@fluentui/react-components';
import { MsalProvider } from '@azure/msal-react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeContext, useThemeProvider } from './hooks/useTheme';
import { TeamsContext, useTeamsProvider } from './hooks/useTeams';
import { isAuthEnabled, msalInstance } from './config/authConfig';
import { setApiClientTeamsContext } from './services/apiClient';
import App from './App';
import './index.css';

/** Conditionally wraps children with MsalProvider (skipped in dev mode) */
function AuthWrapper({ children }: { children: ReactNode }) {
  if (!isAuthEnabled || !msalInstance) return <>{children}</>;
  return <MsalProvider instance={msalInstance}>{children}</MsalProvider>;
}

function Root() {
  const teamsCtx = useTeamsProvider();
  const themeCtx = useThemeProvider(teamsCtx.teamsTheme);

  // Tell the API client whether we're in Teams (for token acquisition)
  useEffect(() => {
    if (teamsCtx.initialized) {
      setApiClientTeamsContext(teamsCtx.inTeams);
    }
  }, [teamsCtx.initialized, teamsCtx.inTeams]);

  // Wait for Teams detection before rendering
  if (!teamsCtx.initialized) {
    return (
      <FluentProvider theme={themeCtx.theme}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <Spinner size="large" label="Loading..." />
        </div>
      </FluentProvider>
    );
  }

  return (
    <TeamsContext.Provider value={teamsCtx}>
      <AuthWrapper>
        <ThemeContext.Provider value={themeCtx}>
          <FluentProvider theme={themeCtx.theme}>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </FluentProvider>
        </ThemeContext.Provider>
      </AuthWrapper>
    </TeamsContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
