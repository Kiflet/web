"use client";

import type { Schema } from "@kiflet/api";
import { BookmarkPlus, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useRef, useState } from "react";

import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/field";
import { Problems } from "@/components/ui/form";
import { useToast } from "@/components/ui/say";
import type { FormAction, FormState } from "@/lib/form";
import { viewOf } from "@/lib/shipments";

type View = Schema<"SavedView">;

export interface ViewActions {
  save: FormAction;
  // By the view's ID.
  remove: (id: string, before: FormState, form: FormData) => Promise<FormState>;
}

function Remove({ view, action }: { view: View; action: ViewActions["remove"] }) {
  const say = useToast();
  const [, act, busy] = useActionState(async (before: FormState, form: FormData) => {
    const state = await action(view.id, before, form);
    if (state.said) say({ title: state.said });
    if (state.problem) say({ title: state.problem, tone: "bad" });
    return state;
  }, {});
  return (
    <form action={act}>
      <IconButton type="submit" label={`Remove the view ${view.name}`} disabled={busy}>
        <X aria-hidden />
      </IconButton>
    </form>
  );
}

// The lists someone keeps under a name of their own.
export function Views({
  views,
  open,
  here,
  remove,
}: {
  views: View[];
  // The list that is open (viewOf).
  open: string;
  here: string;
  remove: ViewActions["remove"];
}) {
  if (views.length === 0) return null;
  return (
    <ul aria-label="Saved views" className="chips">
      {views.map((view) => (
        <li key={view.id} className="chip chip-view">
          <Link
            href={`${here}?${view.query}`}
            aria-current={viewOf(view.query) === open ? "page" : undefined}
          >
            {view.name}
          </Link>
          <Remove view={view} action={remove} />
        </li>
      ))}
    </ul>
  );
}

export function SaveView({ open, save }: { open: string; save: FormAction }) {
  const form = useId();
  const say = useToast();
  const opener = useRef<HTMLButtonElement>(null);
  const [asking, setAsking] = useState(false);
  const [state, act, busy] = useActionState(async (before: FormState, sent: FormData) => {
    const state = await save(before, sent);
    if (state.said) {
      say({ title: state.said });
      setAsking(false);
    }
    return state;
  }, {});
  return (
    <>
      <Button ref={opener} onClick={() => setAsking(true)}>
        <BookmarkPlus aria-hidden />
        Save this view
      </Button>
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        opener={opener}
        title="Save this view"
        about="Its tab, search, filters and order, for you alone. A name you already use is replaced."
        actions={
          <Button type="submit" look="primary" form={form} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        }
      >
        <form id={form} action={act} className="mt-4 flex flex-col gap-3">
          <Problems {...state} />
          <input type="hidden" name="query" value={open} />
          <TextField
            name="name"
            label="Name"
            maxLength={40}
            placeholder="Late to Djibouti"
            autoComplete="off"
            defaultValue={state.typed?.name}
            error={state.fields?.name}
            required
          />
        </form>
      </Dialog>
    </>
  );
}
