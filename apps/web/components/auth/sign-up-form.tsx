"use client";

import { Alert, Button, Field, Input } from "@acme/ui";
import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { getTranslations } from "../../i18n";
import { USER_NAME_MAX_LENGTH } from "../../lib/account-constraints";
import { authClient } from "../../lib/auth-client";
import { isCancellation, supportsPasskeys } from "../../lib/passkey-support";
import { routes } from "../../routes";

/**
 * Le nom voyage dans le `context` de la cérémonie : le serveur le relit, le borne, puis crée
 * le compte une fois la clé d'accès vérifiée, et ouvre la session dans la foulée.
 */
export function SignUpForm() {
  const t = getTranslations();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function signUp(formData: FormData) {
    setError(undefined);
    if (!supportsPasskeys()) return setError(t("auth.unsupported"));
    const name = String(formData.get("name") ?? "").trim();

    startTransition(async () => {
      const { error: failure } = await authClient.passkey.addPasskey({
        context: name,
        createSession: true,
      });
      if (!failure) return router.replace(routes.app);
      if (!isCancellation(failure)) setError(t("auth.signUp.failed"));
    });
  }

  return (
    <form action={signUp} className="flex flex-col gap-4">
      <Field htmlFor="name" label={t("auth.signUp.name")}>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          maxLength={USER_NAME_MAX_LENGTH}
          required
        />
      </Field>
      {error !== undefined ? <Alert tone="danger">{error}</Alert> : null}
      <Button type="submit" size="lg" disabled={pending}>
        <KeyRound className="size-5" aria-hidden />
        {t("auth.signUp.submit")}
      </Button>
    </form>
  );
}
