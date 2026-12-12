"use client";

import { scriptForEmail } from "@/lib/content";
import { useAuth } from "@/lib/auth";

export function useScript() {
  const { user } = useAuth();
  return scriptForEmail(user?.email);
}
