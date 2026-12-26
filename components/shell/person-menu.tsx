"use client";

import { ExternalLink, KeyRound, LifeBuoy, LogOut, Truck, UserRound } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";

import { Menu, type MenuItem } from "@/components/ui/menu";
import { isTheme, THEME_COOKIE, type Theme } from "@/lib/theme";
import type { Frame } from "./frame";

const YEAR = 60 * 60 * 24 * 365;
const listeners = new Set<() => void>();

const shown = (): Theme => {
  const { theme } = document.documentElement.dataset;
  return isTheme(theme) ? theme : "system";
};

// The page is drawn with the cookie's choice (app/layout.tsx).
function choose(theme: string) {
  const root = document.documentElement;
  if (isTheme(theme)) root.dataset.theme = theme;
  else delete root.dataset.theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; samesite=lax; max-age=${isTheme(theme) ? YEAR : 0}`;
  listeners.forEach((listener) => listener());
}

const useTheme = () =>
  useSyncExternalStore<Theme>(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    shown,
    () => "system",
  );

export function PersonMenu({
  person,
  help,
  held,
}: Pick<Frame, "person" | "help" | "held">) {
  const theme = useTheme();
  const signOut = useRef<HTMLFormElement>(null);
  const { name, initials, role, company } = person;
  const pages: MenuItem[] = [
    { label: "Your account", href: "/app/account", icon: <UserRound aria-hidden /> },
    {
      label: "Change password",
      href: "/app/account/password",
      icon: <KeyRound aria-hidden />,
    },
    ...(help ? [{ ...help, icon: <LifeBuoy aria-hidden /> }] : []),
    {
      label: "Public tracking",
      href: "/track",
      aside: true,
      icon: <ExternalLink aria-hidden />,
    },
    { label: "Driver app", href: "/driver/", aside: true, icon: <Truck aria-hidden /> },
  ];
  return (
    <>
      <Menu
        trigger={
          <button
            type="button"
            className="avatar"
            aria-label={`${initials}, your menu: ${name}`}
          >
            {initials}
          </button>
        }
        about={
          <>
            <strong>{name}</strong>
            <span>{[role, company].filter(Boolean).join(" · ")}</span>
          </>
        }
        items={held ? [] : pages}
        choice={{
          label: "Colours",
          value: theme,
          onChoose: choose,
          options: [
            { value: "system", label: "System" },
            { value: "day", label: "Day" },
            { value: "night", label: "Night" },
          ],
        }}
        last={{
          label: "Sign out",
          icon: <LogOut aria-hidden />,
          onSelect: () => signOut.current?.requestSubmit(),
        }}
      />
      <form ref={signOut} action="/logout" method="post" hidden />
    </>
  );
}
