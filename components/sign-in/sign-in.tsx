import Link from "next/link";
import type { ReactNode } from "react";

import { Truck } from "@/components/road/truck";
import { Brand } from "@/components/shell/brand";
import { Button } from "@/components/ui/button";
import { Check, TextField } from "@/components/ui/field";

// The road beside the form, on a screen with room for it.
function Highway() {
  const trucks = [
    { x: 180, y: 20, up: true },
    { x: 60, y: 36 },
    { x: 180, y: 50, up: true },
    { x: 180, y: 80, up: true },
  ];
  return (
    <div
      aria-hidden
      className="relative flex-1 overflow-hidden bg-plate-deep max-desk:hidden"
    >
      <div className="absolute inset-y-0 left-1/2 w-60 -translate-x-1/2 bg-road">
        <div className="absolute inset-y-0 left-1/2 w-[7px] -translate-x-1/2 bg-[repeating-linear-gradient(180deg,var(--line)_0_60px,transparent_60px_120px)]" />
        {trucks.map(({ x, y, up }) => (
          <div
            key={y}
            className="absolute w-43"
            style={{
              left: x,
              top: `${y}%`,
              transform: `translate(-50%, -50%) rotate(${up ? -90 : 90}deg)`,
            }}
          >
            <Truck />
          </div>
        ))}
      </div>
    </div>
  );
}

// Signing in, signing up and getting back in.
export function AccountPage({
  title,
  about,
  children,
}: {
  title: string;
  about?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh">
      <div className="flex flex-1 flex-col px-6 pt-8 pb-12">
        <header className="text-ink">
          <Brand />
        </header>
        <main className="m-auto flex w-full max-w-[420px] flex-col gap-4.5 pt-8">
          <div>
            <h1 className="text-[2.875rem]">{title}</h1>
            {about && <p className="mt-2 text-mute">{about}</p>}
          </div>
          {children}
        </main>
      </div>
      <Highway />
    </div>
  );
}

export function SignIn({
  action,
  error,
  identifier,
}: {
  action?: (form: FormData) => Promise<void>;
  // Why the last try was refused.
  error?: string;
  identifier?: string;
}) {
  return (
    <AccountPage title="Sign in">
      <form action={action} className="contents">
        <TextField
          name="identifier"
          label="Mobile number or email"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={identifier}
          required
        />
        <TextField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={error}
          required
        />
        <Check name="remember" label="Stay signed in on this computer" />
        <Button type="submit" look="primary" large>
          Sign in
        </Button>
      </form>
      <div className="flex flex-wrap justify-between gap-3">
        <Link href="/forgot" prefetch={false}>
          Forgot your password?
        </Link>
        <Link href="/signup" prefetch={false}>
          Start a free trial
        </Link>
      </div>
      <p className="border-t-[1.5px] border-rule pt-4 text-mute">
        Driver? Use the Kiflet app on your phone.
      </p>
    </AccountPage>
  );
}
