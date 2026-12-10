import Link from "next/link";

/** Lien vers l'autre parcours : « Pas encore de compte ? Créer un compte ». */
export function AuthSwitchLink({
  prompt,
  label,
  href,
}: {
  prompt: string;
  label: string;
  href: string;
}) {
  return (
    <p className="text-center text-sm text-ink-muted">
      {prompt}{" "}
      <Link href={href} className="font-medium text-brand-700 underline-offset-4 hover:underline">
        {label}
      </Link>
    </p>
  );
}
