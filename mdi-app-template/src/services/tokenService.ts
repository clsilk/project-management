import { authentication } from '@microsoft/teams-js';
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { isAuthEnabled, msalInstance, loginRequest } from '../config/authConfig';

/**
 * Unified token acquisition — works in Teams, browser, and dev mode.
 *
 * @param inTeams - Whether the app is running inside Microsoft Teams
 * @returns Access token string, or null in dev mode
 */
export async function getToken(inTeams: boolean): Promise<string | null> {
  if (!isAuthEnabled || !msalInstance) return null;

  // Teams SSO — silent token from the Teams host
  if (inTeams) {
    try {
      const token = await authentication.getAuthToken();
      return token;
    } catch {
      // Teams SSO failed — fall through to MSAL as backup
    }
  }

  // MSAL browser flow — popup-based (works in iframes and standalone)
  try {
    // Ensure MSAL is initialized
    await msalInstance.initialize();

    let account = msalInstance.getActiveAccount();
    if (!account) {
      const accounts = msalInstance.getAllAccounts();
      if (accounts.length > 0) {
        account = accounts[0];
        msalInstance.setActiveAccount(account);
      }
    }

    // No account yet — trigger interactive login
    if (!account) {
      const response = await msalInstance.loginPopup(loginRequest);
      account = response.account;
      msalInstance.setActiveAccount(account);
    }

    // Acquire token silently
    const response = await msalInstance.acquireTokenSilent({
      scopes: loginRequest.scopes,
      account,
    });
    return response.accessToken;
  } catch (err) {
    // If silent fails due to interaction required, use popup
    if (err instanceof InteractionRequiredAuthError) {
      try {
        const response = await msalInstance.acquireTokenPopup(loginRequest);
        return response.accessToken;
      } catch {
        return null;
      }
    }
    return null;
  }
}
