import { create } from "zustand";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../lib/account-storage";
import type {
  UserLoginInput,
  UserProfile,
  UserRegistrationInput,
} from "../types/account";

interface AccountState {
  currentUser: UserProfile | null;
  register: (input: UserRegistrationInput) => Promise<UserProfile>;
  login: (input: UserLoginInput) => Promise<UserProfile>;
  logout: () => void;
  refresh: () => void;
}

export const useAccountStore = create<AccountState>()((set) => ({
  currentUser: getCurrentUser(),
  register: async (input) => {
    const user = await registerUser(input);
    set({ currentUser: user });
    return user;
  },
  login: async (input) => {
    const user = await loginUser(input);
    set({ currentUser: user });
    return user;
  },
  logout: () => {
    logoutUser();
    set({ currentUser: null });
  },
  refresh: () => set({ currentUser: getCurrentUser() }),
}));
