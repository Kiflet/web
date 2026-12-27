// Words with what was searched for marked in them.
export function Marked({ search, children }: { search: string; children: string }) {
  const at = search
    ? children.toLocaleLowerCase().indexOf(search.toLocaleLowerCase())
    : -1;
  if (at < 0) return children;
  const end = at + search.length;
  return (
    <>
      {children.slice(0, at)}
      <mark>{children.slice(at, end)}</mark>
      {children.slice(end)}
    </>
  );
}
