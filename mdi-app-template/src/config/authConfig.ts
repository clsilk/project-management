import { PublicClientApplication, type Configuration } from '@azure/msal-browser';

const clientId = import.meta.env.VITE_CLIENT_ID || '';
const tenantId = import.meta.env.VITE_TENANT_ID || '';

/** Auth is enabled when a client ID is configured (disabled in dev mode) */
export const isAuthEnabled = clientId.length > 0;

const msalConfig: Configuration = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: import.meta.env.VITE_REDIRECT_URI || window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
  },
};

/** MSAL instance — only used when isAuthEnabled is true */
export const msalInstance = isAuthEnabled
  ? new PublicClientApplication(msalConfig)
  : null;

/** Scopes requested during login */
export const loginRequest = {
  scopes: [`api://${clientId}/access_as_user`],
};
