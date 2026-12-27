import { assignOptions, waitingBoard } from "../../../samples";
import { SampleBoard } from "../board";

// Two of them ticked, to give to a driver.
export default function Page() {
  return (
    <SampleBoard
      board={waitingBoard}
      query={{ tab: "pending" }}
      options={assignOptions}
      start={["1", "3"]}
    />
  );
}
