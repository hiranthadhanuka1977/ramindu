"use client";

import authCopy from "@/data/auth.json";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Account = {
  name: string;
  email: string;
  password: string;
};

export type AuthUser = {
  name: string;
  email: string;
};

type AuthApi = {
  ready: boolean;
  user: AuthUser | null;
  signIn: (email: string, password: string) => string | null;
  register: (name: string, email: string, password: string) => string | null;
  signOut: () => void;
};

const ACCOUNTS_KEY = "ramindu-ai-accounts";
const USER_KEY = "ramindu-ai-user";

const AuthContext = createContext<AuthApi | null>(null);

function readAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Account[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalize(email: string) {
  return email.trim().toLowerCase();
}

const demoAccount: Account = {
  name: authCopy.demo.name,
  email: normalize(authCopy.demo.email),
  password: authCopy.demo.password,
};

function ensureDemoAccount() {
  const accounts = readAccounts().filter((item) => item.email !== demoAccount.email);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, demoAccount]));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    try {
      ensureDemoAccount();
      const raw = localStorage.getItem(USER_KEY);
      if (raw) setUser(JSON.parse(raw) as AuthUser);
    } catch {
      setUser(null);
    }
    setReady(true);
  }, []);

  const signIn = (email: string, password: string) => {
    const account = readAccounts().find((item) => item.email === normalize(email));
    if (!account) return "noAccount";
    if (account.password !== password) return "wrongPassword";
    const next = { name: account.name, email: account.email };
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
    return null;
  };

  const register = (name: string, email: string, password: string) => {
    const accounts = readAccounts();
    const normalized = normalize(email);
    if (accounts.some((item) => item.email === normalized)) return "taken";
    const account = { name: name.trim(), email: normalized, password };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    const next = { name: account.name, email: account.email };
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
    return null;
  };

  const signOut = () => {
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ ready, user, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
