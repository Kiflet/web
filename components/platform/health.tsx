"use client";

import type { Schema } from "@kiflet/api";
import { TriangleAlert } from "lucide-react";

import { DataTable, type Column } from "@/components/ui/data-table";
import { Figures } from "@/components/ui/figures";
import { Note } from "@/components/ui/note";
import { Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { To } from "@/components/ui/to";
import { cx } from "@/lib/cx";
import { count, fileSize } from "@/lib/format/numbers";
import { ago, capitalised, duration } from "@/lib/format/time";

type Health = Schema<"PlatformHealth">;
type Job = Health["jobs"][number];

const jobColumns = (now: Date): Column<Job>[] => {
  const when = (at: string | null) => (at ? ago(new Date(at), now) : "never");
  return [
    {
      title: "Job",
      width: 34,
      cell: ({ job, every_seconds }) => (
        <>
          {job.label}
          <span className="under">Every {duration(every_seconds)}</span>
        </>
      ),
    },
    {
      title: "State",
      width: 26,
      cell: ({ state, error, last_ok_at }) => (
        <>
          <span
            className={cx(
              "font-semibold",
              state.code === "ok" ? "text-green" : "text-bad-ink",
            )}
          >
            {state.label}
          </span>
          {error && (
            <span className="under wrap-anywhere">
              {error}. Last worked {when(last_ok_at)}
            </span>
          )}
        </>
      ),
    },
    {
      title: "Last run",
      width: 16,
      cell: ({ last_run_at }) => capitalised(when(last_run_at)),
    },
    {
      title: "Took",
      width: 11,
      right: true,
      cell: ({ took_ms }) => (took_ms === null ? "–" : `${count(took_ms)} ms`),
    },
    {
      title: "Failed",
      width: 13,
      right: true,
      cell: ({ runs, failures }) => `${count(failures)} of ${count(runs)}`,
    },
  ];
};

const messageColumns = (now: Date): Column<Health["messages"][number]>[] => [
  { title: "Kind", width: 34, cell: ({ channel }) => channel.label },
  {
    title: "Status",
    width: 26,
    cell: ({ status }) => (
      <span className={cx(status.code === "failed" && "font-semibold text-bad-ink")}>
        {status.label}
      </span>
    ),
  },
  {
    title: "The oldest",
    width: 24,
    cell: ({ oldest_at }) => capitalised(ago(new Date(oldest_at), now)),
  },
  { title: "Messages", width: 16, right: true, cell: (row) => count(row.count) },
];

// What someone should do something about, in words.
function troubles({ database, jobs, storage }: Health): string[] {
  const { schema_version, schema_needed } = database;
  const stopped = jobs.filter(({ state }) => state.code !== "ok");
  return [
    schema_version < schema_needed &&
      `The database is at version ${schema_version}, and this server needs ${schema_needed}. Start a server with AUTO_MIGRATE on.`,
    stopped.length > 0 &&
      `${stopped.map(({ job }) => job.label).join(", ")}: ${stopped.length === 1 ? "this job doesn’t" : "these jobs don’t"} work as ${stopped.length === 1 ? "it" : "they"} should.`,
    storage.low &&
      storage.free_bytes !== null &&
      `Only ${fileSize(storage.free_bytes)} is left for photos and signatures.`,
  ].filter((trouble) => typeof trouble === "string");
}

export function HealthPage({
  health,
  now,
  base,
}: {
  health: Health;
  now: Date;
  base: string;
}) {
  const { database, events, storage, tickets_waiting, last_backup_at } = health;
  const wrong = troubles(health);
  const up = (now.getTime() - Date.parse(health.started_at)) / 1000;
  const version = `Version ${database.schema_version}`;
  return (
    <>
      <PageHead
        title="System health"
        about={`Kiflet ${health.version}, on a server that has run for ${duration(Math.max(0, up))}`}
      />
      {wrong.map((words) => (
        <Note key={words} icon={TriangleAlert} tone="bad">
          {words}
        </Note>
      ))}
      <Figures
        figures={[
          {
            value: `${database.reply_ms.toFixed(1)} ms`,
            label: "The database answers in",
          },
          {
            value: count(database.connections_used),
            of: database.connections_open,
            label: "Connections to it in use",
          },
          { value: fileSize(database.size_bytes), label: "Size of the database" },
          { value: count(health.live_connections), label: "Dashboards open now" },
          {
            value: count(events.waiting),
            label: "Events to be sent",
            about:
              events.waiting > 0
                ? `The oldest for ${duration(events.oldest_seconds)}`
                : undefined,
          },
        ]}
      />
      <Columns
        side={
          <>
            <Panel title="Services">
              <Facts
                facts={health.services.map(({ service, provider, state }) => [
                  service.label,
                  <>
                    {provider.split(",").join(", ")}
                    {state.code !== "live" && (
                      <span className="block font-normal text-mute">{state.label}</span>
                    )}
                  </>,
                ])}
              />
            </Panel>
            <Panel title="Storage">
              <Facts
                facts={[
                  [
                    "Photos and signatures",
                    storage.place === "local"
                      ? "On this server’s disk"
                      : `In S3${storage.bucket ? `, in ${storage.bucket}` : ""}`,
                  ],
                  storage.free_bytes !== null &&
                    storage.total_bytes !== null && [
                      "Room left",
                      `${fileSize(storage.free_bytes)} of ${fileSize(storage.total_bytes)}`,
                    ],
                  [
                    "Last backup",
                    last_backup_at
                      ? capitalised(ago(new Date(last_backup_at), now))
                      : "None recorded",
                  ],
                  [
                    "Database",
                    database.schema_version > database.schema_needed
                      ? `${version}, from a newer server`
                      : version,
                  ],
                ]}
              />
            </Panel>
            <Panel title="Support">
              <To href={`${base}/support`}>
                {tickets_waiting === 0
                  ? "Nobody waits for an answer"
                  : `${count(tickets_waiting)} ${tickets_waiting === 1 ? "question waits" : "questions wait"} for an answer`}
              </To>
            </Panel>
          </>
        }
      >
        <Panel title="Jobs" about="One server runs them at a time." flush>
          <DataTable
            cards
            label="Jobs"
            columns={jobColumns(now)}
            rows={health.jobs}
            rowKey={({ job }) => job.code}
            minWidth={760}
          />
        </Panel>
        <Panel
          title="Texts and emails"
          about="Those waiting now, and all of the last 24 hours."
          flush
        >
          {health.messages.length === 0 ? (
            <p className="px-5.5 pb-5 text-mute">None.</p>
          ) : (
            <DataTable
              cards
              label="Texts and emails"
              columns={messageColumns(now)}
              rows={health.messages}
              rowKey={({ channel, status }) => `${channel.code} ${status.code}`}
              minWidth={560}
            />
          )}
        </Panel>
      </Columns>
    </>
  );
}
