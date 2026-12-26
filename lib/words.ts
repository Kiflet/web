import { Children, isValidElement, type ReactNode } from "react";

// The words of something drawn, to search in.
export function wordsOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((part) =>
      isValidElement<{ children?: ReactNode }>(part)
        ? wordsOf(part.props.children)
        : String(part),
    )
    .join("");
}

// Whether a text mentions every word of a search, in any order.
export function mentions(text: string, search: string): boolean {
  const all = text.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => all.includes(word));
}
