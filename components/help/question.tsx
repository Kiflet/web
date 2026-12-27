import type { Schema } from "@kiflet/api";

import { Act } from "@/components/ui/form";
import { Back, PageHead } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { cx } from "@/lib/cx";
import type { FormAction } from "@/lib/form";
import { capitalised, dayAndTime } from "@/lib/format/time";
import { Reply } from "./ask";

// A question to Kiflet and its answers, the oldest first. `operator`: as Kiflet
// reads it.
export function Question({
  question,
  now,
  timeZone,
  base,
  once,
  reply,
  close,
  operator,
}: {
  question: Schema<"Ticket">;
  now: Date;
  timeZone: string;
  base: string;
  once: string;
  reply: FormAction;
  close: FormAction;
  operator?: boolean;
}) {
  const { number, subject, status, company, opened_by, created_at, messages, actions } =
    question;
  const when = (at: string) =>
    dayAndTime(new Date(at), now, { language: "en", timeZone });
  return (
    <>
      <PageHead
        back={
          operator ? (
            <Back href={`${base}/support`}>Support</Back>
          ) : (
            <Back href={`${base}/help`}>Help</Back>
          )
        }
        title={subject}
        about={
          <>
            <Status {...status} />
            <span>
              #{number} · asked {when(created_at)}
              {opened_by && ` by ${opened_by}`}
              {operator && ` at ${company}`}
            </span>
          </>
        }
        actions={
          actions.includes("close") && (
            <Act action={close} doing="Closing…">
              Close the question
            </Act>
          )
        }
      />
      <div className="flex w-full max-w-[760px] flex-col gap-4.5">
        <ol className="flex flex-col gap-4.5">
          {messages.map(({ author, from_kiflet, body, at }, i) => (
            <li
              key={i}
              className={cx(
                "panel max-w-[660px]",
                from_kiflet && "ml-auto border-l-[6px] border-green",
              )}
            >
              <p>
                <strong>{author}</strong>
                {from_kiflet && " at Kiflet"}
                <span className="text-mute"> · {capitalised(when(at))}</span>
              </p>
              <p className="mt-1.5 wrap-anywhere whitespace-pre-wrap">{body}</p>
            </li>
          ))}
        </ol>
        {actions.includes("reply") && (
          <Reply
            action={reply}
            once={once}
            hint={
              status.code === "closed"
                ? "Writing again opens the question again."
                : operator
                  ? "It is emailed to whoever asked."
                  : "We are emailed your reply."
            }
          />
        )}
      </div>
    </>
  );
}
