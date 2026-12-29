import { apiClient } from "#lib/shared/api/client.ts";
import { API_ENDPOINTS } from "#lib/shared/api/endpoints.ts";
import { userStore } from "#lib/stores/user.ts";
import type {
  LoginRequest,
  RegisterRequest,
  User,
  AuthResponse,
} from "#lib/shared/api/types.ts";

export const authService = {
  async checkAuth(): Promise<User | null> {
    try {
      userStore.setLoading(true);
      const user = await apiClient.get<User>(API_ENDPOINTS.auth.me);
      userStore.setUser(user);
      return user;
    } catch {
      userStore.clearUser();
      return null;
    }
  },

  async login(credentials: LoginRequest): Promise<User> {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.auth.login,
      credentials,
    );
    userStore.setUser(response.user);
    return response.user;
  },

  async register(credentials: RegisterRequest): Promise<void> {
    await apiClient.post<{ message: string }>(
      API_ENDPOINTS.auth.register,
      credentials,
    );
  },

  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.auth.logout);
    userStore.clearUser();
  },
};
