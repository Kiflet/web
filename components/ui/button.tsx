import Link from "next/link";
import type { ComponentProps } from "react";

import { cx } from "@/lib/cx";

interface Look {
  // One primary button at a time: what the page is for.
  look?: "primary" | "danger" | "quiet";
  // The one thing to do on a phone's screen.
  large?: boolean;
}

const classes = ({ look, large }: Look, className?: string) =>
  cx("btn", look && `btn-${look}`, large && "btn-large", className);

export function Button({
  look,
  large,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & Look) {
  return (
    <button type={type} className={classes({ look, large }, className)} {...props} />
  );
}

export function ButtonLink({
  look,
  large,
  className,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return <Link className={classes({ look, large }, className)} {...props} />;
}

// A button that shows only its icon: `label` is what it is called.
export function IconButton({
  label,
  edged,
  className,
  ...props
}: Omit<ComponentProps<"button">, "aria-label"> & { label: string; edged?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx("icon-btn", edged && "edged", className)}
      {...props}
    />
  );
}
