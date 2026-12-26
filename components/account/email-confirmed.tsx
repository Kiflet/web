import { ButtonLink } from "@/components/ui/button";
import { AccountPage } from "./account-page";

// Signing in leads someone who already is to the dashboard.
const GoOn = () => (
  <ButtonLink look="primary" large href="/login" prefetch={false}>
    Go to Kiflet
  </ButtonLink>
);

export function EmailConfirmed({ email }: { email: string }) {
  return (
    <AccountPage
      title="Your email is confirmed"
      about={
        <>
          Thank you. We’ll write to <strong>{email}</strong>, and you can use it to get
          back in if you forget your password.
        </>
      }
    >
      <GoOn />
    </AccountPage>
  );
}

export function EmailLinkGone() {
  return (
    <AccountPage
      title="This link has expired"
      about="It works for 7 days, and only while the address it was sent to is still on the account. Sign in and send a new one from your account page."
    >
      <GoOn />
    </AccountPage>
  );
}
