// Sign-in through Microsoft Entra ID with MSAL (authorization code flow with PKCE).
// Enabled only when all VITE_ENTRA_* values are set; otherwise the site keeps the API session cookie.
// MSAL keeps its tokens in this tab's sessionStorage (MSAL 5 cannot finish a redirect sign-in from
// memory only). They disappear when the tab closes; nothing goes to localStorage. This applies to
// Entra mode only: the cookie mode used in production stores nothing in the browser.
import { InteractionRequiredAuthError, PublicClientApplication } from '@azure/msal-browser';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readEntraConfig(source) {
  const clientId = source.VITE_ENTRA_CLIENT_ID || '';
  const tenant = source.VITE_ENTRA_TENANT_ID || '';
  const scope = source.VITE_ENTRA_API_SCOPE || '';
  if (!clientId && !tenant && !scope) return null;
  if (!uuid.test(clientId) || !uuid.test(tenant) || !/^api:\/\/[^\s/]+\/access_as_user$/.test(scope)) {
    throw new Error('Invalid Entra configuration');
  }
  return { clientId, tenant, scope };
}

export const ENTRA = readEntraConfig(import.meta.env);
let client = null;

export async function startEntra(factory = (config) => new PublicClientApplication(config)) {
  if (!ENTRA) return;
  client = factory({
    auth: {
      clientId: ENTRA.clientId,
      authority: `https://login.microsoftonline.com/${ENTRA.tenant}`,
      redirectUri: window.location.origin,
      postLogoutRedirectUri: window.location.origin + '/login',
    },
    cache: { cacheLocation: 'sessionStorage' },
  });
  await client.initialize();
  const result = await client.handleRedirectPromise();
  const account = result?.account ?? client.getAllAccounts()[0] ?? null;
  if (account) client.setActiveAccount(account);
}

export function signIn() {
  return client.loginRedirect({ scopes: [ENTRA.scope] });
}

export function signOut() {
  return client.logoutRedirect({ account: client.getActiveAccount() });
}

// Access token for our API only; null means the user has to sign in.
export async function accessToken() {
  const account = client?.getActiveAccount();
  if (!account) return null;
  try {
    return (await client.acquireTokenSilent({ scopes: [ENTRA.scope], account })).accessToken;
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) return null;
    throw error;
  }
}
