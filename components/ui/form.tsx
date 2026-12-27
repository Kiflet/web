"use client";

import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, type ReactNode } from "react";

import { cx } from "@/lib/cx";
import type { FormAction, FormState } from "@/lib/form";
import { Button } from "./button";
import { Note } from "./note";
import { useToast } from "./say";

// A form and its action's state. The browser goes where the action says, or a
// message says that it is done, and a form sent back puts the keyboard in the
// first field to correct.
export function useForm<S extends FormState>(action: FormAction<S>, start: S) {
  const [state, act, busy] = useActionState<S, FormData>(action, start as Awaited<S>);
  const form = useRef<HTMLFormElement>(null);
  const say = useToast();
  const router = useRouter();
  useEffect(() => {
    if (state.said) say({ title: state.said });
    if (state.go) window.location.assign(state.go);
    else if (state.to) router.push(state.to);
    else if (!state.said)
      form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state, say, router]);
  const leaving = state.go !== undefined || state.to !== undefined;
  return { state, act, form, busy: busy || leaving };
}

// What is wrong with a form, above it: what no field shows, and with several
// fields to correct, a list that leads to each.
export function Problems({
  fields = {},
  problem,
  children,
}: FormState & { children?: ReactNode }) {
  const wrong = Object.entries(fields);
  if (!problem && wrong.length < 2) return null;
  return (
    <div role="alert">
      <Note icon={TriangleAlert} tone="bad">
        {problem ?? "Correct these to go on:"}
        {children}
        {wrong.length > 1 && (
          <ul className="mt-1 list-disc pl-5">
            {wrong.map(([name, what]) => (
              <li key={name}>
                <a href={`#${name}`}>{what}</a>
              </li>
            ))}
          </ul>
        )}
      </Note>
    </div>
  );
}

// A form's button: it says what is happening, and can't be pressed twice.
export function Submit({
  busy,
  doing,
  large,
  children,
}: {
  busy: boolean;
  doing: string;
  large?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="submit"
      look="primary"
      large={large}
      disabled={busy}
      className={cx(busy && "cursor-progress")}
    >
      {busy ? doing : children}
    </Button>
  );
}

// A button that does one thing to something on the page, and says how it went.
export function Act({
  action,
  doing,
  look,
  label,
  children,
}: {
  action: FormAction;
  doing: string;
  look?: "primary" | "danger" | "quiet";
  // What it is called, when its words alone don't say what it does it to.
  label?: string;
  children: ReactNode;
}) {
  const say = useToast();
  const router = useRouter();
  // Said as the answer comes: what it was done to may be gone from the page then,
  // and this button with it.
  const [, act, busy] = useActionState(async (before: FormState, form: FormData) => {
    const state = await action(before, form);
    if (state.said) say({ title: state.said });
    if (state.problem) say({ title: state.problem, tone: "bad" });
    if (state.go) window.location.assign(state.go);
    else if (state.to) router.push(state.to);
    return state;
  }, {});
  return (
    <form action={act}>
      <Button type="submit" look={look} disabled={busy} aria-label={label}>
        {busy ? doing : children}
      </Button>
    </form>
  );
}
