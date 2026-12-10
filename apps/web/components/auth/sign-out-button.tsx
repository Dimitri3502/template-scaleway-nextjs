"use client";

import { Button } from "@acme/ui";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { getTranslations } from "../../i18n";
import { authClient } from "../../lib/auth-client";
import { routes } from "../../routes";

export function SignOutButton() {
  const t = getTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      await authClient.signOut();
      router.replace(routes.home);
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={signOut}
      disabled={pending}
      aria-label={t("common.signOut")}
      title={t("common.signOut")}
    >
      <LogOut className="size-5" aria-hidden />
    </Button>
  );
}
