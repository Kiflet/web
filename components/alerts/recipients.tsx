"use client";

import type { Schema } from "@kiflet/api";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Back, PageHead } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import type { FormAction } from "@/lib/form";

type Person = Schema<"AlertRecipient">;

// Whom an alert also reaches away from the page.
export function Recipients({
  people,
  choices,
  save,
  base,
}: Schema<"AlertRecipients"> & { save: FormAction; base: string }) {
  const { state, act, form, busy } = useForm(save, {});
  const back = `${base}/alerts`;
  const channel = (
    person: Person,
    by: "emails" | "texts",
    words: string,
    // Why nothing can reach them this way.
    cannot: string | false,
  ) => {
    const was = person[by];
    const name = `${by}-${person.id}`;
    const error = state.fields?.[name];
    // Something chosen for them can always be taken away.
    const off = Boolean(cannot) && was.code === "none";
    return (
      <>
        <select
          key={state.typed?.[name] ?? was.code}
          id={name}
          name={name}
          className="input"
          aria-label={`${words} for ${person.name}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={cannot || error ? `${name}-why` : undefined}
          defaultValue={state.typed?.[name] ?? was.code}
          disabled={off}
        >
          {/* What they chose for themselves is kept, but can't be chosen for them. */}
          {!choices.some(({ code }) => code === was.code) && (
            <option value={was.code}>{was.label}</option>
          )}
          {choices.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        {(error || cannot) && (
          <span id={`${name}-why`} className={error ? "under text-bad-ink!" : "under"}>
            {error ?? cannot}
          </span>
        )}
      </>
    );
  };
  const columns: Column<Person>[] = [
    {
      title: "Person",
      width: 34,
      cell: ({ name, role }) => (
        <>
          <span className="font-semibold">{name}</span>
          <span className="under">{role.label}</span>
        </>
      ),
    },
    {
      title: "By email",
      width: 33,
      cell: (person) =>
        channel(
          person,
          "emails",
          "Alerts by email",
          !person.email_confirmed && "No confirmed email address",
        ),
    },
    {
      title: "By SMS",
      width: 33,
      cell: (person) =>
        channel(
          person,
          "texts",
          "Alerts by SMS",
          !person.has_phone && "No mobile number",
        ),
    },
  ];
  return (
    <>
      <PageHead
        back={<Back href={back}>Alerts</Back>}
        title="Who gets a copy"
        about="Everyone sees every alert on the alerts page. Choose who also gets them by email or by text."
      />
      <form ref={form} action={act} className="panel panel-flush">
        <div className="px-5.5 empty:hidden">
          <Problems {...state} />
        </div>
        <DataTable
          cards
          label="Who gets a copy"
          columns={columns}
          rows={people}
          rowKey={({ id }) => id}
        />
        <div className="flex flex-col gap-4 px-5.5 py-5">
          <p className="text-mute">
            Problems are what drivers and customers report, and deliveries to check.
            Alerts by SMS count among your texts.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Submit busy={busy} doing="Saving…">
              Save
            </Submit>
            <To href={back}>Cancel</To>
          </div>
        </div>
      </form>
    </>
  );
}
