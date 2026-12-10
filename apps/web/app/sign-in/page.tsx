import { AuthShell } from "../../components/auth/auth-shell";
import { AuthSwitchLink } from "../../components/auth/auth-switch-link";
import { SignInPanel } from "../../components/auth/sign-in-panel";
import { getTranslations } from "../../i18n";
import { routes } from "../../routes";

export default function SignInPage() {
  const t = getTranslations();

  return (
    <AuthShell title={t("auth.signIn.title")} intro={t("auth.signIn.intro")}>
      <SignInPanel />
      <AuthSwitchLink
        prompt={t("auth.signIn.noAccount")}
        label={t("auth.signUp.title")}
        href={routes.signUp}
      />
    </AuthShell>
  );
}
