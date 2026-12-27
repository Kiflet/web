import { board } from "../../../samples";
import { SampleBoard } from "../board";

// A company's first day.
export default function Page() {
  return (
    <SampleBoard
      board={{
        ...board,
        tabs: board.tabs.map((tab) => ({ ...tab, count: 0 })),
        shipments: [],
        total: 0,
      }}
      query={{}}
    />
  );
}
