import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

//Create a client with authentication required
export const base44 = createClient({
  appId,
  token,
  functionsVersion,
  // Empty on Base44 hosting (same site). Set when the app is hosted elsewhere,
  // such as GitHub Pages, so requests go to Base44's servers.
  serverUrl: import.meta.env.VITE_BASE44_SERVER_URL || '',
  requiresAuth: false,
  appBaseUrl
});
