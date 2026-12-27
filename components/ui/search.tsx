import { Search as Icon } from "lucide-react";
import Form from "next/form";

import type { Chosen } from "@/lib/address";
import { cx } from "@/lib/cx";

// The search above a list. `keep` stays in the address with it, like the tab.
export function Search({
  action,
  label,
  placeholder,
  value,
  keep = {},
  className,
}: {
  action: string;
  label: string;
  placeholder: string;
  value: string;
  keep?: Chosen;
  className?: string;
}) {
  return (
    <Form
      action={action}
      role="search"
      className={cx("flex gap-3", className ?? "px-5.5 py-4")}
    >
      {Object.entries(keep).flatMap(([name, kept]) =>
        [kept ?? []]
          .flat()
          .map((one) => (
            <input key={`${name}=${one}`} type="hidden" name={name} value={one} />
          )),
      )}
      <input
        // Filled in anew when the page is opened with another search.
        key={value}
        type="search"
        name="q"
        className="input max-w-[420px]"
        aria-label={label}
        placeholder={placeholder}
        defaultValue={value}
      />
      <button type="submit" className="btn" aria-label="Search">
        <Icon aria-hidden />
      </button>
    </Form>
  );
}
