"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/ui/panel";
import { useToast } from "@/components/ui/toasts";

// The three kinds of message, said as the page opens and when asked.
export function SayToast() {
  const say = useToast();
  const all = () => {
    say({ title: "Driver assigned" });
    say({
      title: "Late to arrive",
      words: "ET-20261223-4F2K is 2 h late for Mekelle.",
      tone: "late",
      link: { label: "See the shipment", href: "/dev/app/shipments/4F2K" },
    });
    say({
      title: "Driver needs help",
      words: "Abebe Girma: the truck has broken down near Woldiya.",
      tone: "bad",
      link: { label: "See the shipment", href: "/dev/app/shipments/4F2K" },
    });
  };
  // Once: a message is said to whoever is on the page, not drawn with it.
  useEffect(all, [say]);
  return (
    <PageHead title="Messages" actions={<Button onClick={all}>Say them again</Button>} />
  );
}
