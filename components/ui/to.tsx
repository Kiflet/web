import Link from "next/link";
import type { ComponentProps } from "react";

import { isHere } from "@/lib/here";

// A link to a page that may still be the Go app's: the browser loads that one
// itself, where Next.js would ask it for a page of this app first.
export function To({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return isHere(href) ? (
    <Link href={href} prefetch={false} {...props} />
  ) : (
    <a href={href} {...props} />
  );
}
