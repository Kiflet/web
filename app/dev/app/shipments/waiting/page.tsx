import { shipmentOptions, waitingBoard } from "../../../samples";
import { SampleBoard } from "../board";

// Two of them ticked, to give to a driver.
export default function Page() {
  return (
    <SampleBoard
      board={waitingBoard}
      query={{ tab: "pending" }}
      options={shipmentOptions}
      start={["1", "3"]}
    />
  );
}
