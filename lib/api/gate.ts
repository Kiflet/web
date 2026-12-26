// Where someone goes when the API asks them to sign in, or to choose a password of
// their own first. `address` is the page they are on.
export function signInAgain(
  { status, code }: { status: number; code: string },
  address: string,
): string | undefined {
  if (status === 401) return `/login?${new URLSearchParams({ next: address })}`;
  if (code === "password_change_required") return "/app/account/password";
}
