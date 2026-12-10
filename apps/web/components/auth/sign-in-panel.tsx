"use client";

import { Alert, Button } from "@acme/ui";
import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { getTranslations } from "../../i18n";
import { authClient } from "../../lib/auth-client";
import { isCancellation, supportsPasskeys } from "../../lib/passkey-support";
import { routes } from "../../routes";

export function SignInPanel() {
  const t = getTranslations();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function signIn() {
    setError(undefined);
    if (!supportsPasskeys()) return setError(t("auth.unsupported"));

    startTransition(async () => {
      const { error: failure } = await authClient.signIn.passkey();
      if (!failure) return router.replace(routes.app);
      if (!isCancellation(failure)) setError(t("auth.signIn.failed"));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {error !== undefined ? <Alert tone="danger">{error}</Alert> : null}
      <Button size="lg" onClick={signIn} disabled={pending}>
        <KeyRound className="size-5" aria-hidden />
        {t("auth.signIn.submit")}
      </Button>
    </div>
  );
}
