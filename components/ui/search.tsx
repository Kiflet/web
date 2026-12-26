import { Search as Icon } from "lucide-react";
import Form from "next/form";

// The search above a list. `keep` stays in the address with it, like the tab.
export function Search({
  action,
  label,
  placeholder,
  value,
  keep = {},
}: {
  action: string;
  label: string;
  placeholder: string;
  value: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <Form action={action} role="search" className="flex gap-3 px-5.5 py-4">
      {Object.entries(keep).map(
        ([name, kept]) =>
          kept && <input key={name} type="hidden" name={name} value={kept} />,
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
