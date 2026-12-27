// Written by build.mjs from tokens.json. Don't edit it by hand.
export type Colour =
  | "ground"
  | "surface"
  | "sunk"
  | "rule"
  | "edge"
  | "ink"
  | "mute"
  | "green"
  | "green-deep"
  | "green-soft"
  | "on-green"
  | "late-soft"
  | "late-ink"
  | "bad"
  | "bad-soft"
  | "bad-ink"
  | "on-bad"
  | "bar"
  | "road"
  | "map-water"
  | "map-wood"
  | "map-street"
  | "map-main"
  | "chart-on-time"
  | "chart-late"
  | "plate"
  | "plate-deep"
  | "line"
  | "late"
  | "on-late"
  | "count"
  | "truck"
  | "truck-late"
  | "truck-issue";
export type Status =
  | "pending"
  | "assigned"
  | "in_transit"
  | "delayed"
  | "issue"
  | "arrived"
  | "delivered"
  | "cancelled";
export interface StatusLook {
  background?: Colour;
  text: Colour;
  border?: Colour;
  dashed?: boolean;
  struck?: boolean;
}
export declare const themes: Record<"day" | "night", Record<Colour, string>>;
export declare const status: Record<Status, StatusLook>;
export declare const radius: Record<"small" | "control" | "panel" | "sign", number>;
export declare const font: Record<"body" | "heading" | "ethiopic", string>;
