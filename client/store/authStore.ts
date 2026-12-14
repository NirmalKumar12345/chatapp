import { create } from "zustand";
import { User } from "../types/user";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggedOut: boolean;
  isManualLogout: boolean;
  hasCheckedAuth: boolean;
  onlineUsers: string[];
  setLoading: (loading: boolean)=> void;
  setUser: (user: User | null) => void;
  setAccessToken: (token: string | null) => void;
  setHasCheckedAuth: (checked: boolean) => void;
  setOnlineUsers: (users: string[]) => void;
  setIsLoggedOut: (value: boolean) => void;
  logout: (isManual?: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  isLoggedOut: false,
  isManualLogout: false,
  hasCheckedAuth: false,
  onlineUsers: [],
  setOnlineUsers: (users) =>
    set({
      onlineUsers: users,
    }),
  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),

  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
    }),

  setAccessToken: (token) =>
    set({
      accessToken: token,
    }),

  setHasCheckedAuth: (checked) =>
    set({
      hasCheckedAuth: checked,
    }),
  setIsLoggedOut: (value) =>
    set((state) => ({
      isLoggedOut: value,
      isManualLogout: value ? state.isManualLogout : false,
    })),
  logout: (isManual = false) =>
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      hasCheckedAuth: true,
      isLoggedOut: true,
      isManualLogout: isManual,
      onlineUsers: [],
    }),
}));