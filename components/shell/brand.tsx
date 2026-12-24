import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand">
      <span lang="am" aria-hidden>
        ቅ
      </span>
      Kiflet
    </Link>
  );
}
