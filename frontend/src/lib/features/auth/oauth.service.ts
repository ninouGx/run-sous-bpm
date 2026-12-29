import { apiClient } from "#lib/shared/api/client.ts";
import { API_ENDPOINTS } from "#lib/shared/api/endpoints.ts";
import { userStore } from "#lib/stores/user.ts";
import type { OauthProvider } from "#lib/shared/api/types.ts";

export const oauthService = {
  async getAuthorizationUrl(provider: OauthProvider): Promise<string> {
    const endpoint = API_ENDPOINTS.oauth.authorize(provider);
    const response = await apiClient.get<{ auth_url: string }>(endpoint);
    return response.auth_url;
  },

  async disconnectProvider(provider: OauthProvider): Promise<void> {
    const endpoint = API_ENDPOINTS.oauth.disconnect(provider);
    await apiClient.post<{ message: string }>(endpoint);
    userStore.updateOauthConnection(provider, false);
    return;
  },
};
