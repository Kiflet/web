import type { Schema } from "@kiflet/api";

import { Copy } from "@/components/ui/copy";

type Given = Schema<"Credential">;

const firstName = (name: string) => name.split(" ")[0]!;

// What someone signs in with the first time, shown once to whoever gives it to
// them.
export function Credential({ name, credential }: { name: string; credential: Given }) {
  const { kind, value, texted_to, sign_in_as, sign_in_at } = credential;
  const word = kind === "pin" ? "PIN" : "password";
  if (!value)
    return (
      <p>
        {firstName(name)}’s {word} was shown when it was made. If nobody wrote it down,
        give them a new one.
      </p>
    );
  return (
    <div className="flex flex-col gap-3.5">
      <p>
        {texted_to
          ? `We sent the ${word} by SMS to ${texted_to}. If it doesn’t arrive, give them this one. It won’t be shown again.`
          : `Give ${firstName(name)} this ${word}. It won’t be shown again.`}
      </p>
      <div className="flex flex-wrap items-center gap-4 rounded-panel bg-sunk px-5 py-3.5">
        <output
          aria-label={`The ${word}`}
          className="font-head text-[2rem] font-semibold tracking-wide wrap-anywhere select-all"
        >
          {value}
        </output>
        <Copy text={value} />
      </div>
      {kind === "pin" ? (
        <ol className="list-decimal pl-5">
          <li>
            On their phone, they open{" "}
            <strong className="wrap-anywhere">{sign_in_at}</strong>.
          </li>
          <li>
            They sign in with <strong>{sign_in_as}</strong> and this PIN.
          </li>
          <li>They choose a PIN of their own straight away.</li>
        </ol>
      ) : (
        <p>
          They sign in at <strong className="wrap-anywhere">{sign_in_at}</strong> with{" "}
          <strong className="wrap-anywhere">{sign_in_as}</strong>, and choose a password
          of their own first.
        </p>
      )}
    </div>
  );
}
