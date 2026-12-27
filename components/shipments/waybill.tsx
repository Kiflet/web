import type { Schema } from "@kiflet/api";
import type { ReactNode } from "react";

import { Plate } from "@/components/road/plate";
import { Back, PageHead } from "@/components/ui/panel";
import { Print } from "@/components/ui/print";
import { count, kilograms, money } from "@/lib/format/numbers";
import { day, dayAndTime } from "@/lib/format/time";
import words from "@/messages/waybill.json";

// A word of the paper in both languages: who loads, drives and receives read it.
function Both({ word }: { word: keyof typeof words.en }) {
  return (
    <>
      {words.en[word]} <span lang="am">{words.am[word]}</span>
    </>
  );
}

function Box({
  word,
  name,
  children,
}: {
  word: keyof typeof words.en;
  name: string;
  children?: ReactNode;
}) {
  return (
    <div className="waybill-box">
      <h3>
        <Both word={word} />
      </h3>
      <p className="text-lg font-semibold">{name || "–"}</p>
      {children && <div>{children}</div>}
    </div>
  );
}

// What goes with a load on paper, on one sheet.
export function Waybill({
  waybill: { company, shipment, driver, plate },
  now,
  timeZone,
  base,
}: {
  waybill: Schema<"Waybill">;
  now: Date;
  timeZone: string;
  base: string;
}) {
  const { origin, destination, customer, receiver, cargo, instructions } = shipment;
  const { weight_kg = 0, pieces = 0, value_santim = 0 } = cargo;
  const reader = { language: "en", timeZone } as const;
  const rows: [keyof typeof words.en, string][] = [
    ["cargo", cargo.description || "–"],
    ["pieces", pieces > 0 ? `${count(pieces)} ${cargo.unit ?? ""}` : "–"],
    ["weight", weight_kg > 0 ? kilograms(weight_kg) : "–"],
    ["value", value_santim > 0 ? money(value_santim) : "–"],
  ];
  return (
    <>
      <div className="print:hidden">
        <PageHead
          back={
            <Back href={`${base}/shipments/${shipment.id}`}>
              {shipment.tracking_number}
            </Back>
          }
          title="Waybill"
          about="One sheet, for the driver to carry and the receiver to sign."
          actions={<Print />}
        />
      </div>
      <article className="waybill">
        <header>
          <div className="min-w-0">
            <h2 className="wrap-anywhere">{company.name}</h2>
            <p>{[company.phone, company.email].filter(Boolean).join(" · ")}</p>
          </div>
          <div>
            <p>
              <Both word="title" />
            </p>
            <p className="font-head text-2xl font-semibold wrap-anywhere">
              {shipment.tracking_number}
            </p>
            <p>Booked {day(new Date(shipment.created_at), reader)}</p>
          </div>
        </header>

        <div className="waybill-boxes">
          <Box word="from" name={origin.city}>
            {origin.address}
          </Box>
          <Box word="to" name={destination.city}>
            {destination.address}
          </Box>
          {receiver && (
            <Box word="shipper" name={customer.name}>
              {customer.phone}
            </Box>
          )}
          <Box word="consignee" name={(receiver ?? customer).name}>
            {(receiver ?? customer).phone}
          </Box>
          <Box word="carrier" name={driver?.name ?? ""}>
            {(driver?.phone || plate) && (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {driver?.phone}
                {plate && <Plate number={plate} />}
              </span>
            )}
          </Box>
        </div>

        <dl className="waybill-cargo">
          {rows.map(([word, value]) => (
            <div key={word}>
              <dt>
                <Both word={word} />
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {instructions && (
          <p className="whitespace-pre-line">
            <strong>Instructions:</strong> {instructions}
          </p>
        )}
        <p className="wrap-anywhere">
          {shipment.estimated_delivery &&
            `Due ${dayAndTime(new Date(shipment.estimated_delivery), now, reader)}. `}
          Follow it at {shipment.tracking_url}
        </p>

        <div className="waybill-signs">
          {(["shipperSigns", "driverSigns", "receiverSigns"] as const).map((word) => (
            <p key={word}>
              <Both word={word} />
            </p>
          ))}
        </div>
        <footer>Printed {dayAndTime(now, now, reader)}, Kiflet</footer>
      </article>
    </>
  );
}
