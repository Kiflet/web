"use client";

import type { Schema } from "@kiflet/api";

import { Credential } from "@/components/people/credential";
import type { PersonAction, PersonState } from "@/components/people/ask-first";
import { Button, ButtonLink } from "@/components/ui/button";
import { Check, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { PageHead, Back } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { Member } from "./person";

type Role = Schema<"RoleOption">;

function Fields({
  state: { fields = {}, typed = {}, now = {} },
  member,
  roles,
}: {
  state: PersonState;
  member?: Member;
  roles: Role[];
}) {
  const field = (name: string, was?: string | null) => ({
    name,
    defaultValue: typed[name] ?? was ?? undefined,
    error: fields[name],
    now: now[name],
  });
  const role = typed.role ?? member?.role.code ?? "dispatcher";
  return (
    <>
      <TextField
        {...field("full_name", member?.name)}
        label="Full name"
        autoComplete="off"
        required
      />
      <TextField
        {...field("phone", member?.phone)}
        type="tel"
        label="Mobile number"
        placeholder="09… or +251…"
        autoComplete="off"
        hint={member ? undefined : "We text them a temporary password."}
      />
      <TextField
        {...field("email", member?.email)}
        type="email"
        label="Email"
        autoComplete="off"
        hint="They can sign in with their number or their email: give one of them, or both."
      />
      {(!member || member.actions.includes("change_role")) && (
        <fieldset>
          <legend className="font-semibold">Role</legend>
          {roles.map(({ code, label, can }) => (
            <Check
              key={code}
              type="radio"
              name="role"
              value={code}
              label={label}
              hint={can}
              defaultChecked={code === role}
            />
          ))}
          {fields.role && <p className="field-error">{fields.role}</p>}
          {now.role !== undefined && (
            <p className="field-now">
              Now it is “{roles.find(({ code }) => code === now.role)?.label ?? now.role}”
            </p>
          )}
        </fieldset>
      )}
    </>
  );
}

const box = "panel flex w-full max-w-[640px] flex-col gap-4";

// Inviting someone. Once they are added, their first password takes the form's
// place.
export function InviteForm({
  action,
  once,
  roles,
  base,
  start = {},
}: {
  action: PersonAction;
  // Keeps a form that is sent twice from inviting them twice.
  once: string;
  roles: Role[];
  base: string;
  start?: PersonState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  const back = <Back href={`${base}/team`}>Team</Back>;
  const name = state.typed?.full_name ?? "";
  if (state.credential)
    return (
      <>
        <PageHead back={back} title={`${name} is invited`} />
        <section className={box}>
          <Credential name={name} credential={state.credential} />
          <div className="flex flex-wrap gap-3">
            <ButtonLink look="primary" href={`${base}/team`}>
              Done
            </ButtonLink>
            <Button onClick={() => window.location.reload()}>Invite someone else</Button>
          </div>
        </section>
      </>
    );
  return (
    <>
      <PageHead back={back} title="Invite someone" />
      <form ref={form} action={act} className={box}>
        <Problems {...state} />
        <input type="hidden" name="once" value={once} />
        <Fields state={state} roles={roles} />
        <div className="flex flex-wrap items-center gap-4">
          <Submit busy={busy} doing="Inviting…">
            Send the invitation
          </Submit>
          <To href={`${base}/team`}>Cancel</To>
        </div>
      </form>
    </>
  );
}

export function EditMember({
  action,
  member,
  version,
  roles,
  base,
  start = {},
}: {
  action: PersonAction;
  member: Member;
  // Of the member as they are drawn here.
  version: string;
  roles: Role[];
  base: string;
  start?: PersonState;
}) {
  const { state, act, form, busy } = useForm(action, start);
  return (
    <>
      <PageHead
        back={<Back href={`${base}/team`}>Team</Back>}
        title={`Edit ${member.name}`}
      />
      <form ref={form} action={act} className={box}>
        <Problems {...state} />
        <input type="hidden" name="version" value={state.version ?? version} />
        <Fields state={state} member={member} roles={roles} />
        <div className="flex flex-wrap items-center gap-4">
          <Submit busy={busy} doing="Saving…">
            Save
          </Submit>
          <To href={`${base}/team`}>Cancel</To>
        </div>
      </form>
    </>
  );
}
