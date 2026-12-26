"use client";

import type { Schema } from "@kiflet/api";
import { Ellipsis, KeyRound, Pencil, UserRoundCheck, UserRoundX } from "lucide-react";
import { useRef, useState } from "react";

import {
  AskFirst,
  type PersonAction,
  type Question,
} from "@/components/people/ask-first";
import { Button, IconButton } from "@/components/ui/button";
import { Menu, type MenuItem } from "@/components/ui/menu";

export type Member = Schema<"TeamMember">;

type About<Args extends unknown[]> = (
  ...args: [...Args, ...Parameters<PersonAction>]
) => ReturnType<PersonAction>;

// What an admin can do to someone, by their ID.
export interface TeamActions {
  reset: About<[id: string]>;
  setActive: About<[id: string, active: boolean]>;
  anonymise: About<[id: string]>;
}

const ICONS = {
  reset_password: <KeyRound aria-hidden />,
  deactivate: <UserRoundX aria-hidden />,
  reactivate: <UserRoundCheck aria-hidden />,
  anonymise: <UserRoundX aria-hidden />,
};

const LABELS: Record<Asked, string> = {
  reset_password: "Give a temporary password",
  deactivate: "Deactivate",
  reactivate: "Reactivate",
  anonymise: "Remove their details",
};

type Asked = keyof typeof ICONS;

const questions = (
  { id, name }: Member,
  actions: TeamActions,
): Record<Asked, Question> => ({
  reset_password: {
    title: `Give ${name} a temporary password?`,
    about:
      "The one they have stops working, and they’re signed out everywhere. We text them the new one if they have a phone number, and you see it once.",
    verb: "Give a temporary password",
    doing: "Making one…",
    action: actions.reset.bind(null, id),
  },
  deactivate: {
    title: `Deactivate ${name}?`,
    about:
      "They’re signed out everywhere and can’t sign in. What they did stays in the history. You can reactivate them later.",
    verb: "Deactivate",
    doing: "Deactivating…",
    danger: true,
    action: actions.setActive.bind(null, id, false),
  },
  reactivate: {
    title: `Reactivate ${name}?`,
    about: "They can sign in again with the password they had.",
    verb: "Reactivate",
    doing: "Reactivating…",
    action: actions.setActive.bind(null, id, true),
  },
  anonymise: {
    title: `Remove ${name}’s details?`,
    about:
      "Their name, email and phone go for good. What they did stays in the history, under “Former staff member”.",
    verb: "Remove their details",
    doing: "Removing…",
    danger: true,
    forGood: true,
    action: actions.anonymise.bind(null, id),
  },
});

const asked = Object.keys(ICONS) as Asked[];

// What can be done to a member, behind one button.
export function MemberMenu({
  member,
  base,
  actions,
}: {
  member: Member;
  base: string;
  actions: TeamActions;
}) {
  const [asking, ask] = useState<Asked>();
  const opener = useRef<HTMLButtonElement>(null);
  const can = (action: string) => member.actions.includes(action);
  const items: MenuItem[] = asked.filter(can).map((action) => ({
    label: LABELS[action],
    icon: ICONS[action],
    danger: action === "deactivate" || action === "anonymise",
    onSelect: () => ask(action),
  }));
  if (can("edit"))
    items.unshift({
      label: "Edit",
      icon: <Pencil aria-hidden />,
      href: `${base}/team/${member.id}/edit`,
    });
  return (
    <>
      <Menu
        trigger={
          <IconButton ref={opener} label={`More for ${member.name}`}>
            <Ellipsis aria-hidden />
          </IconButton>
        }
        items={items}
      />
      {asking && (
        <AskFirst
          name={member.name}
          question={questions(member, actions)[asking]}
          onClose={() => ask(undefined)}
          opener={opener}
        />
      )}
    </>
  );
}

// Someone who hasn't signed in yet: their password again, or no invitation.
export function InvitationButtons({
  member,
  actions,
}: {
  member: Member;
  actions: TeamActions;
}) {
  const [asking, setAsking] = useState<Question>();
  const opener = useRef<HTMLButtonElement>(null);
  const ask = (button: HTMLButtonElement, question: Question) => {
    opener.current = button;
    setAsking(question);
  };
  const { id, name } = member;
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        aria-label={`Send again to ${name}`}
        onClick={({ currentTarget }) =>
          ask(currentTarget, {
            ...questions(member, actions).reset_password,
            title: `Send ${name} a new password?`,
            about:
              "The one they were given stops working. We text them the new one if they have a phone number, and you see it once.",
            verb: "Send a new password",
            doing: "Sending…",
          })
        }
      >
        Send again
      </Button>
      <Button
        look="quiet"
        aria-label={`Cancel ${name}’s invitation`}
        onClick={({ currentTarget }) =>
          ask(currentTarget, {
            title: `Cancel ${name}’s invitation?`,
            about:
              "The password they were given stops working. They move to former staff, where you can let them in again.",
            verb: "Cancel the invitation",
            doing: "Cancelling…",
            danger: true,
            action: actions.setActive.bind(null, id, false),
          })
        }
      >
        Cancel
      </Button>
      {asking && (
        <AskFirst
          name={name}
          question={asking}
          onClose={() => setAsking(undefined)}
          opener={opener}
        />
      )}
    </div>
  );
}
