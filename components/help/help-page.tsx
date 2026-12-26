import type { Schema } from "@kiflet/api";
import { MessageCircleQuestionMark } from "lucide-react";
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Columns, Facts, PageHead, Panel } from "@/components/ui/panel";
import { Status } from "@/components/ui/status";
import { ago } from "@/lib/format/time";
import { To } from "@/components/ui/to";
import { Answers } from "./answers";

const outside = { target: "_blank", rel: "noopener" };

function Contacts({ phone, telegram, email, hours }: Schema<"Support">) {
  const ways: [string, ReactNode][] = [
    ["Call", phone && <a href={`tel:${phone.replaceAll(" ", "")}`}>{phone}</a>],
    [
      "Telegram",
      telegram && (
        <a href={`https://t.me/${telegram}`} {...outside}>
          @{telegram}
        </a>
      ),
    ],
    ["Email", email && <a href={`mailto:${email}`}>{email}</a>],
    ["Open", hours],
  ];
  const known = ways.filter(([, way]) => way);
  if (known.length === 0) return null;
  return (
    <Panel title="Talk to us" about="We answer in English and Amharic.">
      <Facts facts={known} />
    </Panel>
  );
}

export function HelpPage({
  support,
  questions,
  now,
  base,
}: {
  support: Schema<"Support">;
  questions: Schema<"TicketSummary">[];
  now: Date;
  base: string;
}) {
  return (
    <>
      <PageHead
        title="Help"
        about="Answers for dispatchers, drivers and the people who pay the bills."
        actions={
          <ButtonLink look="primary" href={`${base}/help/new`}>
            <MessageCircleQuestionMark aria-hidden />
            Ask a question
          </ButtonLink>
        }
      />
      <Answers driverApp={support.driver_app_url} texts={support.sms_number} />
      <Columns side={<Contacts {...support} />}>
        <Panel
          title="Your questions"
          about="Your company’s conversations with us. Each answer is also emailed to whoever asked."
        >
          {questions.length === 0 ? (
            <p>
              Stuck, found something wrong, or need a feature? Ask, and the conversation
              stays here.
            </p>
          ) : (
            <ul className="list">
              {questions.map(
                ({ id, number, subject, status, opened_by, messages, updated_at }) => (
                  <li key={id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <To
                        href={`${base}/help/${id}`}
                        className="font-semibold wrap-anywhere"
                      >
                        {subject}
                      </To>
                      <p className="text-mute">
                        {[
                          `#${number}`,
                          opened_by,
                          `${messages} ${messages === 1 ? "message" : "messages"}`,
                          ago(new Date(updated_at), now),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <Status {...status} />
                  </li>
                ),
              )}
            </ul>
          )}
        </Panel>
      </Columns>
    </>
  );
}
