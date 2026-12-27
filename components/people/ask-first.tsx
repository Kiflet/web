"use client";

import type { Schema } from "@kiflet/api";
import { useRouter } from "next/navigation";
import { useActionState, useId, type ReactNode, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Check } from "@/components/ui/field";
import { Problems } from "@/components/ui/form";
import { useToast } from "@/components/ui/say";
import type { FormAction, FormState } from "@/lib/form";
import { Credential } from "./credential";

// What changing someone's account answers: how it went, or what they sign in with
// now.
export interface PersonState extends FormState {
  credential?: Schema<"Credential">;
}

export type PersonAction = FormAction<PersonState>;

// The same, before it is known about whom: `About<[id: string]>`.
export type About<Args extends unknown[]> = (
  ...args: [...Args, ...Parameters<PersonAction>]
) => ReturnType<PersonAction>;

export interface Question {
  title: string;
  // What it does, to whom.
  about: string;
  // The button that does it, and what it says meanwhile.
  verb: string;
  doing: string;
  danger?: boolean;
  // It can't be undone: they say that they know.
  forGood?: boolean;
  // What else it needs to know, as fields of its form.
  fields?: (state: PersonState) => ReactNode;
  action: PersonAction;
}

// Asks before something is done to someone or something. It stays open to show a new
// password or PIN, and what went wrong.
export function AskFirst({
  name,
  question,
  onClose,
  opener,
}: {
  name: string;
  question: Question;
  onClose: () => void;
  // The button that asked, where the keyboard goes back to.
  opener: RefObject<HTMLElement | null>;
}) {
  const { title, about, verb, doing, danger, forGood, fields, action } = question;
  const form = useId();
  const say = useToast();
  const router = useRouter();
  const [state, act, busy] = useActionState(
    async (before: PersonState, sent: FormData) => {
      const state = await action(before, sent);
      if (state.said) {
        say({ title: state.said });
        onClose();
        // What it was about may be gone, and its page with it.
        if (state.to) router.push(state.to);
      }
      return state;
    },
    {},
  );
  if (state.credential)
    return (
      <Dialog
        open
        onClose={onClose}
        opener={opener}
        title={state.credential.kind === "pin" ? "A new PIN" : "A new password"}
        leave="Done"
      >
        <Credential name={name} credential={state.credential} />
      </Dialog>
    );
  return (
    <Dialog
      open
      onClose={onClose}
      opener={opener}
      title={title}
      about={about}
      actions={
        <Button
          type="submit"
          form={form}
          look={danger ? "danger" : "primary"}
          disabled={busy}
        >
          {busy ? doing : verb}
        </Button>
      }
    >
      <form id={form} action={act} className="mt-3 flex flex-col gap-3">
        <Problems {...state} />
        {fields?.(state)}
        {forGood && (
          <Check name="sure" label="I understand this can’t be undone" required />
        )}
      </form>
    </Dialog>
  );
}
