/**
 * Authentication API Service
 * Handles user authentication and registration
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore, User, UserRole } from '../store/authStore';
import api from './api';
import { queryKeys } from './queryClient';

/**
 * Request/Response types
 */
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
  age?: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  role: UserRole;
}

export interface UserResponse {
  id: string;
  email: string;
  display_name: string;
  role: UserRole;
  avatar_url?: string;
  age?: number;
}

/**
 * Transform API user response to app User type
 */
const transformUserResponse = (response: UserResponse): User => ({
  id: response.id,
  email: response.email,
  displayName: response.display_name,
  role: response.role,
  avatarUrl: response.avatar_url,
  age: response.age,
});

/**
 * Auth API endpoints
 */
export const authApi = {
  /**
   * Login user
   */
  login: async (credentials: LoginRequest): Promise<TokenResponse> => {
    return api.post<TokenResponse>('/auth/login', credentials);
  },

  /**
   * Register new user
   */
  register: async (userData: RegisterRequest): Promise<TokenResponse> => {
    return api.post<TokenResponse>('/auth/register', {
      email: userData.email,
      password: userData.password,
      display_name: userData.displayName,
      role: userData.role,
      age: userData.age,
    });
  },

  /**
   * Refresh access token
   */
  refreshToken: async (token: string): Promise<TokenResponse> => {
    return api.post<TokenResponse>('/auth/refresh', { token });
  },

  /**
   * Get current user info
   */
  getCurrentUser: async (): Promise<UserResponse> => {
    return api.get<UserResponse>('/auth/me');
  },
};

/**
 * Login mutation hook
 */
export const useLogin = () => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const setLoading = useAuthStore((state) => state.setLoading);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: async (response) => {
      // Set token FIRST so axios interceptor can use it for subsequent requests
      const tempUser: User = {
        id: response.user_id,
        email: '', // Will be filled in from getCurrentUser
        displayName: '',
        role: response.role,
      };
      setAuth(tempUser, response.access_token);

      // Now fetch full user data (with Authorization header)
      const userResponse = await authApi.getCurrentUser();
      const user = transformUserResponse(userResponse);

      // Update with complete user data
      setAuth(user, response.access_token);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
    onError: () => {
      setLoading(false);
    },
  });
};

/**
 * Register mutation hook
 */
export const useRegister = () => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const setLoading = useAuthStore((state) => state.setLoading);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.register,
    onMutate: () => {
      setLoading(true);
    },
    onSuccess: async (response) => {
      // Set token FIRST so axios interceptor can use it for subsequent requests
      const tempUser: User = {
        id: response.user_id,
        email: '', // Will be filled in from getCurrentUser
        displayName: '',
        role: response.role,
      };
      setAuth(tempUser, response.access_token);

      // Now fetch full user data (with Authorization header)
      const userResponse = await authApi.getCurrentUser();
      const user = transformUserResponse(userResponse);

      // Update with complete user data
      setAuth(user, response.access_token);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
    onError: () => {
      setLoading(false);
    },
  });
};

/**
 * Logout mutation hook
 */
export const useLogout = () => {
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Could call logout endpoint if it exists
      // For now, just clear client-side state
      return Promise.resolve();
    },
    onSuccess: () => {
      logout();
      queryClient.clear(); // Clear all cached data
      window.location.href = '/login';
    },
  });
};

/**
 * Current user query hook
 */
export const useCurrentUser = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const updateUser = useAuthStore((state) => state.updateUser);

  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authApi.getCurrentUser,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
    select: (data) => {
      const user = transformUserResponse(data);
      // Update store with latest user data
      updateUser(user);
      return user;
    },
  });
};

/**
 * Refresh token mutation hook
 */
export const useRefreshToken = () => {
  const token = useAuthStore((state) => state.token);
  const setAuth = useAuthStore((state) => state.setAuth);
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: () => {
      if (!token) {
        throw new Error('No token to refresh');
      }
      return authApi.refreshToken(token);
    },
    onSuccess: async (response) => {
      // Fetch updated user data
      const userResponse = await authApi.getCurrentUser();
      const user = transformUserResponse(userResponse);

      // Update auth store with new token
      setAuth(user, response.access_token);
    },
    onError: () => {
      // If refresh fails, logout user
      logout();
      window.location.href = '/login';
    },
  });
};
