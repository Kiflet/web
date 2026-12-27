"use client";

import type { Schema } from "@kiflet/api";
import { Download, FileImage, FileText, Trash2 } from "lucide-react";

import { AskButton } from "@/components/people/ask-button";
import type { About } from "@/components/people/ask-first";
import { Select, TextField } from "@/components/ui/field";
import { Problems, Submit, useForm } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import type { FormAction } from "@/lib/form";
import { count, fileSize } from "@/lib/format/numbers";
import { ago } from "@/lib/format/time";

type Kept = Schema<"ShipmentDocuments">;

const MB = 1024 * 1024;

function Add({ kinds, max_bytes, action }: Kept & { action: FormAction }) {
  const { state, act, form, busy } = useForm(action, {});
  const { fields = {}, typed } = state;
  return (
    <Panel
      title="Add a document"
      about={`A PDF, or a photo as JPEG or PNG, up to ${max_bytes / MB} MB. Only your company sees it.`}
    >
      <form ref={form} action={act} className="flex flex-col gap-4">
        <Problems {...state} />
        <div className="flex flex-wrap items-start gap-4">
          <TextField
            name="file"
            type="file"
            label="File"
            className="flex-[2_1_260px]"
            accept="application/pdf,image/jpeg,image/png"
            error={fields.file}
            required
          />
          <Select
            name="kind"
            label="What it is"
            className="flex-[1_1_180px]"
            defaultValue={typed?.kind}
            error={fields.kind}
          >
            {kinds.map(({ code, label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Submit busy={busy} doing="Sending it…">
            Add it
          </Submit>
        </div>
      </form>
    </Panel>
  );
}

export function Documents({
  id,
  kept,
  canAdd,
  add,
  remove,
  now,
}: {
  id: string;
  kept: Kept;
  canAdd: boolean;
  add: FormAction;
  remove: About<[id: string, document: string, name: string]>;
  now: Date;
}) {
  const { documents, most } = kept;
  const full = documents.length >= most;
  return (
    <>
      {canAdd && !full && <Add {...kept} action={add} />}
      <Panel
        title="Documents"
        about={
          documents.length > 0
            ? `${count(documents.length)} kept with this shipment${full ? `, the most there can be` : ""}`
            : undefined
        }
        flush={documents.length > 0}
      >
        {documents.length === 0 ? (
          <p className="text-mute">
            None yet. Keep the signed waybill, the customs papers or the customer’s
            invoice here, and anyone in the office finds them.
          </p>
        ) : (
          <ul className="list">
            {documents.map((document) => {
              const { name, kind, content_type, size_bytes, added_at, added_by } =
                document;
              const Icon = content_type === "application/pdf" ? FileText : FileImage;
              return (
                <li
                  key={document.id}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 flex-[1_1_260px] gap-3.5">
                    <Icon aria-hidden className="mt-0.5 size-6 flex-none text-mute" />
                    <div className="min-w-0">
                      <a
                        href={document.url}
                        target="_blank"
                        rel="noopener"
                        className="font-semibold wrap-anywhere"
                      >
                        {name}
                      </a>
                      <p className="text-mute">
                        {kind.label} · {fileSize(size_bytes)} · added{" "}
                        {ago(new Date(added_at), now)}
                        {added_by && ` by ${added_by}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      className="btn"
                      href={`${document.url}?download=true`}
                      download
                      aria-label={`Download ${name}`}
                    >
                      <Download aria-hidden />
                      Download
                    </a>
                    <AskButton
                      name={name}
                      look="quiet"
                      label={`Remove ${name}`}
                      question={{
                        title: "Remove this document?",
                        about: `${name} is deleted for good.`,
                        verb: "Remove it",
                        doing: "Removing…",
                        danger: true,
                        action: remove.bind(null, id, document.id, name),
                      }}
                    >
                      <Trash2 aria-hidden />
                      Remove
                    </AskButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
