"use client";

import type { ComponentProps } from "react";

import { OverviewPage } from "@/components/overview/overview";

// With sample data nothing is followed.
export function Sample(
  props: Omit<ComponentProps<typeof OverviewPage>, "trails" | "onFollow">,
) {
  return <OverviewPage {...props} trails={[]} onFollow={() => {}} />;
}
