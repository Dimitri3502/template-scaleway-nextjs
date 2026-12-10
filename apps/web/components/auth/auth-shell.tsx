import { Card } from "@acme/ui";
import type { ReactNode } from "react";

import { getTranslations } from "../../i18n";

/** Cadre commun des pages de connexion et d'inscription. */
export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const t = getTranslations();

  return (
    <main className="flex min-h-dvh items-center justify-center pt-[calc(2.5rem+var(--spacing-safe-top))] pr-[calc(1rem+var(--spacing-safe-right))] pb-[calc(2.5rem+var(--spacing-safe-bottom))] pl-[calc(1rem+var(--spacing-safe-left))]">
      <Card className="flex w-full max-w-sm flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <p className="font-display text-2xl text-brand-700">{t("app.name")}</p>
          <h1 className="text-xl font-medium text-ink">{title}</h1>
          <p className="text-sm text-ink-muted">{intro}</p>
        </div>
        {children}
      </Card>
    </main>
  );
}
