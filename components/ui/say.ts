"use client";

import { createContext, use } from "react";

export interface Toast {
  title: string;
  words?: string;
  tone?: "late" | "bad";
  link?: { label: string; href: string };
}

export const Say = createContext<(toast: Toast) => void>(() => {});

// Says what happened, at the bottom of the page, for a while (toasts.tsx).
export const useToast = () => use(Say);
