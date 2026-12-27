import { To } from "@/components/ui/to";

// The plate with the first letter of the name in Amharic.
export function Mark() {
  return (
    <span className="mark" lang="am" aria-hidden>
      ቅ
    </span>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <To href={href} className="brand">
      <Mark />
      Kiflet
    </To>
  );
}
