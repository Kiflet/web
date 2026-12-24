import type { Going } from "@/components/road/truck";
import type { Coded } from "@/components/ui/status";

// What these pages show of a shipment. The backend has no operation of the
// dashboard's yet: when it does, @kiflet/api's types take the place of these.
export interface ShipmentSummary {
  // The last four characters of its number, which people say on the phone.
  ref: string;
  number: string;
  href: string;
  from: string;
  to: string;
  customer: string;
  driver?: { name: string; href: string };
  plate?: string;
  status: Coded;
  going: Going;
  // How far along it is, in percent, once it has left.
  progress?: number;
  // Where it was last heard from, or when it leaves.
  place: string;
  due: string;
  // Why it needs someone.
  trouble?: string;
}
