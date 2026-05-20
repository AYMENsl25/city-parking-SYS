import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api-client";

export type Driver = {
  driver_id: number;
  full_name: string;
  email: string;
  phone_number: string;
};

type AuthState = {
  token: string | null;
  role: string | null;
  user: Driver | null;
  setAuth: (token: string, role: string) => void;
  setUser: (user: Driver) => void;
  logout: () => void;
  fetchProfile: () => Promise<void>;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      role: null,
      user: null,

      setAuth: (token: string, role: string) => {
        set({ token, role });
      },

      setUser: (user: Driver) => {
        set({ user });
      },

      logout: () => {
        set({ token: null, role: null, user: null });
      },

      fetchProfile: async () => {
        const { token } = get();
        if (!token) return;

        try {
          // In Phase 5, we call the real backend
          const response = await api.get("/auth/me");
          set({ user: response.data });
        } catch (error) {
          console.error("Failed to fetch profile", error);
          get().logout();
        }
      },
    }),
    {
      name: "cityparking-auth", // Key in localStorage
      // We only persist the token and role. The user profile is re-fetched.
      partialize: (state) => ({ token: state.token, role: state.role }),
    }
  )
);
