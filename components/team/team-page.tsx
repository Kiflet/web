import type { Schema } from "@kiflet/api";
import { Search, UserPlus } from "lucide-react";
import Form from "next/form";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Columns, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { ago, day } from "@/lib/format/time";
import { InvitationButtons, MemberMenu, type Member, type TeamActions } from "./person";

type Team = Schema<"Team">;

const reach = ({ phone, email }: Member) => [phone, email].filter(Boolean).join(" · ");

function Person({ member, base }: { member: Member; base: string }) {
  const { id, name, you } = member;
  return (
    <>
      {you ? (
        <>
          <To href={`${base}/account`} className="name">
            {name}
          </To>{" "}
          <span className="font-normal text-mute">(you)</span>
        </>
      ) : member.actions.includes("edit") ? (
        <Link href={`${base}/team/${id}/edit`} className="name">
          {name}
        </Link>
      ) : (
        name
      )}
      <span className="under wrap-anywhere">{reach(member)}</span>
    </>
  );
}

const columns = (
  base: string,
  now: Date,
  timeZone: string,
  actions: TeamActions,
  former?: boolean,
): Column<Member>[] => [
  {
    title: "Name",
    width: 46,
    cell: (member) => <Person member={member} base={base} />,
  },
  { title: "Role", width: 22, cell: ({ role }) => role.label },
  {
    title: former ? "Details" : "Last signed in",
    width: 22,
    cell: ({ details_removed_at, last_sign_in_at }) => {
      if (former)
        return details_removed_at
          ? `Removed ${day(new Date(details_removed_at), { language: "en", timeZone })}`
          : "Kept";
      return last_sign_in_at ? ago(new Date(last_sign_in_at), now) : "Never";
    },
  },
  {
    title: "",
    width: 10,
    right: true,
    cell: (member) =>
      !member.you &&
      member.actions.length > 0 && (
        <MemberMenu member={member} base={base} actions={actions} />
      ),
  },
];

// The people of the office: who is in it, who was invited, and who left.
export function TeamPage({
  team: { members, waiting, former, roles },
  company,
  search = "",
  now,
  timeZone,
  actions,
  base,
}: {
  team: Team;
  company: string;
  search?: string;
  now: Date;
  timeZone: string;
  actions: TeamActions;
  base: string;
}) {
  const none = members.length + waiting.length + former.length === 0;
  const table = (label: string, rows: Member[], left?: boolean) => (
    <DataTable
      cards
      label={label}
      columns={columns(base, now, timeZone, actions, left)}
      rows={rows}
      rowKey={({ id }) => id}
      minWidth={560}
    />
  );
  return (
    <>
      <PageHead
        title="Team"
        about={`The people at ${company} who use this dashboard. Drivers have a page of their own.`}
        actions={
          <ButtonLink look="primary" href={`${base}/team/new`}>
            <UserPlus aria-hidden />
            Invite someone
          </ButtonLink>
        }
      />
      <Columns
        side={
          <Panel title="What each role can do">
            <dl className="flex flex-col gap-3">
              {roles.map(({ code, label, can }) => (
                <div key={code}>
                  <dt className="font-semibold">{label}</dt>
                  <dd className="text-mute">{can}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        }
      >
        <section className="panel panel-flush">
          <Form action={`${base}/team`} role="search" className="flex gap-3 px-5.5 py-4">
            <input
              key={search}
              type="search"
              name="q"
              className="input max-w-[420px]"
              aria-label="Find someone"
              placeholder="Name, email or phone"
              defaultValue={search}
            />
            <button type="submit" className="btn" aria-label="Search">
              <Search aria-hidden />
            </button>
          </Form>
          {members.length > 0 && table("Members", members)}
          {none && (
            <p className="px-5.5 pb-5 text-mute">
              Nobody matches “{search}”. <Link href={`${base}/team`}>Show everyone</Link>
            </p>
          )}
          {!none && members.length === 0 && (
            <p className="px-5.5 pb-5 text-mute">No member matches “{search}”.</p>
          )}
        </section>
        {waiting.length > 0 && (
          <Panel
            title="Waiting to join"
            about="They have a temporary password and haven’t signed in yet."
          >
            <ul className="list">
              {waiting.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{member.name}</p>
                    <p className="wrap-anywhere text-mute">
                      {member.role.label} · invited{" "}
                      {ago(new Date(member.invited_at), now)} · {reach(member)}
                    </p>
                  </div>
                  <InvitationButtons member={member} actions={actions} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {former.length > 0 && (
          <details className="panel panel-flush" open={Boolean(search)}>
            <summary className="cursor-pointer px-5.5 py-4 font-semibold">
              Former staff ({former.length})
            </summary>
            {table("Former staff", former, true)}
          </details>
        )}
      </Columns>
    </>
  );
}
