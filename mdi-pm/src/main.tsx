import React from 'react';
import ReactDOM from 'react-dom/client';
import { FluentProvider } from '@fluentui/react-components';
import { BrowserRouter } from 'react-router-dom';
import { ThemeContext, useThemeProvider } from './hooks/useTheme';
import App from './App';
import './index.css';

function Root() {
  const themeCtx = useThemeProvider();

  return (
    <ThemeContext.Provider value={themeCtx}>
      <FluentProvider theme={themeCtx.theme}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </FluentProvider>
    </ThemeContext.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
