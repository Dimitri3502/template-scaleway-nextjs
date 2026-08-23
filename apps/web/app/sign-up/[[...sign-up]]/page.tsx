import { SignUp } from "@clerk/nextjs";

import { routes } from "../../../routes";

export default function SignUpPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 pt-[calc(2.5rem+var(--spacing-safe-top))] pb-[calc(2.5rem+var(--spacing-safe-bottom))]">
      <SignUp signInUrl={routes.signIn} forceRedirectUrl={routes.app} />
    </main>
  );
}
