import { board } from "../../../samples";
import { SampleBoard } from "../board";

export default function Page() {
  return (
    <SampleBoard
      board={{ ...board, shipments: board.shipments.slice(1, 4), total: 3 }}
      query={{
        q: "+251 92 233 4455",
        status: ["in_transit", "delayed"],
        driver: "1",
        from: "2026-12-01",
        sort: "eta_asc",
      }}
    />
  );
}
