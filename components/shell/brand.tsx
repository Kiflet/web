import { To } from "@/components/ui/to";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <To href={href} className="brand">
      <span lang="am" aria-hidden>
        ቅ
      </span>
      Kiflet
    </To>
  );
}
